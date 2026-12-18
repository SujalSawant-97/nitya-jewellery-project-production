"use server";

//* auth server actions

import { db } from "@/db";
import { staffUserTable } from "@/db/schema";
import { verifyPassword } from "@/lib/auth/password";
import {
  setSessionCookie,
  clearSessionCookie,
  signSession,
} from "@/lib/auth/session";
import { LoginInputSchema } from "@/lib/validations/auth";
import { eq, and } from "drizzle-orm";
import { redirect } from "next/navigation";

// action state for return types
type LoginActionState = {
  success: boolean;
  message: string;
  statusCode: number;
};

export async function loginAction(
  prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  // converting into js Object
  const formDataObject = Object.fromEntries(formData);

  // check data
  const validatedData = LoginInputSchema.safeParse(formDataObject);

  if (validatedData.error || !validatedData.success) {
    return {
      success: false,
      message: "Invalid Credentials",
      statusCode: 400,
    };
  }

  // user
  let user: typeof staffUserTable.$inferSelect | undefined;

  // db lookup
  try {
    [user] = await db
      .select()
      .from(staffUserTable)
      .where(
        and(
          eq(staffUserTable.email, validatedData.data?.email),
          eq(staffUserTable.isActive, true),
        ),
      )
      .limit(1);
  } catch (error) {
    // return action state or throw error
    console.error(error);

    return {
      success: false,
      message: "Unable to sign in right now",
      statusCode: 500,
    };
  }

  // check
  if (!user) {
    return { success: false, message: "Invalid Credentials", statusCode: 400 };
  }

  // verify password
  const isVerified = await verifyPassword(
    validatedData.data?.password,
    user.hashedPassword,
  );

  if (!isVerified) {
    return {
      success: false,
      message: "Invalid Credentials",
      statusCode: 400,
    };
  }

  const token = await signSession({
    sub: String(user.id),
    role: user.role,
    name: user.fullName,
  });

  await setSessionCookie(token);

  // redirect
  if (user.role === "SUPERADMIN") {
    redirect("/superadmin"); // no return needed
  } else {
    redirect("/admin/settings");
  }
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}
