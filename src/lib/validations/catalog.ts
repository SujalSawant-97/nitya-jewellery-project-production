//* zod input schema validation
import { z } from "zod";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 20 * 1024 * 1024; // 20 MB

export const PublicUploadAuthSchema = z
  .object({
    folder: z.enum(["products", "hero", "reviews"]),
    fileName: z.string().min(1),
    contentType: z.enum(["image/webp", "image/jpeg", "image/png", "video/mp4"]),
    byteSize: z.number().int().positive(),
  })
  .superRefine((data, ctx) => {
    if (
      data.contentType.startsWith("image/") &&
      data.byteSize > MAX_IMAGE_BYTES
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["byteSize"],
        message: "Images must be 5 MB or smaller",
      });
    }

    if (data.contentType === "video/mp4" && data.byteSize > MAX_VIDEO_BYTES) {
      ctx.addIssue({
        code: "custom",
        path: ["byteSize"],
        message: "Videos must be 20 MB or smaller",
      });
    }
  });

export type PublicUploadAuthInputType = z.infer<typeof PublicUploadAuthSchema>;

export const ImageAssetSchema = z.object({
  filePath: z.string().min(1),
  fileId: z.string().min(1).nullable().optional(),
});

export const ProductUpsertSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  title: z.string().trim().min(1, "Title is required"),
  categoryId: z.coerce.number().int().positive("Category is required"),
  description: z.string().trim().default(""),
  salePrice: z.coerce
    .number()
    .int("Price must be a whole number (no decimals)")
    .min(0, "Price cannot be negative"),
  stockQuantity: z.coerce
    .number()
    .int("Stock quantity must be a whole number")
    .min(0, "Stock cannot be negative"),
  isRentable: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  images: z.array(ImageAssetSchema).max(6, "Maximum 6 images allowed"),
});

export type ProductUpsertInputType = z.infer<typeof ProductUpsertSchema>;

export const CategorySchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  displayName: z.string().trim().min(1, "Category name is required"),
  slug: z.string().trim().min(1).optional(),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export type CategoryInputType = z.infer<typeof CategorySchema>;

export const HeroReelSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  productId: z.coerce.number().int().positive().nullable().optional(),
  caption: z.string().trim().default(""),
  mediaType: z.enum(["VIDEO", "IMAGE"]).default("VIDEO"),
  publicVideoObjectKey: z.string().trim().min(1, "Video file path is required"),
  publicVideoFileId: z.string().min(1).nullable().optional(),
  sortOrder: z.coerce.number().int().min(1).default(1),
  activeFlag: z.boolean().default(true),
});

export type HeroReelInputType = z.infer<typeof HeroReelSchema>;

export const ToggleProductFieldSchema = z.enum([
  "isActive",
  "isFeatured",
  "isRentable",
]);
