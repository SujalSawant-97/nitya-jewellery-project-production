"use server";

//* admins server actions

import { settingsAuditLogsTable, storeSettingsTable } from "@/db/schema";
import { requireShopAdmin } from "@/lib/auth/guards";
import { ShopSettingsInputSchema } from "@/lib/validations/auth";
import { db, withTransaction } from "@/db";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

// server action for updating store settings page

// action state
type AdminActionState = {
  success: boolean;
  message: string;
  statusCode: number;
};

export async function updateStoreSettingsAction(
  prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  // check guard
  const session = await requireShopAdmin();

  // input check
  const formDataObject = await Object.fromEntries(formData);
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
    await withTransaction(async (tx) => {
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
      if (auditRowsArray.length === 0) return;

      // update settings table
      await tx
        .update(storeSettingsTable)
        .set(updatesObject)
        .where(eq(storeSettingsTable.id, 1));

      // log
      await tx.insert(settingsAuditLogsTable).values(auditRowsArray);
    });

    revalidatePath("/admin", "layout");
    revalidatePath("/home");

    return {
      success: true,
      message: "Store settings updated",
      statusCode: 200,
    };
  } catch (error) {
    return {
      success: false,
      message: "Failed to update settings",
      statusCode: 500,
    };
  }
}
