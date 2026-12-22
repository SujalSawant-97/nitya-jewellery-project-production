"use client";

import { useState } from "react";
import { Image } from "@imagekit/next";

export interface GalleryImageItem {
  id: number;
  publicObjectKey: string;
}

interface ProductGalleryProps {
  title: string;
  images: GalleryImageItem[];
}

export default function ProductGallery({ title, images }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-xl border border-emerald-900/10 bg-neutral-100 text-sm text-neutral-500">
        No image available
      </div>
    );
  }

  let selectedImage = images[0];
  if (images[activeIndex]) {
    selectedImage = images[activeIndex];
  }

  return (
    <div className="space-y-3">
      {/* Main Image */}
      <div className="overflow-hidden rounded-xl border border-emerald-900/10 bg-white">
        <Image
          src={selectedImage.publicObjectKey}
          alt={title}
          width={800}
          height={800}
          className="aspect-square w-full object-cover"
        />
      </div>

      {/* Thumbnail Strip */}
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {images.map((img, index) => {
            const isSelected = index === activeIndex;

            let borderClass =
              "overflow-hidden rounded-lg border border-neutral-200 opacity-80 hover:opacity-100";
            if (isSelected) {
              borderClass =
                "overflow-hidden rounded-lg border-2 border-emerald-900 opacity-100";
            }

            return (
              <button
                key={img.id}
                type="button"
                onClick={() => {
                  setActiveIndex(index);
                }}
                className={borderClass}
              >
                <Image
                  src={img.publicObjectKey}
                  alt={`${title} view ${index + 1}`}
                  width={160}
                  height={160}
                  className="aspect-square w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
