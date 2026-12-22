"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import MediaUploader, {
  type UploadedMedia,
} from "@/components/custome/admin/media-uploader";
import { deleteHeroReelAction, upsertHeroReelAction } from "@/actions/catalog";

export interface AdminHeroReelData {
  id: number;
  caption: string | null;
  publicVideoObjectKey: string | null;
  publicVideoFileId: string | null;
  activeFlag: boolean;
  sortOrder: number | null;
}

interface HeroReelManagerProps {
  initialReel: AdminHeroReelData | null;
  urlEndpoint: string;
}

export default function HeroReelManager({
  initialReel,
  urlEndpoint,
}: HeroReelManagerProps) {
  const router = useRouter();

  let defaultCaption = "";
  if (initialReel && initialReel.caption !== null) {
    defaultCaption = initialReel.caption;
  }

  let defaultVideoKey = "";
  if (initialReel && initialReel.publicVideoObjectKey !== null) {
    defaultVideoKey = initialReel.publicVideoObjectKey;
  }

  let defaultVideoFileId = "";
  if (initialReel && initialReel.publicVideoFileId !== null) {
    defaultVideoFileId = initialReel.publicVideoFileId;
  }

  let defaultActiveFlag = true;
  if (initialReel) {
    defaultActiveFlag = initialReel.activeFlag;
  }

  let defaultSortOrder = 1;
  if (initialReel && initialReel.sortOrder !== null) {
    defaultSortOrder = initialReel.sortOrder;
  }

  //* this part need
  let initialPreviewUrl: string | null = null;
  if (defaultVideoKey.length > 0) {
    const cleanEndpoint = urlEndpoint.replace(/\/$/, "");
    const cleanPath = defaultVideoKey.replace(/^\//, "");
    initialPreviewUrl = `${cleanEndpoint}/${cleanPath}`;
  }

  // states
  const [caption, setCaption] = useState(defaultCaption);
  const [videoObjectKey, setVideoObjectKey] = useState(defaultVideoKey);
  const [videoFileId, setVideoFileId] = useState(defaultVideoFileId);
  const [activeFlag, setActiveFlag] = useState(defaultActiveFlag);

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  //* whats with this func
  function handleVideoUploaded(media: UploadedMedia) {
    setErrorMessage(null);
    setVideoObjectKey(media.filePath);
    setVideoFileId(media.fileId);
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (isUploading) {
      setErrorMessage("Please wait for the video upload to finish.");
      return;
    }

    if (!videoObjectKey || !videoFileId) {
      setErrorMessage("Please upload an MP4 video first.");
      return;
    }

    let idToSend: number | undefined = undefined;
    if (initialReel) {
      idToSend = initialReel.id;
    }

    setIsSaving(true);

    try {
      await upsertHeroReelAction({
        id: idToSend,
        caption: caption.trim(),
        mediaType: "VIDEO",
        publicVideoObjectKey: videoObjectKey,
        publicVideoFileId: videoFileId,
        sortOrder: defaultSortOrder,
        activeFlag,
      });

      router.refresh();
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Could not save hero video.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!initialReel) {
      return;
    }

    const confirmed = window.confirm(
      "Delete the hero video? This will also remove it from ImageKit.",
    );
    if (!confirmed) {
      return;
    }

    setErrorMessage(null);
    setIsDeleting(true);

    try {
      await deleteHeroReelAction(initialReel.id);

      setCaption("");
      setVideoObjectKey("");
      setVideoFileId("");
      setActiveFlag(true);
      router.refresh();
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Could not delete hero video.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  let submitButtonText = "Save Hero Video";
  if (initialReel) {
    submitButtonText = "Replace / Update Video";
  }
  if (isUploading) {
    submitButtonText = "Uploading video...";
  }
  if (isSaving) {
    submitButtonText = "Saving...";
  }

  let deleteButtonText = "Delete Video";
  if (isDeleting) {
    deleteButtonText = "Deleting...";
  }

  const isBusy = isUploading || isSaving || isDeleting;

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

      {/* Optional Title / Caption */}
      <div className="space-y-1.5">
        <label
          htmlFor="heroTitle"
          className="block text-sm font-medium text-neutral-800"
        >
          Caption (optional)
        </label>
        <input
          id="heroCaption"
          type="text"
          value={caption}
          onChange={(e) => {
            setCaption(e.target.value);
          }}
          placeholder="e.g. Festive Bridal Collection 2026"
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
        />
      </div>

      {/* Video Uploader (MP4 only, <= 20 MB) */}
      <MediaUploader
        folder="hero"
        accept="video"
        label="Hero MP4 Video (max 20 MB, aim for 3–8 MB)"
        initialUrl={initialPreviewUrl}
        initialMediaType="VIDEO"
        onUploadSuccess={handleVideoUploaded}
        onUploadingChange={setIsUploading}
      />

      {/* Active Flag */}
      <label className="flex items-center gap-2 text-sm text-neutral-800">
        <input
          type="checkbox"
          checked={activeFlag}
          onChange={(e) => {
            setActiveFlag(e.target.checked);
          }}
          className="h-4 w-4 rounded border-neutral-300"
        />
        Active (show on homepage)
      </label>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4">
        <div>
          {initialReel && (
            <button
              type="button"
              disabled={isBusy}
              onClick={handleDelete}
              className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              {deleteButtonText}
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={isBusy}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
        >
          {submitButtonText}
        </button>
      </div>
    </form>
  );
}
