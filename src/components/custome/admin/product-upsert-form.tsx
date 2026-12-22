"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Image } from "@imagekit/next";

import { createOrUpdateProductAction } from "@/actions/catalog";
import MediaUploader, { UploadedMedia } from "./media-uploader";

export interface CategoryOption {
  id: number;
  displayName: string;
}

export interface ProductImageItem {
  publicObjectKey: string;
  publicObjectFileId: string;
  sortOrder: number;
}

export interface EditableProduct {
  id: number;
  title: string;
  slug: string;
  categoryId: number | null;
  description: string | null;
  salePrice: number;
  stockQuantity: number;
  isRentable: boolean;
  isFeatured: boolean;
  isActive: boolean;
}

interface ProductUpsertFormProps {
  categories: CategoryOption[];
  initialProduct?: EditableProduct | null;
  initialImages?: ProductImageItem[];
}

const MAX_PRODUCT_IMAGES = 6;

export default function ProductUpsertForm({
  categories, // why this categories fetching outside from db and sending
  initialProduct = null,
  initialImages = [],
}: ProductUpsertFormProps) {
  const router = useRouter();
  const isEditing = initialProduct !== null;

  const [images, setImages] = useState<ProductImageItem[]>(initialImages);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  let defaultCategoryId = "";
  if (initialProduct && initialProduct.categoryId !== null) {
    defaultCategoryId = String(initialProduct.categoryId);
  }

  let defaultDescription = "";
  if (initialProduct && initialProduct.description !== null) {
    defaultDescription = initialProduct.description;
  }

  function handleImageUploaded(media: UploadedMedia) {
    setErrorMessage(null);

    setImages((prevImages) => {
      if (prevImages.length >= MAX_PRODUCT_IMAGES) {
        return prevImages;
      }

      const nextImage: ProductImageItem = {
        publicObjectKey: media.filePath,
        publicObjectFileId: media.fileId,
        sortOrder: prevImages.length + 1,
      };

      return [...prevImages, nextImage];
    });
  }

  function handleRemoveImage(indexToRemove: number) {
    setImages((prevImages) => {
      const remaining = prevImages.filter((_, index) => {
        return index !== indexToRemove;
      });

      // Re-number sortOrder sequentially: 1, 2, 3...
      return remaining.map((img, index) => {
        return {
          ...img,
          sortOrder: index + 1,
        };
      });
    });
  }

  function handleMakePrimary(indexToMove: number) {
    if (indexToMove === 0) {
      return;
    }

    setImages((prevImages) => {
      const selected = prevImages[indexToMove];
      const others = prevImages.filter((_, index) => {
        return index !== indexToMove;
      });

      return [selected, ...others].map((img, index) => {
        return {
          ...img,
          sortOrder: index + 1,
        };
      });
    });
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (isUploading) {
      setErrorMessage("Please wait for the image upload to finish.");
      return;
    }

    const formData = new FormData(event.currentTarget);

    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const categoryIdRaw = String(formData.get("categoryId") ?? "").trim();
    const salePriceRaw = Number(formData.get("salePrice"));
    const stockQuantityRaw = Number(formData.get("stockQty"));

    const isActive = formData.get("isActive") === "on";
    const isFeatured = formData.get("isFeatured") === "on";
    const isRentable = formData.get("isRentable") === "on";

    //* cannot we here use zod ?

    if (!title) {
      setErrorMessage("Product title is required.");
      return;
    }

    if (!Number.isFinite(salePriceRaw) || salePriceRaw < 0) {
      setErrorMessage("Please enter a valid price (0 or higher).");
      return;
    }

    if (!Number.isInteger(stockQuantityRaw) || stockQuantityRaw < 0) {
      setErrorMessage("Please enter a valid stock quantity (0 or higher).");
      return;
    }

    if (!categoryIdRaw) {
      setErrorMessage("Please select a category.");
      return;
    }

    const categoryId = Number(categoryIdRaw);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      setErrorMessage("Please select a valid category.");
      return;
    }

    let productId: number | undefined = undefined;
    if (initialProduct) {
      productId = initialProduct.id;
    }

    const formattedImages = images.map((img) => {
      return {
        filePath: img.publicObjectKey,
        fileId: img.publicObjectFileId,
      };
    });

    setIsSaving(true);

    try {
      await createOrUpdateProductAction({
        id: productId,
        title,
        description,
        categoryId,
        salePrice: salePriceRaw,
        stockQuantity: stockQuantityRaw,
        isActive,
        isFeatured,
        isRentable,
        images: formattedImages,
      });

      router.push("/admin/products");
      router.refresh();
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Could not save product. Please try again.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  let submitButtonText = "Create Product";
  if (isEditing) {
    submitButtonText = "Save Changes";
  }
  if (isUploading) {
    submitButtonText = "Uploading image...";
  }
  if (isSaving) {
    submitButtonText = "Saving...";
  }

  const remainingSlots = MAX_PRODUCT_IMAGES - images.length;

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-2xl space-y-6 rounded-lg border border-neutral-200 bg-white p-6"
    >
      {errorMessage && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMessage}
        </p>
      )}

      {/* Title */}
      <div className="space-y-1.5">
        <label
          htmlFor="title"
          className="block text-sm font-medium text-neutral-800"
        >
          Product Title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          defaultValue={initialProduct ? initialProduct.title : ""}
          placeholder="e.g. Kundan Bridal Necklace Set"
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
        />
      </div>

      {/* Price & Stock */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="salePrice"
            className="block text-sm font-medium text-neutral-800"
          >
            Price (INR)
          </label>
          <input
            id="salePrice"
            name="salePrice"
            type="number"
            min="0"
            step="1"
            required
            defaultValue={initialProduct ? initialProduct.salePrice : ""}
            placeholder="e.g. 2499"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="stockQty"
            className="block text-sm font-medium text-neutral-800"
          >
            Stock Quantity
          </label>
          <input
            id="stockQty"
            name="stockQty"
            type="number"
            min="0"
            step="1"
            required
            defaultValue={initialProduct ? initialProduct.stockQuantity : 0}
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Category Dropdown */}
      <div className="space-y-1.5">
        <label
          htmlFor="categoryId"
          className="block text-sm font-medium text-neutral-800"
        >
          Category
        </label>
        <select
          id="categoryId"
          name="categoryId"
          defaultValue={defaultCategoryId}
          className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
        >
          <option value="">Uncategorized</option>
          {categories.map((category) => {
            return (
              <option key={category.id} value={String(category.id)}>
                {category.displayName}
              </option>
            );
          })}
        </select>
      </div>

      {/* Free-text Description */}
      <div className="space-y-1.5">
        <label
          htmlFor="description"
          className="block text-sm font-medium text-neutral-800"
        >
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          defaultValue={defaultDescription}
          placeholder="Material, finish, weight, care instructions..."
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
        />
      </div>

      {/* Boolean Flags */}
      <div className="flex flex-wrap gap-6 rounded-md border border-neutral-200 bg-neutral-50 p-4">
        <label className="flex items-center gap-2 text-sm text-neutral-800">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={initialProduct ? initialProduct.isActive : true}
            className="h-4 w-4 rounded border-neutral-300"
          />
          Active (visible to shoppers)
        </label>

        <label className="flex items-center gap-2 text-sm text-neutral-800">
          <input
            type="checkbox"
            name="isFeatured"
            defaultChecked={initialProduct ? initialProduct.isFeatured : false}
            className="h-4 w-4 rounded border-neutral-300"
          />
          Featured on homepage
        </label>

        <label className="flex items-center gap-2 text-sm text-neutral-800">
          <input
            type="checkbox"
            name="isRentable"
            defaultChecked={initialProduct ? initialProduct.isRentable : false}
            className="h-4 w-4 rounded border-neutral-300"
          />
          Available for rent
        </label>
      </div>

      {/* Product Images (max 6) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-neutral-800">
            Product Images ({images.length}/{MAX_PRODUCT_IMAGES})
          </p>
          <p className="text-xs text-neutral-500">
            Image #1 is the primary thumbnail
          </p>
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((img, index) => {
              const isPrimary = index === 0;

              return (
                <div
                  key={img.publicObjectFileId}
                  className="space-y-2 rounded-md border border-neutral-200 p-2"
                >
                  <Image
                    src={img.publicObjectKey}
                    alt={`Product image ${index + 1}`}
                    width={240}
                    height={240}
                    className="h-28 w-full rounded object-cover"
                  />

                  <div className="flex items-center justify-between gap-1 text-xs">
                    {isPrimary ? (
                      <span className="font-semibold text-emerald-700">
                        Primary (#1)
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          handleMakePrimary(index);
                        }}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        Make #1
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        handleRemoveImage(index);
                      }}
                      className="font-medium text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {remainingSlots > 0 ? (
          <MediaUploader
            folder="products"
            accept="image"
            label={`Add image (${remainingSlots} remaining)`}
            onUploadSuccess={handleImageUploaded}
            onUploadingChange={setIsUploading}
          />
        ) : (
          <p className="text-xs text-neutral-500">
            Maximum of {MAX_PRODUCT_IMAGES} images reached. Remove one to upload
            another.
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 border-t border-neutral-200 pt-4">
        <button
          type="button"
          onClick={() => {
            router.push("/admin/products");
          }}
          className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isUploading || isSaving}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
        >
          {submitButtonText}
        </button>
      </div>
    </form>
  );
}
