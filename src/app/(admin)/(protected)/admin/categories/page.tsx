import { asc } from "drizzle-orm";
import { db } from "@/db";
import { categoriesTable } from "@/db/schema";
import { requireShopAdmin } from "@/lib/auth/guards";
import CategoryManager from "@/components/custome/admin/category-manager";

export const instant = false;

export default async function AdminCategoriesPage() {
  await requireShopAdmin();

  const categoryRows = await db
    .select({
      id: categoriesTable.id,
      displayName: categoriesTable.displayName,
      slug: categoriesTable.slug,
      sortOrder: categoriesTable.sortOrder,
      isActive: categoriesTable.isActive,
    })
    .from(categoriesTable)
    .orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.id));

  const normalizedCategories = categoryRows.map((row) => {
    let sortOrder = 0;
    if (row.sortOrder !== null) {
      sortOrder = row.sortOrder;
    }

    return {
      id: row.id,
      displayName: row.displayName,
      slug: row.slug,
      sortOrder,
      isActive: row.isActive,
    };
  });

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Categories</h1>
        <p className="text-sm text-neutral-600">
          Manage category names, display order, and visibility.
        </p>
      </div>

      <CategoryManager categories={normalizedCategories} />
    </div>
  );
}
