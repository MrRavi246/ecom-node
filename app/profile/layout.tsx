import type { ReactNode } from "react";
import { connection } from "next/server";
import { requireCustomer } from "../../lib/auth/authorization";

export const instant = false;

export default async function CustomerProfileLayout({ children }: { children: ReactNode }) {
  await connection();
  await requireCustomer();
  return children;
}
