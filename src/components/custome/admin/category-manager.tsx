"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteCategoryAction, upsertCategoryAction } from "@/actions/catalog";

export interface AdminCategoryRow {
  id: number;
  displayName: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
}

interface CategoryManagerProps {
  categories: AdminCategoryRow[];
}

export default function CategoryManager({ categories }: CategoryManagerProps) {
  const router = useRouter();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [sortOrder, setSortOrder] = useState("1");
  const [isActive, setIsActive] = useState(true);

  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setDisplayName("");
    setSortOrder(String(categories.length + 1));
    setIsActive(true);
    setErrorMessage(null);
  }

  function handleStartEdit(category: AdminCategoryRow) {
    setEditingId(category.id);
    setDisplayName(category.displayName);
    setSortOrder(String(category.sortOrder));
    setIsActive(category.isActive);
    setErrorMessage(null);
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = displayName.trim();
    const parsedSortOrder = Number(sortOrder);

    if (!trimmedName) {
      setErrorMessage("Category name is required.");
      return;
    }

    if (!Number.isInteger(parsedSortOrder) || parsedSortOrder < 0) {
      setErrorMessage("Sort order must be a whole number (0 or higher).");
      return;
    }

    let idToSend: number | undefined = undefined;
    if (editingId !== null) {
      idToSend = editingId;
    }

    setIsSaving(true);

    try {
      await upsertCategoryAction({
        id: idToSend,
        displayName: trimmedName,
        sortOrder: parsedSortOrder,
        isActive,
      });

      resetForm();
      router.refresh();
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Could not save category.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleActive(category: AdminCategoryRow) {
    setErrorMessage(null);
    setBusyId(category.id);

    try {
      await upsertCategoryAction({
        id: category.id,
        displayName: category.displayName,
        sortOrder: category.sortOrder,
        isActive: !category.isActive,
      });

      router.refresh();
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Could not update category status.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(category: AdminCategoryRow) {
    const confirmed = window.confirm(
      `Delete category "${category.displayName}"?`,
    );
    if (!confirmed) {
      return;
    }

    setErrorMessage(null);
    setBusyId(category.id);

    try {
      await deleteCategoryAction(category.id);

      if (editingId === category.id) {
        resetForm();
      }

      router.refresh();
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Could not delete category.");
      }
    } finally {
      setBusyId(null);
    }
  }

  let formHeading = "Add Category";
  let submitLabel = "Create Category";
  if (editingId !== null) {
    formHeading = "Edit Category";
    submitLabel = "Save Changes";
  }
  if (isSaving) {
    submitLabel = "Saving...";
  }

  return (
    <div className="space-y-6">
      {errorMessage && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMessage}
        </p>
      )}

      {/* Create / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="max-w-xl space-y-4 rounded-lg border border-neutral-200 bg-white p-5"
      >
        <h2 className="text-base font-semibold text-neutral-900">
          {formHeading}
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1 sm:col-span-2">
            <label
              htmlFor="displayName"
              className="block text-sm font-medium text-neutral-800"
            >
              Display Name
            </label>
            <input
              id="displayName"
              type="text"
              required
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
              }}
              placeholder="e.g. Bridal Necklaces"
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="sortOrder"
              className="block text-sm font-medium text-neutral-800"
            >
              Sort Order
            </label>
            <input
              id="sortOrder"
              type="number"
              min="0"
              step="1"
              required
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value);
              }}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-neutral-800">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => {
              setIsActive(e.target.checked);
            }}
            className="h-4 w-4 rounded border-neutral-300"
          />
          Active (visible in storefront)
        </label>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
          >
            {submitLabel}
          </button>

          {editingId !== null && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Categories Table */}
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        {categories.length === 0 ? (
          <p className="p-6 text-center text-sm text-neutral-600">
            No categories yet. Add your first category above.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-600">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {categories.map((category) => {
                const isBusy = busyId === category.id;

                let statusButtonClass =
                  "rounded-full border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100 disabled:opacity-50";
                let statusText = "Hidden";
                if (category.isActive) {
                  statusButtonClass =
                    "rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50";
                  statusText = "Active";
                }

                return (
                  <tr key={category.id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3 font-medium text-neutral-700">
                      {category.sortOrder}
                    </td>

                    <td className="px-4 py-3 font-medium text-neutral-900">
                      {category.displayName}
                    </td>

                    <td className="px-4 py-3 text-xs text-neutral-500">
                      {category.slug}
                    </td>

                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          handleToggleActive(category);
                        }}
                        className={statusButtonClass}
                      >
                        {statusText}
                      </button>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            handleStartEdit(category);
                          }}
                          className="font-medium text-blue-600 hover:underline disabled:opacity-50"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            handleDelete(category);
                          }}
                          className="font-medium text-red-600 hover:underline disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
