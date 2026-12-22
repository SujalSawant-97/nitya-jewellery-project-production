export const instant = false;

import { and, asc, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import {
  categoriesTable,
  heroSectionReelsTable,
  productImagesTable,
  productsTable,
  reviewsTable,
} from "@/db/schema";

export type CatalogSortOption = "newest" | "price_asc" | "price_desc";

export interface CatalogFilters {
  categorySlug?: string;
  search?: string;
  rentableOnly?: boolean;
  sort?: CatalogSortOption;
}

// homepage: active categoriesTable, 1 active hero reel, featured active productsTable
export async function getHomepageData() {
  // fetch categories
  const activeCategories = await db
    .select({
      id: categoriesTable.id,
      displayName: categoriesTable.displayName,
      slug: categoriesTable.slug,
      sortOrder: categoriesTable.sortOrder,
    })
    .from(categoriesTable)
    .where(eq(categoriesTable.isActive, true))
    .orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.id));

  // fetch hero reel
  const [activeHeroReel] = await db
    .select({
      id: heroSectionReelsTable.id,
      productId: heroSectionReelsTable.productId,
      caption: heroSectionReelsTable.caption,
      mediaType: heroSectionReelsTable.mediaType,
      publicVideoObjectKey: heroSectionReelsTable.publicVideoObjectKey,
    })
    .from(heroSectionReelsTable)
    .where(eq(heroSectionReelsTable.activeFlag, true))
    .orderBy(
      asc(heroSectionReelsTable.sortOrder),
      desc(heroSectionReelsTable.id),
    )
    .limit(1);

  // fetch features products
  const featuredProducts = await db
    .select({
      id: productsTable.id,
      title: productsTable.title,
      slug: productsTable.slug,
      salePrice: productsTable.salePrice,
      stockQuantity: productsTable.stockQuantity,
      isRentable: productsTable.isRentable,
      isFeatured: productsTable.isFeatured,
      primaryImageKey: productImagesTable.publicObjectKey,
    })
    .from(productsTable)
    .leftJoin(
      productImagesTable,
      and(
        eq(productImagesTable.productId, productsTable.id),
        eq(productImagesTable.sortOrder, 1),
      ),
    )
    .where(
      and(eq(productsTable.isActive, true), eq(productsTable.isFeatured, true)),
    )
    .orderBy(desc(productsTable.id));

  return {
    categoriesTable: activeCategories,
    heroReel: activeHeroReel ?? null,
    featuredProducts,
  };
}

