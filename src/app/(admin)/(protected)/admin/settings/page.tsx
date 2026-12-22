export const instant = false;

import { db } from "@/db";
import { storeSettingsTable } from "@/db/schema";
import StoreSettingsForm from "@/components/custome/admin/store-settings-form";
import { eq } from "drizzle-orm";
import { requireShopAdminPage } from "@/lib/auth/guards";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import MediaUploader from "@/components/custome/admin/media-uploader";
import MediaUploaderTest from "../MediaUploaderTest";

const ShopSettingsPage = async () => {
  // fetch store settings data
  const [data] = await db
    .select()
    .from(storeSettingsTable)
    .where(eq(storeSettingsTable.id, 1));

  if (!data) {
    throw new Error("Store settings row (id=1) not found ");
  }

  const session = await requireShopAdminPage();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Shop Setting Page
        </h1>
        <p className="text-sm text-muted-foreground">For admins only</p>
      </div>
      <StoreSettingsForm data={data} />
      {/* <MediaUploaderTest /> */}
      {session.role === "SUPERADMIN" && (
        <div>
          <Link
            href="/superadmin"
            className={buttonVariants({ variant: "outline" })}
          >
            Go to Superadmin
          </Link>
        </div>
      )}
    </div>
  );
};

export default ShopSettingsPage;
