import { redirect } from "next/navigation";
import { auth } from "../../auth";
import { roleAllows, type AdminPermission } from "./roles";
import { prisma } from "../prisma";

export async function getAuthorizedAdmin(permission: AdminPermission) {
  const session = await auth();
  if (session?.user.accountType !== "admin" || !session.user.id) {
    return { admin: null, status: 401 as const };
  }

  const id = Number(session.user.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return { admin: null, status: 401 as const };
  }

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

export async function requireAdmin(permission: AdminPermission) {
  const authorization = await getAuthorizedAdmin(permission);
  if (authorization.status === 401) {
    redirect("/admin/login");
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
