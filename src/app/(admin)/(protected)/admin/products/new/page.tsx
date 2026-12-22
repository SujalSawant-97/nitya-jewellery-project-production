export const instant = false;

import { ImageKitProvider } from "@imagekit/next";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { requireShopAdmin } from "@/lib/auth/guards";
import { categoriesTable } from "@/db/schema";
import { getImageKitEndpoint } from "@/lib/storage/url";
import ProductUpsertForm from "@/components/custome/admin/product-upsert-form";

export default async function NewProductPage() {
  await requireShopAdmin();

  // * why fetching here and sendign thorugh props - we can do inside too ?
  // or is that client component
  const categoryOptions = await db
    .select({
      id: categoriesTable.id,
      displayName: categoriesTable.displayName,
    })
    .from(categoriesTable)
    .orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.id));

  const urlEndpoint = getImageKitEndpoint();

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">
          Add New Product
        </h1>
        <p className="text-sm text-neutral-600">
          Create a new jewellery item for your catalog.
        </p>
      </div>

      <ImageKitProvider urlEndpoint={urlEndpoint}>
        <ProductUpsertForm categories={categoryOptions} />
      </ImageKitProvider>
    </div>
  );
}
