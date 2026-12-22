import React from "react";
import { db } from "@/db";
import { storeSettingsTable } from "@/db/schema";
import StoreSettingsForm from "@/components/custome/admin/store-settings-form";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
export const instant = false;

const ShopSettingsPage = async () => {
  // fetch store settings data
  const [data] = await db
    .select()
    .from(storeSettingsTable)
    .where(eq(storeSettingsTable.id, 1));

  if (!data) {
    throw new Error("Store settings row (id=1) not found ");
  }

  // const session = await requireShopAdminPage();

  return (
    <div>
      <h1>Shop Setting Page</h1>
      <p>For admins only</p>
      <StoreSettingsForm data={data} />
      {/* {session.role === "SUPERADMIN" && ( */} - TEST
      {
        <Link
          href="/tsuperadmin"
          className={buttonVariants({ variant: "outline" })}
        >
          Go to Superadmin
        </Link>
      }
    </div>
  );
};

export default ShopSettingsPage;
