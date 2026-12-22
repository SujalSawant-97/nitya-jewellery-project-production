export const instant = false;

import Link from "next/link";
import { ImageKitProvider } from "@imagekit/next";
import { requireShopAdmin } from "@/lib/auth/guards";
import { getImageKitEndpoint } from "@/lib/storage/url";
import AdminProductList from "@/components/custome/admin/admin-product-list";
import { getAdminProducts } from "@/db/queries";

export default async function AdminProductsPage() {
  await requireShopAdmin();

  // fetch
  const productsList = await getAdminProducts();
  const urlEndpoint = getImageKitEndpoint();

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Products</h1>
          <p className="text-sm text-neutral-600">
            {productsList.length} total items in catalog
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          + Add Product
        </Link>
      </div>

      {/* Provides urlEndpoint from server env so Client Components never need NEXT_PUBLIC_* */}
      <ImageKitProvider urlEndpoint={urlEndpoint}>
        <AdminProductList products={productsList} />
      </ImageKitProvider>
    </div>
  );
}
