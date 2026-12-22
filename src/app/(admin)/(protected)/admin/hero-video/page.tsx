import HeroReelManager from "@/components/custome/admin/hero-reel-manager";
import { getAdminHeroReel } from "@/db/queries";
import { requireShopAdmin } from "@/lib/auth/guards";
import { getImageKitEndpoint } from "@/lib/storage/url";
import { ImageKitProvider } from "@imagekit/next";

export const instant = false;

export default async function AdminHeroVideoPage() {
  await requireShopAdmin();

  const currentReel = await getAdminHeroReel();
  const urlEndpoint = getImageKitEndpoint();

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Hero Video</h1>
        <p className="text-sm text-neutral-600">
          Upload, replace, or delete the single MP4 video shown on the homepage.
        </p>
      </div>

      <ImageKitProvider urlEndpoint={urlEndpoint}>
        <HeroReelManager initialReel={currentReel} urlEndpoint={urlEndpoint} />
      </ImageKitProvider>
    </div>
  );
}
