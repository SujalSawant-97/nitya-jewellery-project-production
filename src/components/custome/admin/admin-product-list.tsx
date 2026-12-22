"use client";

import { useState } from "react";
import Link from "next/link";
import { Image } from "@imagekit/next";

import { formatINR } from "@/lib/format";
import {
  deleteProductAction,
  toggleProductStatusAction,
} from "@/actions/catalog";

export interface AdminProductRow {
  id: number;
  title: string;
  slug: string;
  salePrice: number;
  stockQuantity: number;
  isActive: boolean;
  isFeatured: boolean;
  isRentable: boolean;
  categoryName: string | null;
  primaryImageKey: string | null;
}

type ToggleField = "isActive" | "isFeatured" | "isRentable";

interface AdminProductListProps {
  products: AdminProductRow[];
}

// toggle button
interface ToggleButtonProps {
  label: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
}

// we can use shadcn toggle button to - is that make our html and css simpler
function ToggleButton({ label, active, disabled, onClick }: ToggleButtonProps) {
  let buttonStyle =
    "rounded-full border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100 disabled:opacity-50";
  if (active) {
    buttonStyle =
      "rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50";
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={buttonStyle}
    >
      {label}: {active ? "On" : "Off"}
    </button>
  );
}

export default function AdminProductList({ products }: AdminProductListProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // func to handle toggle buttons
  async function handleToggle(productId: number, field: ToggleField) {
    setErrorMessage(null);
    setBusyKey(`${productId}-${field}`);

    try {
      await toggleProductStatusAction(productId, field);
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Could not update product status.");
      }
    } finally {
      setBusyKey(null);
    }
  }

  // funct to handle delete button logic
  async function handleDelete(productId: number, title: string) {
    // admin get pop window for safety
    const confirmed = window.confirm(
      `Delete "${title}"? This will also remove its images from ImageKit.`,
    );
    if (!confirmed) {
      return;
    }

    setErrorMessage(null);
    setBusyKey(`${productId}-delete`);

    try {
      await deleteProductAction(productId);
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Could not delete product.");
      }
    } finally {
      setBusyKey(null);
    }
  }

  // edge cases check - for rendering products
  if (products.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-600">
        No products yet. Click <strong>+ Add Product</strong> to create your
        first item.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {errorMessage && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMessage}
        </p>
      )}

      {/* Mobile view: stacked cards */}
      <div className="space-y-3 md:hidden">
        {products.map((product) => {
          const isDeleting = busyKey === `${product.id}-delete`;

          return (
            <div
              key={product.id}
              className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4"
            >
              <div className="flex items-start gap-3">
                {product.primaryImageKey ? (
                  <Image
                    src={product.primaryImageKey}
                    alt={product.title}
                    width={64}
                    height={64}
                    className="h-16 w-16 rounded-md object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-md bg-neutral-100 text-xs text-neutral-500">
                    No image
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-neutral-900">
                    {product.title}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {product.categoryName ?? "Uncategorized"}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-neutral-900">
                    {formatINR(product.salePrice)} · Stock:{" "}
                    {product.stockQuantity}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <ToggleButton
                  label="Active"
                  active={product.isActive}
                  disabled={busyKey === `${product.id}-isActive`}
                  onClick={() => {
                    handleToggle(product.id, "isActive");
                  }}
                />
                <ToggleButton
                  label="Featured"
                  active={product.isFeatured}
                  disabled={busyKey === `${product.id}-isFeatured`}
                  onClick={() => {
                    handleToggle(product.id, "isFeatured");
                  }}
                />
                <ToggleButton
                  label="Rentable"
                  active={product.isRentable}
                  disabled={busyKey === `${product.id}-isRentable`}
                  onClick={() => {
                    handleToggle(product.id, "isRentable");
                  }}
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-neutral-100 pt-2">
                <Link
                  href={`/admin/products/${product.id}/edit`}
                  className="text-sm font-medium text-blue-600 hover:underline"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => {
                    handleDelete(product.id, product.title);
                  }}
                  className="text-sm font-medium text-red-600 hover:underline disabled:opacity-50"
                >
                  {isDeleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop view: table */}
      <div className="hidden overflow-x-auto rounded-lg border border-neutral-200 bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-600">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Toggles</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {products.map((product) => {
              const isDeleting = busyKey === `${product.id}-delete`;

              return (
                <tr key={product.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {product.primaryImageKey ? (
                        <Image
                          src={product.primaryImageKey}
                          alt={product.title}
                          width={48}
                          height={48}
                          className="h-12 w-12 rounded-md object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-md bg-neutral-100 text-[10px] text-neutral-500">
                          No img
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-neutral-900">
                          {product.title}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {product.categoryName ?? "Uncategorized"}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3 font-medium text-neutral-900">
                    {formatINR(product.salePrice)}
                  </td>

                  <td className="px-4 py-3 text-neutral-700">
                    {product.stockQuantity}
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <ToggleButton
                        label="Active"
                        active={product.isActive}
                        disabled={busyKey === `${product.id}-isActive`}
                        onClick={() => {
                          handleToggle(product.id, "isActive");
                        }}
                      />
                      <ToggleButton
                        label="Featured"
                        active={product.isFeatured}
                        disabled={busyKey === `${product.id}-isFeatured`}
                        onClick={() => {
                          handleToggle(product.id, "isFeatured");
                        }}
                      />
                      <ToggleButton
                        label="Rentable"
                        active={product.isRentable}
                        disabled={busyKey === `${product.id}-isRentable`}
                        onClick={() => {
                          handleToggle(product.id, "isRentable");
                        }}
                      />
                    </div>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-3">
                      <Link
                        href={`/admin/products/${product.id}/edit`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => {
                          handleDelete(product.id, product.title);
                        }}
                        className="font-medium text-red-600 hover:underline disabled:opacity-50"
                      >
                        {isDeleting ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
