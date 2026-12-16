import { randomBytes } from "node:crypto";
import Apple from "next-auth/providers/apple";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import NextAuth, { type NextAuthConfig } from "next-auth";
import { z } from "zod";
import { loadEnv } from "./lib/env";
import { hashPassword, verifyPassword } from "./lib/auth/password";
import { canRedirectLocally } from "./lib/auth/redirects";
import { roleAllows } from "./lib/auth/roles";
import { prisma } from "./lib/prisma";
import { sessionCookieOptions } from "./lib/session-cookie";

const env = loadEnv();
if (process.env.NODE_ENV === "production") {
  if (process.env.AUTH_URL?.startsWith("http://")) {
    process.env.AUTH_URL = process.env.AUTH_URL.replace(/^http:\/\//i, "https://");
  }
  if (process.env.NEXTAUTH_URL?.startsWith("http://")) {
    process.env.NEXTAUTH_URL = process.env.NEXTAUTH_URL.replace(/^http:\/\//i, "https://");
  }
}
const customerCredentials = z.object({
  email: z.string().email().max(150),
  password: z.string().min(1).max(256),
});
const adminCredentials = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(256),
});

async function findOrCreateOAuthCustomer(input: {
  provider: "google" | "apple";
  email: string;
  name: string | null;
  image: string | null;
  providerAccountId: string;
}) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.users.findUnique({
    where: { email },
    select: { id: true, google_id: true },
  });

  if (existing) {
    if (input.provider === "google" && existing.google_id && existing.google_id !== input.providerAccountId) {
      throw new Error("Google account is already linked to another identity");
    }
    return prisma.users.update({
      where: { id: existing.id },
      data: {
        ...(input.provider === "google" ? { google_id: input.providerAccountId } : {}),
        auth_provider: input.provider,
        email_verified: true,
        ...(input.image ? { avatar: input.image.slice(0, 255) } : {}),
      },
      select: { id: true },
    });
  }

  const nameParts = (input.name ?? (input.provider === "apple" ? "Apple User" : "Google User"))
    .trim()
    .split(/\s+/);
  const firstName = nameParts.shift() || (input.provider === "apple" ? "Apple" : "Google");
  const lastName = nameParts.join(" ");
  const unusablePassword = randomBytes(32).toString("base64url");
  const password = await hashPassword(unusablePassword);

  return prisma.users.create({
    data: {
      first_name: firstName.slice(0, 100),
      last_name: lastName.slice(0, 100),
      email,
      phone: "",
      password,
      ...(input.provider === "google" ? { google_id: input.providerAccountId } : {}),
      auth_provider: input.provider,
      email_verified: true,
      ...(input.image ? { avatar: input.image.slice(0, 255) } : {}),
    },
    select: { id: true },
  });
}

const providers: NextAuthConfig["providers"] = [
  Credentials({
    id: "customer-credentials",
    name: "Customer credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const parsed = customerCredentials.safeParse(credentials);
      if (!parsed.success) {
        return null;
      }

      const email = parsed.data.email.trim().toLowerCase();
      const user = await prisma.users.findUnique({
        where: { email },
        select: {
          id: true,
          first_name: true,
          last_name: true,
          email: true,
          password: true,
          email_verified: true,
        },
      });

      if (!user || user.email_verified !== true) {
        return null;
      }
      if (!(await verifyPassword(parsed.data.password, user.password))) {
        return null;
      }

      await prisma.users.update({
        where: { id: user.id },
        data: { last_login: new Date() },
      });
      return {
        id: String(user.id),
        email: user.email,
        name: `${user.first_name} ${user.last_name}`.trim(),
        accountType: "customer",
        role: "customer",
      };
    },
  }),
  Credentials({
    id: "admin-credentials",
    name: "Admin credentials",
    credentials: {
      username: { label: "Username", type: "text" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const parsed = adminCredentials.safeParse(credentials);
      if (!parsed.success) {
        return null;
      }

      const admin = await prisma.admin_users.findUnique({
        where: { username: parsed.data.username },
        select: { id: true, username: true, password: true, role: true },
      });
      if (
        !admin ||
        !roleAllows(admin.role, "admin:access") ||
        !(await verifyPassword(parsed.data.password, admin.password))
      ) {
        return null;
      }

      return {
        id: String(admin.id),
        name: admin.username,
        accountType: "admin",
        role: admin.role ?? "",
      };
    },
  }),
];

if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    Google({
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    }),
  );
}

if (env.APPLE_ID && env.APPLE_SECRET) {
  providers.push(
    Apple({
      clientId: env.APPLE_ID,
      clientSecret: env.APPLE_SECRET,
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  secret: env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  useSecureCookies: env.NODE_ENV === "production",
  cookies: {
    sessionToken: {
      name:
        env.NODE_ENV === "production"
          ? "__Secure-authjs.session-token"
          : "authjs.session-token",
      options: sessionCookieOptions,
    },
  },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        return Boolean(user.email && profile?.email_verified === true);
      }
      if (account?.provider === "apple") {
        return Boolean(user.email);
      }
      return true;
    },
    async jwt({ token, user, account }) {
      if (
        (account?.provider === "google" || account?.provider === "apple") &&
        user?.email &&
        account.providerAccountId
      ) {
        const customer = await findOrCreateOAuthCustomer({
          provider: account.provider,
          email: user.email,
          name: user.name ?? null,
          image: user.image ?? null,
          providerAccountId: account.providerAccountId,
        });
        token.sub = String(customer.id);
        token.accountType = "customer";
        token.role = "customer";
      } else if (user?.id && user.accountType && user.role) {
        token.sub = user.id;
        token.accountType = user.accountType;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (
        session.user &&
        typeof token.sub === "string" &&
        (token.accountType === "customer" || token.accountType === "admin") &&
        typeof token.role === "string"
      ) {
        session.user.id = token.sub;
        session.user.accountType = token.accountType;
        session.user.role = token.role;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      const target = canRedirectLocally(url, baseUrl);
      return new URL(target, baseUrl).toString();
    },
  },
});
