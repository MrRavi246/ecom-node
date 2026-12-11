import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAuthorizedAdmin } from "../../../lib/auth/authorization";

export const instant = false;

export default async function AdminLoginPage() {
  await connection();
  const authorization = await getAuthorizedAdmin("admin:access");
  if (authorization.admin) {
    redirect("/admin");
  }
  if (authorization.status === 403) {
    redirect("/forbidden");
  }
  redirect("/login?next=/admin");
}
