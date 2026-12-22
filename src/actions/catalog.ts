"use server";

import ImageKit from "@imagekit/nodejs";
import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { db, withTransaction } from "@/db";
import {
  productsTable,
  productImagesTable,
  categoriesTable,
  heroSectionReelsTable,
} from "@/db/schema";
import { requireShopAdmin } from "@/lib/auth/guards";
import { slugify } from "@/lib/format";
import {
  ProductUpsertSchema,
  type ProductUpsertInputType,
  ToggleProductFieldSchema,
  CategoryInputType,
  CategorySchema,
  HeroReelInputType,
  HeroReelSchema,
} from "@/lib/validations/catalog";

let client: ImageKit | null = null;

export async function getImageKitClient(): Promise<ImageKit> {
  if (client) {
    return client;
  }

  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY?.trim();
  if (!privateKey) {
    throw new Error("Missing IMAGEKIT_PRIVATE_KEY environment variable");
  }

  client = new ImageKit({ privateKey });
  return client;
}

export async function deleteImageKitFilesByIds(
  filesIdsArray: Array<string | null | undefined>,
): Promise<void> {
  // array cleanining
  const clearnedIdsArray = filesIdsArray
    .map((id) => id?.trim())
    .filter((id): id is string => Boolean(id));

  const IdsSet = new Set(clearnedIdsArray);

  const IdsUniqueArray = Array.from(IdsSet);

  // check
  if (IdsUniqueArray.length === 0) {
    return;
  }

  const client = await getImageKitClient();

  // delete
  for (const fileId of IdsUniqueArray) {
    try {
      await client.files.delete(fileId);
    } catch (error) {
      console.warn(`Field to delete image kit file ${fileId}`, error);
    }
  }
}

export async function createOrUpdateProductAction(
  input: ProductUpsertInputType,
) {
  await requireShopAdmin();

  const parsed = ProductUpsertSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid product data");
  }

  const data = parsed.data;
  const baseSlug = slugify(data.title);

  let existingWithSlug;

  if (data.id) {
    // Editing: check if a DIFFERENT product already uses this slug
    existingWithSlug = await db
      .select({ id: productsTable.id })
      .from(productsTable)
      .where(
        and(eq(productsTable.slug, baseSlug), ne(productsTable.id, data.id)),
      )
      .limit(1);
  } else {
    // Creating: check if ANY product already uses this slug
    existingWithSlug = await db
      .select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.slug, baseSlug))
      .limit(1);
  }

  let finalSlug = baseSlug;

  if (existingWithSlug.length > 0) {
    const randomSuffix = crypto.randomBytes(2).toString("hex");
    finalSlug = `${baseSlug}-${randomSuffix}`;
  }

  const removedFileIds: string[] = [];
  let savedProductId: number;
  let previousSlug: string | null = null;

  await withTransaction(async (tx) => {
    if (data.id) {
      // fetch existing slug + image fileIds for diffing
      const [existingProduct] = await tx
        .select({ id: productsTable.id, slug: productsTable.slug })
        .from(productsTable)
        .where(eq(productsTable.id, data.id))
        .limit(1);

      if (!existingProduct) {
        throw new Error("Product not found");
      }

      previousSlug = existingProduct.slug;

      const existingImages = await tx
        .select({ publicObjectFileId: productImagesTable.publicObjectFileId })
        .from(productImagesTable)
        .where(eq(productImagesTable.productId, data.id));

      const nextFileIds = new Set(
        data.images
          .map((img) => img.fileId)
          .filter((id): id is string => Boolean(id)),
      );

      for (const img of existingImages) {
        const fileId = img.publicObjectFileId;

        if (fileId && !nextFileIds.has(fileId)) {
          removedFileIds.push(fileId);
        }
      }

      // update product row
      await tx
        .update(productsTable)
        .set({
          title: data.title,
          slug: finalSlug,
          categoryId: data.categoryId,
          description: data.description,
          salePrice: data.salePrice,
          stockQuantity: data.stockQuantity,
          isRentable: data.isRentable,
          isFeatured: data.isFeatured,
          isActive: data.isActive,
        })
        .where(eq(productsTable.id, data.id));

      // replace product_images rows in submitted order
      await tx
        .delete(productImagesTable)
        .where(eq(productImagesTable.productId, data.id));
      savedProductId = data.id;
    } else {
      // create new product row
      const [created] = await tx
        .insert(productsTable)
        .values({
          title: data.title,
          slug: finalSlug,
          categoryId: data.categoryId,
          description: data.description,
          salePrice: data.salePrice,
          stockQuantity: data.stockQuantity,
          isRentable: data.isRentable,
          isFeatured: data.isFeatured,
          isActive: data.isActive,
        })
        .returning({ id: productsTable.id });

      savedProductId = created.id;
    }

    if (data.images.length > 0) {
      await tx.insert(productImagesTable).values(
        data.images.map((img, index) => ({
          productId: savedProductId,
          publicObjectKey: img.filePath,
          publicObjectFileId: img.fileId ?? null,
          sortOrder: index + 1, // 1 = primary image
        })),
      );
    }
  });

  // delete orphaned files from imageKit only after Postgres commits
  await deleteImageKitFilesByIds(removedFileIds);

  revalidatePath("/");
  revalidatePath("/catalog");
  revalidatePath("/admin/products");
  revalidatePath(`/product/${finalSlug}`);
  if (previousSlug && previousSlug !== finalSlug) {
    revalidatePath(`/product/${previousSlug}`);
  }

  return { id: savedProductId!, slug: finalSlug };
}

