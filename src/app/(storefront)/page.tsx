export const instant = false;

import Link from "next/link";
import { Image, Video, buildSrc } from "@imagekit/next";

import { formatINR } from "@/lib/format";
import { getHomepageData } from "@/db/queries";
import { getImageKitEndpoint } from "@/lib/storage/url";

export default async function StorefrontHomePage() {
  const { heroReel, featuredProducts, categoriesTable } =
    await getHomepageData();
  const urlEndpoint = getImageKitEndpoint();

  let heroPosterUrl: string | undefined = undefined;
  if (heroReel && heroReel.publicVideoObjectKey) {
    heroPosterUrl = buildSrc({
      urlEndpoint,
      src: `${heroReel.publicVideoObjectKey}/ik-thumbnail.jpg`,
    });
  }

  return (
    <main className="min-h-screen bg-[#faf9f6] text-neutral-900">
      {/* Hero Section (Emerald & Gold) */}
      <section className="bg-emerald-950 text-[#f5efe0]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-12 md:grid-cols-2 md:py-16">
          <div className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
              Handpicked Jewellery
            </p>
            <h1 className="text-3xl font-semibold leading-tight text-white md:text-5xl">
              Timeless Pieces to Own or Rent
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-emerald-100/90 md:text-base">
              Curated bridal, festive, and everyday designs crafted for moments
              worth remembering.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/catalog"
                className="rounded-md bg-amber-400 px-5 py-2.5 text-sm font-semibold text-emerald-950 hover:bg-amber-300"
              >
                Explore Catalog
              </Link>
              <Link
                href="/catalog?rentable=true"
                className="rounded-md border border-amber-400/60 px-5 py-2.5 text-sm font-medium text-amber-300 hover:bg-emerald-900"
              >
                Browse Rentals
              </Link>
            </div>
          </div>

          {/* Single Compressed Hero Video */}
          <div className="overflow-hidden rounded-xl border border-amber-400/30 bg-emerald-900/50 shadow-lg">
            {heroReel && heroReel.publicVideoObjectKey ? (
              <div className="relative">
                <Video
                  src={heroReel.publicVideoObjectKey}
                  controls
                  preload="none"
                  poster={heroPosterUrl}
                  className="aspect-[9/16] max-h-[520px] w-full object-cover md:aspect-video"
                />
                {heroReel.caption && (
                  <p className="bg-emerald-950/90 px-4 py-2 text-xs text-amber-200">
                    {heroReel.caption}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex aspect-video items-center justify-center px-6 text-center text-sm text-emerald-200/80">
                Featured showcase video coming soon.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Category Chips */}
      {categoriesTable.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-10">
          <div className="flex flex-wrap items-center gap-2">
            {categoriesTable.map((category) => {
              return (
                <Link
                  key={category.id}
                  href={`/catalog?category=${category.slug}`}
                  className="rounded-full border border-emerald-900/20 bg-white px-4 py-1.5 text-sm font-medium text-emerald-950 hover:border-amber-500 hover:bg-amber-50"
                >
                  {category.displayName}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured Products Grid */}
      <section className="mx-auto max-w-6xl space-y-6 px-4 py-12">
        <div className="flex items-end justify-between gap-4 border-b border-emerald-900/15 pb-3">
          <div>
            <h2 className="text-2xl font-semibold text-emerald-950">
              Featured Collection
            </h2>
            <p className="text-sm text-neutral-600">
              Most loved pieces available right now.
            </p>
          </div>
          <Link
            href="/catalog"
            className="text-sm font-semibold text-emerald-900 hover:text-amber-700 hover:underline"
          >
            View all →
          </Link>
        </div>

        {featuredProducts.length === 0 ? (
          <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-600">
            Featured products will appear here once added.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {featuredProducts.map((product) => {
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
                    <h3 className="line-clamp-1 text-sm font-medium text-neutral-900">
                      {product.title}
                    </h3>
                    <p className="text-sm font-semibold text-emerald-900">
                      {formatINR(product.salePrice)}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
