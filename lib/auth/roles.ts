export type AdminPermission = "admin:access" | "admin:manage";

const rolePermissions: Record<string, readonly AdminPermission[]> = {
  "Super Admin": ["admin:access", "admin:manage"],
};

export function roleAllows(role: string | null, permission: AdminPermission): boolean {
  return role !== null && (rolePermissions[role]?.includes(permission) ?? false);
}