type ToggleableProductField = "isActive" | "isFeatured" | "isRentable";

export async function toggleProductStatusAction(
  id: number,
  field: ToggleableProductField,
) {
  await requireShopAdmin();

  const parsedField = ToggleProductFieldSchema.safeParse(field);
  if (!parsedField.success) {
    throw new Error("Invalid product field to toggle");
  }

  const [existingProduct] = await db
    .select({
      slug: productsTable.slug,
      isActive: productsTable.isActive,
      isFeatured: productsTable.isFeatured,
      isRentable: productsTable.isRentable,
    })
    .from(productsTable)
    .where(eq(productsTable.id, id))
    .limit(1);

  if (!existingProduct) {
    throw new Error("Product not found");
  }

  if (parsedField.data === "isActive") {
    await db
      .update(productsTable)
      .set({ isActive: !existingProduct.isActive })
      .where(eq(productsTable.id, id));
  } else if (parsedField.data === "isFeatured") {
    await db
      .update(productsTable)
      .set({ isFeatured: !existingProduct.isFeatured })
      .where(eq(productsTable.id, id));
  } else {
    await db
      .update(productsTable)
      .set({ isRentable: !existingProduct.isRentable })
      .where(eq(productsTable.id, id));
  }

  revalidatePath("/");
  revalidatePath("/catalog");
  revalidatePath("/admin/products");
  revalidatePath(`/product/${existingProduct.slug}`);
}

export async function deleteProductAction(id: number) {
  const session = await requireShopAdmin();

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid product ID");
  }

  if (session.role === "DEMO_ADMIN" && id <= 10) {
    throw new Error(
      "Demo admin accounts cannot delete the initial seeded products.",
    );
  }

  const existingImages = await db
    .select({ publicObjectFileId: productImagesTable.publicObjectFileId })
    .from(productImagesTable)
    .where(eq(productImagesTable.productId, id));

  const fileIdsToDeleteArray: Array<string | null> = [];
  for (const imageObj of existingImages) {
    fileIdsToDeleteArray.push(imageObj.publicObjectFileId);
  }

  const [deletedProduct] = await db
    .delete(productsTable)
    .where(eq(productsTable.id, id))
    .returning({ id: productsTable.id });

  if (!deletedProduct) {
    throw new Error("Product not found");
  }

  await deleteImageKitFilesByIds(fileIdsToDeleteArray);

  revalidatePath("/");
  revalidatePath("/catalog");
  revalidatePath("/admin/products");
}

export async function upsertCategoryAction(input: CategoryInputType) {
  await requireShopAdmin();

  const parsed = CategorySchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid category data");
  }

  const data = parsed.data;

  let rawSlugSource = data.displayName;
  if (data.slug) {
    rawSlugSource = data.slug;
  }

  const finalSlug = slugify(rawSlugSource);
  if (!finalSlug) {
    throw new Error("Could not generate a valid slug from category name");
  }

  let existingWithSlug;
  if (data.id) {
    existingWithSlug = await db
      .select({ id: categoriesTable.id })
      .from(categoriesTable)
      .where(
        and(
          eq(categoriesTable.slug, finalSlug),
          ne(categoriesTable.id, data.id),
        ),
      )
      .limit(1);
  } else {
    existingWithSlug = await db
      .select({ id: categoriesTable.id })
      .from(categoriesTable)
      .where(eq(categoriesTable.slug, finalSlug))
      .limit(1);
  }

  if (existingWithSlug.length > 0) {
    throw new Error("A category with this name or slug already exists");
  }

  let savedCategoryId: number;

  if (data.id) {
    const [updated] = await db
      .update(categoriesTable)
      .set({
        displayName: data.displayName,
        slug: finalSlug,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      })
      .where(eq(categoriesTable.id, data.id))
      .returning({ id: categoriesTable.id });

    if (!updated) {
      throw new Error("Category not found");
    }

    savedCategoryId = updated.id;
  } else {
    const [created] = await db
      .insert(categoriesTable)
      .values({
        displayName: data.displayName,
        slug: finalSlug,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      })
      .returning({ id: categoriesTable.id });

    savedCategoryId = created.id;
  }

  revalidatePath("/");
  revalidatePath("/catalog");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");

  return { id: savedCategoryId, slug: finalSlug };
}

