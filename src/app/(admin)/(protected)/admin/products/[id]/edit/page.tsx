export const instant = false;

import { notFound } from "next/navigation";
import { ImageKitProvider } from "@imagekit/next";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { requireShopAdmin } from "@/lib/auth/guards";
import { getAdminProductById } from "@/db/queries";
import { categoriesTable } from "@/db/schema";
import { getImageKitEndpoint } from "@/lib/storage/url";
import ProductUpsertForm from "@/components/custome/admin/product-upsert-form";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({
  params,
}: EditProductPageProps) {
  await requireShopAdmin();

  const resolvedParams = await params;
  const productId = Number(resolvedParams.id);

  if (!Number.isInteger(productId) || productId <= 0) {
    notFound();
  }

  const [productData, categoryOptions] = await Promise.all([
    getAdminProductById(productId),
    db
      .select({
        id: categoriesTable.id,
        displayName: categoriesTable.displayName,
      })
      .from(categoriesTable)
      .orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.id)),
  ]);

  if (!productData) {
    notFound();
  }

  const initialImages = productData.images
    .filter((img) => {
      return img.publicObjectKey !== null;
    })
    .map((img, index) => {
      let fileId = "";
      if (img.publicObjectFileId !== null) {
        fileId = img.publicObjectFileId;
      }

      let sortOrder = index + 1;
      if (img.sortOrder !== null) {
        sortOrder = img.sortOrder;
      }

      return {
        publicObjectKey: img.publicObjectKey as string,
        publicObjectFileId: fileId,
        sortOrder,
      };
    });

  const urlEndpoint = getImageKitEndpoint();

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">
          Edit Product
        </h1>
        <p className="text-sm text-neutral-600">
          Updating: {productData.product.title}
        </p>
      </div>

      <ImageKitProvider urlEndpoint={urlEndpoint}>
        <ProductUpsertForm
          categories={categoryOptions}
          initialProduct={productData.product}
          initialImages={initialImages}
        />
      </ImageKitProvider>
    </div>
  );
}
