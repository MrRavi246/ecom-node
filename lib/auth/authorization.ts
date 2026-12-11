import { redirect } from "next/navigation";
import { auth } from "../../auth";
import { roleAllows, type AdminPermission } from "./roles";
import { prisma } from "../prisma";

export async function getAuthorizedAdmin(permission: AdminPermission) {
  const session = await auth();
  if (!session?.user.id) {
    return { admin: null, status: 401 as const };
  }

  const id = Number(session.user.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return { admin: null, status: 401 as const };
  }

  if (session.user.accountType === "admin") {
    const admin = await prisma.admin_users.findUnique({
      where: { id },
      select: { id: true, username: true, role: true },
    });
    if (!admin) {
      return { admin: null, status: 401 as const };
    }
    if (!roleAllows(admin.role, permission)) {
      return { admin: null, status: 403 as const };
    }
    return { admin, status: null };
  }

  if (session.user.accountType === "customer") {
    const user = await prisma.users.findUnique({
      where: { id },
      select: { id: true, first_name: true, last_name: true, email: true, is_admin: true },
    });
    if (!user) {
      return { admin: null, status: 401 as const };
    }
    if (user.is_admin !== true || !roleAllows("Super Admin", permission)) {
      return { admin: null, status: 403 as const };
    }
    const displayName =
      [user.first_name, user.last_name].filter(Boolean).join(" ").trim() || user.email;
    return {
      admin: {
        id: user.id,
        username: displayName,
        role: "Super Admin" as string | null,
      },
      status: null,
    };
  }

  return { admin: null, status: 401 as const };
}

export async function requireAdmin(permission: AdminPermission) {
  const authorization = await getAuthorizedAdmin(permission);
  if (authorization.status === 401) {
    redirect("/login?next=/admin");
  }
  if (authorization.status === 403 || !authorization.admin) {
    redirect("/forbidden");
  }
  return authorization.admin;
}

export async function requireCustomer() {
  const session = await auth();
  if (session?.user.accountType !== "customer" || !session.user.id) {
    redirect("/login");
  }
  return session.user;
}