export async function upsertHeroReelAction(input: HeroReelInputType) {
  await requireShopAdmin();

  const parsed = HeroReelSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message ?? "Invalid hero reel data",
    );
  }

  const data = parsed.data;
  let oldFileIdToDelete: string | null = null;
  let savedReelId: number;

  if (data.id) {
    const [existingReel] = await db
      .select({
        id: heroSectionReelsTable.id,
        publicVideoFileId: heroSectionReelsTable.publicVideoFileId,
      })
      .from(heroSectionReelsTable)
      .where(eq(heroSectionReelsTable.id, data.id))
      .limit(1);

    if (!existingReel) {
      throw new Error("Hero reel not found");
    }

    const existingFileId = existingReel.publicVideoFileId;
    let nextFileId: string | null = null;

    if (data.publicVideoFileId) {
      nextFileId = data.publicVideoFileId;
    }

    if (existingFileId && existingFileId) {
      oldFileIdToDelete = existingFileId;
    }

    await db
      .update(heroSectionReelsTable)
      .set({
        productId: data.productId,
        caption: data.caption,
        publicVideoObjectKey: data.publicVideoObjectKey,
        sortOrder: data.sortOrder,
        activeFlag: data.activeFlag,
        mediaType: data.mediaType,
        publicVideoFileId: nextFileId,
      })
      .where(eq(heroSectionReelsTable.id, data.id));

    savedReelId = existingReel.id;
  } else {
    let nextFileId: string | null = null;
    if (data.publicVideoFileId) {
      nextFileId = data.publicVideoFileId;
    }
    const [created] = await db
      .insert(heroSectionReelsTable)
      .values({
        productId: data.productId,
        caption: data.caption,
        publicVideoObjectKey: data.publicVideoObjectKey,
        sortOrder: data.sortOrder,
        activeFlag: data.activeFlag,
        mediaType: data.mediaType,
        publicVideoFileId: nextFileId,
      })
      .returning({ id: heroSectionReelsTable.id });

    savedReelId = created.id;
  }

  await deleteImageKitFilesByIds([oldFileIdToDelete]);

  // 5. Refresh cached pages
  revalidatePath("/");
  revalidatePath("/admin/hero-video");

  return { id: savedReelId };
}

export async function deleteHeroReelAction(id: number) {
  await requireShopAdmin();

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid hero reel ID");
  }

  const [existingReel] = await db
    .select({
      id: heroSectionReelsTable.id,
      publicVideoFileId: heroSectionReelsTable.publicVideoFileId,
    })
    .from(heroSectionReelsTable)
    .where(eq(heroSectionReelsTable.id, id))
    .limit(1);

  if (!existingReel) {
    throw new Error("Hero reel not found");
  }

  await db
    .delete(heroSectionReelsTable)
    .where(eq(heroSectionReelsTable.id, id));

  await deleteImageKitFilesByIds([existingReel.publicVideoFileId]);

  revalidatePath("/");
  revalidatePath("/admin/hero-video");
}

export async function deleteCategoryAction(id: number) {
  await requireShopAdmin();

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid category ID.");
  }

  // check if the category exists
  const [existingCategory] = await db
    .select({ id: categoriesTable.id, slug: categoriesTable.slug })
    .from(categoriesTable)
    .where(eq(categoriesTable.id, id))
    .limit(1);

  if (!existingCategory) {
    throw new Error("Category not found.");
  }

  // block deletion if any product is still linked to this category
  const [linkedProduct] = await db
    .select({ id: productsTable.id })
    .from(productsTable)
    .where(eq(productsTable.categoryId, id))
    .limit(1);

  if (linkedProduct) {
    throw new Error(
      "Cannot delete this category because some products still use it. Move or delete those products first.",
    );
  }

  await db.delete(categoriesTable).where(eq(categoriesTable.id, id));

  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath("/");
  revalidatePath("/catalog");
}
