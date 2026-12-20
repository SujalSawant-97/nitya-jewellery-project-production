"use server";

import ImageKit from "@imagekit/nodejs";
import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { productsTable, productImagesTable } from "@/db/schema";
import { requireShopAdmin } from "@/lib/auth/guards";
import { slugify } from "@/lib/format";
import {
  ProductUpsertSchema,
  type ProductUpsertInput,
} from "@/lib/validations/catalog";

let client: ImageKit | null = null;

export function getImageKitClient(): ImageKit {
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

  const client = getImageKitClient();

  // delete
  for (const fileId of IdsUniqueArray) {
    try {
      await client.files.delete(fileId);
    } catch (error) {
      console.warn(`Field to delete image kit file ${fileId}`, error);
    }
  }
}

export async function createOrUpdateProductAction(input: ProductUpsertInput) {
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

  await db.transaction(async (tx) => {
    if (data.id) {
      // 1. Fetch existing slug + image fileIds for diffing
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

      // 2. Update product row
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

      // 3. Replace product_images rows in submitted order
      await tx
        .delete(productImagesTable)
        .where(eq(productImagesTable.productId, data.id));
      savedProductId = data.id;
    } else {
      // Create new product row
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

  // Delete orphaned files from ImageKit ONLY after Postgres commits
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
