import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      accountType: "customer" | "admin";
      role: string;
    };
  }

  interface User {
    accountType?: "customer" | "admin";
    role?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accountType?: "customer" | "admin";
    role?: string;
  }
}
