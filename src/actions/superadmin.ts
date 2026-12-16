"use server";

//* admins server actions

import {
  settingsAuditLogsTable,
  staffUserTable,
  storeSettingsTable,
} from "@/db/schema";
import { requireShopAdmin, requireSuperAdmin } from "@/lib/auth/guards";
import {
  ResetPasswordInputSchema,
  ShopSettingsInputSchema,
} from "@/lib/validations/auth";
import { withTransaction } from "@/db";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { hashPassword } from "@/lib/auth/password";

// server action for updating store settings page

// action state
type ActionState = {
  success: boolean;
  message: string;
  statusCode: number;
};

export async function updateStoreSettingsAction(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  // check guard
  const session = await requireShopAdmin();

  // input check
  const formDataObject = Object.fromEntries(formData);
  const validatedData = ShopSettingsInputSchema.safeParse(formDataObject);

  if (!validatedData.success || validatedData.error) {
    return {
      success: false,
      message: "Invalid settings data",
      statusCode: 400,
    };
  }

  const validData = validatedData.data;

  // type of store settings table
  type StoreSettingsType = typeof storeSettingsTable.$inferSelect;

  try {
    // transcations
    const result = await withTransaction(async (tx) => {
      // current settings
      const [current] = await tx
        .select()
        .from(storeSettingsTable)
        .where(eq(storeSettingsTable.id, 1));

      // check
      if (!current) throw new Error("Store settings not found");

      // only updated fields
      type UpdatePartialType = Partial<typeof storeSettingsTable.$inferInsert>;
      const updatesObject: UpdatePartialType = {};

      // fields for audits
      const auditRowsArray: (typeof settingsAuditLogsTable.$inferInsert)[] = [];

      // convert to js object
      const validDataArray = Object.entries(validData);
      // lop
      for (const [key, newValue] of validDataArray) {
        // old vales
        const oldValue = current[key as keyof StoreSettingsType];

        //
        if (oldValue !== newValue) {
          // add key-value in object
          updatesObject[key as keyof UpdatePartialType] = newValue as never;

          // preparing log rows
          auditRowsArray.push({
            staffUser: Number(session.sub),
            settingFieldName: key,
            oldValue: String(oldValue ?? ""),
            newValue: String(newValue ?? ""),
          });
        }
      }

      // nothing change - skip
      if (auditRowsArray.length === 0) {
        return {
          success: false,
          message: "No edits",
          statusCode: 400,
        };
      }

      // update settings table
      await tx
        .update(storeSettingsTable)
        .set(updatesObject)
        .where(eq(storeSettingsTable.id, 1));

      // log
      await tx.insert(settingsAuditLogsTable).values(auditRowsArray);

      return {
        success: true,
        message: "Store settings updated",
        statusCode: 200,
      };
    });

    if (result.success) {
      revalidatePath("/admin", "layout");
      revalidatePath("/home");
    }

    return result;
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Failed to update settings",
      statusCode: 500,
    };
  }
}

// reset shop admin password action

export async function resetShopAdminPasswordAction(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireSuperAdmin();

  // normal object
  const formDataObject = Object.fromEntries(formData);

  // zod
  const validatedData = ResetPasswordInputSchema.safeParse(formDataObject);

  if (validatedData.error || !validatedData.success) {
    return {
      success: false,
      message: "Invalid Data",
      statusCode: 400,
    };
  }

  // same password check
  if (validatedData.data.newPassword !== validatedData.data.confirmPassword) {
    return {
      success: false,
      message: "Password and confirm password wont match",
      statusCode: 400,
    };
  }
  const newHashedPassword = await hashPassword(validatedData.data.newPassword);

  try {
    const result = await withTransaction(async (tx) => {
      // fetch
      const [existedUser] = await tx
        .select()
        .from(staffUserTable)
        .where(
          and(
            eq(staffUserTable.id, validatedData.data.staffUserId),
            eq(staffUserTable.role, "SHOP_ADMIN"),
          ),
        );

      if (!existedUser || existedUser.role !== "SHOP_ADMIN") {
        return {
          success: false,
          message: "Staff account wont exists",
          statusCode: 404,
        };
      }

      // update
      await tx
        .update(staffUserTable)
        .set({ hashedPassword: newHashedPassword })
        .where(
          and(
            eq(staffUserTable.id, validatedData.data.staffUserId),
            eq(staffUserTable.role, "SHOP_ADMIN"),
          ),
        );

      // log
      await tx.insert(settingsAuditLogsTable).values({
        staffUser: Number(session.sub),
        settingFieldName: "hashed_password",
        oldValue: "",
        newValue: `Set for ${existedUser.email}`,
      });

      return {
        success: true,
        message: "Successfully reset shop admin password",
        statusCode: 200,
      };
    });

    if (result.success) {
      revalidatePath("/superadmin");
    }

    return result;
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Failed to reset shop admin password",
      statusCode: 500,
    };
  }
}