// public catalog: filtered + sorted active productsTable with primary image
export async function getFilteredCatalog(filters: CatalogFilters = {}) {
  // conditions array to check filter and add it
  const conditionsArray = [eq(productsTable.isActive, true)]; // for active

  // filter category
  if (filters.categorySlug && filters.categorySlug.trim().length > 0) {
    conditionsArray.push(eq(categoriesTable.slug, filters.categorySlug.trim())); // add if filter is with categories
  }

  // filter rentable
  if (filters.rentableOnly === true) {
    conditionsArray.push(eq(productsTable.isRentable, true));
  }

  // filter search
  if (filters.search && filters.search.trim().length > 0) {
    const pattern = `%${filters.search.trim()}%`; // sql wildcard
    const searchCondition = or(
      ilike(productsTable.title, pattern),
      ilike(productsTable.description, pattern),
    );
    if (searchCondition) {
      conditionsArray.push(searchCondition); //add
    }
  }

  let orderByClause; // sort filter
  switch (filters.sort) {
    case "price_asc":
      orderByClause = asc(productsTable.salePrice);
      break;
    case "price_desc":
      orderByClause = desc(productsTable.salePrice);
      break;
    case "newest":
    default:
      orderByClause = desc(productsTable.id);
      break;
  }

  const rows = await db
    .select({
      id: productsTable.id,
      title: productsTable.title,
      slug: productsTable.slug,
      salePrice: productsTable.salePrice,
      stockQuantity: productsTable.stockQuantity,
      isRentable: productsTable.isRentable,
      isFeatured: productsTable.isFeatured,
      categoryName: categoriesTable.displayName,
      categorySlug: categoriesTable.slug,
      primaryImageKey: productImagesTable.publicObjectKey,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .leftJoin(
      productImagesTable,
      and(
        eq(productImagesTable.productId, productsTable.id),
        eq(productImagesTable.sortOrder, 1), // 1 image
      ),
    )
    .where(and(...conditionsArray)) // seperating
    .orderBy(orderByClause);

  return rows;
}

// product detail page: returns null if missing so the route calls notFound()
export async function getProductBySlug(slug: string) {
  const cleanSlug = slug.trim();
  if (!cleanSlug) {
    return null;
  }

  const [productRow] = await db
    .select({
      id: productsTable.id,
      title: productsTable.title,
      slug: productsTable.slug,
      description: productsTable.description,
      salePrice: productsTable.salePrice,
      stockQuantity: productsTable.stockQuantity,
      isRentable: productsTable.isRentable,
      isFeatured: productsTable.isFeatured,
      isActive: productsTable.isActive,
      categoryId: categoriesTable.id,
      categoryName: categoriesTable.displayName,
      categorySlug: categoriesTable.slug,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.slug, cleanSlug))
    .limit(1);

  if (!productRow) {
    return null;
  }

  // fetch all images of that product
  const imagesArray = await db
    .select({
      id: productImagesTable.id,
      publicObjectKey: productImagesTable.publicObjectKey,
      sortOrder: productImagesTable.sortOrder,
    })
    .from(productImagesTable)
    .where(eq(productImagesTable.productId, productRow.id))
    .orderBy(asc(productImagesTable.sortOrder), asc(productImagesTable.id));

  // reviews too
  const verifiedReviews = await db
    .select({
      id: reviewsTable.id,
      starRating: reviewsTable.starRating,
      reviewCommentText: reviewsTable.reviewCommentText,
      reviewPhotoKey: reviewsTable.reviewPhotoKey,
      createdAt: reviewsTable.createdAt,
    })
    .from(reviewsTable)
    .where(eq(reviewsTable.productId, productRow.id))
    .orderBy(desc(reviewsTable.createdAt));

  return {
    product: productRow,
    imagesArray,
    reviews: verifiedReviews,
  };
}

// admin fetch product for edit - by ID and few extra fields
// id is faster and consistent for admin opeartions
export async function getAdminProductById(id: number) {
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }

  const [productRow] = await db
    .select({
      id: productsTable.id,
      title: productsTable.title,
      slug: productsTable.slug,
      categoryId: productsTable.categoryId,
      description: productsTable.description,
      salePrice: productsTable.salePrice,
      stockQuantity: productsTable.stockQuantity,
      isRentable: productsTable.isRentable,
      isFeatured: productsTable.isFeatured,
      isActive: productsTable.isActive,
    })
    .from(productsTable)
    .where(eq(productsTable.id, id))
    .limit(1);

  if (!productRow) {
    return null;
  }

  const images = await db
    .select({
      id: productImagesTable.id,
      publicObjectKey: productImagesTable.publicObjectKey,
      publicObjectFileId: productImagesTable.publicObjectFileId, // extra
      sortOrder: productImagesTable.sortOrder,
    })
    .from(productImagesTable)
    .where(eq(productImagesTable.productId, productRow.id))
    .orderBy(asc(productImagesTable.sortOrder), asc(productImagesTable.id));

  return {
    product: productRow,
    images,
  };
}

// admin hero reel: includes publicVideoFileId so edits can delete replaced media
export async function getAdminHeroReel() {
  const [reel] = await db
    .select({
      id: heroSectionReelsTable.id,
      productId: heroSectionReelsTable.productId,
      caption: heroSectionReelsTable.caption,
      mediaType: heroSectionReelsTable.mediaType,
      publicVideoObjectKey: heroSectionReelsTable.publicVideoObjectKey,
      publicVideoFileId: heroSectionReelsTable.publicVideoFileId,
      sortOrder: heroSectionReelsTable.sortOrder,
      activeFlag: heroSectionReelsTable.activeFlag,
    })
    .from(heroSectionReelsTable)
    .orderBy(
      asc(heroSectionReelsTable.sortOrder),
      desc(heroSectionReelsTable.id),
    )
    .limit(1);

  return reel ?? null;
}

// admin product list: fetches ALL products
export async function getAdminProducts() {
  const rows = await db
    .select({
      id: productsTable.id,
      title: productsTable.title,
      slug: productsTable.slug,
      salePrice: productsTable.salePrice,
      stockQuantity: productsTable.stockQuantity,
      isActive: productsTable.isActive,
      isFeatured: productsTable.isFeatured,
      isRentable: productsTable.isRentable,
      categoryName: categoriesTable.displayName,
      primaryImageKey: productImagesTable.publicObjectKey,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .leftJoin(
      productImagesTable,
      and(
        eq(productImagesTable.productId, productsTable.id),
        eq(productImagesTable.sortOrder, 1),
      ),
    )
    .orderBy(desc(productsTable.id));

  return rows;
}
