//* seed super admin password

import { config } from "dotenv";
config({ path: ".env.local" });

const { db } = await import("./index");
const { hashPassword } = await import("../lib/auth/password");
import { staffUserTable } from "./schema";
import { and, eq } from "drizzle-orm";

const rawPassword = process.env.SUPERADMINPASSWORD;

if (!rawPassword) {
  throw new Error("SUPERADMINPASSWORD is missing in env");
}

// password hashed
const hashedPassword = await hashPassword(rawPassword);

// insert

await db
  .update(staffUserTable)
  .set({
    hashedPassword: hashedPassword,
  })
  .where(and(eq(staffUserTable.id, 7), eq(staffUserTable.role, "SUPERADMIN")));

console.log("Super admin password reset");
