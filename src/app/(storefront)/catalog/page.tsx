export const instant = false;

import { Suspense } from "react";
import Link from "next/link";
import { Image } from "@imagekit/next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";

import { formatINR } from "@/lib/format";
import { categoriesTable } from "@/db/schema";
import { getFilteredCatalog } from "@/db/queries";
import CatalogFilters from "@/components/custome/storefront/catalog-filters";

interface CatalogPageProps {
  searchParams: Promise<{
    search?: string;
    category?: string;
    rentableOnly?: string;
    sort?: string;
  }>;
}

async function CatalogContent({ searchParams }: CatalogPageProps) {
  const params = await searchParams;

  const searchQuery = params.search?.trim() ?? "";
  const categorySlug = params.category?.trim() ?? "";
  const rentableOnly = params.rentableOnly === "true";

  let sortBy: "newest" | "price_asc" | "price_desc" = "newest";
  if (params.sort === "price_asc") {
    sortBy = "price_asc";
  } else if (params.sort === "price_desc") {
    sortBy = "price_desc";
  }

  const [categoryOptions, productsList] = await Promise.all([
    db
      .select({
        id: categoriesTable.id,
        displayName: categoriesTable.displayName,
        slug: categoriesTable.slug,
      })
      .from(categoriesTable)
      .where(eq(categoriesTable.isActive, true))
      .orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.id)),

    getFilteredCatalog({
      search: searchQuery || undefined,
      categorySlug: categorySlug || undefined,
      rentableOnly,
      sort: sortBy,
    }),
  ]);

  return (
    <div className="space-y-8">
      <CatalogFilters categories={categoryOptions} />

      <div className="flex items-center justify-between text-sm text-neutral-600">
        <p>{productsList.length} pieces found</p>
      </div>

      {productsList.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-10 text-center">
          <p className="text-sm text-neutral-600">
            No products match your current filters.
          </p>
          <Link
            href="/catalog"
            className="mt-3 inline-block text-sm font-semibold text-emerald-900 hover:underline"
          >
            Reset filters
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {productsList.map((product) => {
            return (
              <Link
                key={product.id}
                href={`/product/${product.slug}`}
                className="group overflow-hidden rounded-lg border border-emerald-900/10 bg-white transition hover:border-amber-400 hover:shadow-md"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-neutral-100">
                  {product.primaryImageKey ? (
                    <Image
                      src={product.primaryImageKey}
                      alt={product.title}
                      width={400}
                      height={400}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                      No image
                    </div>
                  )}

                  {product.isRentable && (
                    <span className="absolute left-2 top-2 rounded-full bg-emerald-950/90 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                      Rentable
                    </span>
                  )}
                </div>

                <div className="space-y-1 p-3">
                  <h2 className="line-clamp-1 text-sm font-medium text-neutral-900">
                    {product.title}
                  </h2>
                  <p className="text-sm font-semibold text-emerald-900">
                    {formatINR(product.salePrice)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function CatalogPage({ searchParams }: CatalogPageProps) {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <div className="space-y-1 border-b border-emerald-900/15 pb-4">
        <h1 className="text-3xl font-semibold text-emerald-950">Catalog</h1>
        <p className="text-sm text-neutral-600">
          Browse jewellery available to purchase or rent.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-lg border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500">
            Loading catalog...
          </div>
        }
      >
        <CatalogContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
