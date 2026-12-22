"use client";

import { useRef, useState } from "react";
import imageCompression from "browser-image-compression";
import {
  ImageKitAbortError,
  ImageKitInvalidRequestError,
  ImageKitServerError,
  ImageKitUploadNetworkError,
  upload,
} from "@imagekit/next";
import { getPublicMediaUploadAuthAction } from "../../../actions/media";
import Image from "next/image";

export interface UploadedMedia {
  filePath: string;
  fileId: string;
  url: string;
  mediaType: "IMAGE" | "VIDEO";
}

interface MediaUploaderProps {
  folder: "products" | "hero" | "reviews";
  accept?: "image" | "video" | "both";
  initialUrl?: string | null; // for edit
  initialMediaType?: "IMAGE" | "VIDEO"; // for edit
  //Called when an upload finishes so parent form saves filePath & fileId
  onUploadSuccess: (media: UploadedMedia) => void;
  // Called when upload starts/stops so parent form disables Submit button
  onUploadingChange?: (isUploading: boolean) => void;
  label?: string;
}

const MAX_VIDEO_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export default function MediaUploader({
  folder,
  accept = "image",
  initialUrl = null,
  initialMediaType = "IMAGE",
  onUploadSuccess,
  onUploadingChange,
  label = "Upload Media",
}: MediaUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialUrl);
  const [previewType, setPreviewType] = useState<"IMAGE" | "VIDEO">(
    initialMediaType,
  );
  const [uploadedFilePath, setUploadedFilePath] = useState<string>("");
  const [uploadedFileId, setUploadedFileId] = useState<string>("");

  const abortControllerRef = useRef<AbortController | null>(null);

  // attribute of upload
  let acceptAttribute = "image/*";
  if (accept === "video") {
    acceptAttribute = "video/mp4";
  } else if (accept === "both") {
    acceptAttribute = "image/*,video/mp4";
  }

  // func to handle local and parent upload state at once
  function updateUploadingState(nextState: boolean) {
    setIsUploading(nextState); // local state (this component)
    if (onUploadingChange) {
      // just check - bcz this is option
      onUploadingChange(nextState);
    }
  }

  //* more infor about controllers
  function handleCancelUpload() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) {
      return;
    }

    setErrorMessage(null);
    setProgress(0);

    const isVideo = selectedFile.type === "video/mp4";
    const isImage = selectedFile.type.startsWith("image/");

    // Validate allowed file type
    if (accept === "image" && !isImage) {
      setErrorMessage("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (accept === "video" && !isVideo) {
      setErrorMessage("Please select an MP4 video file (video/mp4).");
      event.target.value = "";
      return;
    }

    if (accept === "both" && !isImage && !isVideo) {
      setErrorMessage("Please select an image or an MP4 video file.");
      event.target.value = "";
      return;
    }

    // Validate video size client-side (skip compression for video)
    if (isVideo && selectedFile.size > MAX_VIDEO_SIZE_BYTES) {
      setErrorMessage("Video must be 20 MB or smaller.");
      event.target.value = "";
      return;
    }

    updateUploadingState(true);

    //* these too - more info on this
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      // Compress images in-browser before uploading
      let fileToUpload: File = selectedFile;
      let targetFileName = selectedFile.name;

      if (isImage) {
        const compressedBlob = await imageCompression(selectedFile, {
          maxWidthOrHeight: 1600,
          maxSizeMB: 1.5,
          initialQuality: 0.85,
          fileType: "image/webp",
          useWebWorker: true,
        });

        const baseName = selectedFile.name.replace(/\.[^/.]+$/, "");
        targetFileName = `${baseName}.webp`;
        fileToUpload = new File([compressedBlob], targetFileName, {
          type: "image/webp",
        });
      }

      // Determine the allowed contentType (TypeScript needs the narrow union type)
      let contentType: "video/mp4" | "image/webp" | "image/jpeg" | "image/png" =
        "image/webp";
      if (isVideo) {
        contentType = "video/mp4";
      }

      // Request short-lived upload auth signature from our server action
      const auth = await getPublicMediaUploadAuthAction({
        folder,
        fileName: targetFileName,
        contentType,
        byteSize: fileToUpload.size,
      });

      // Upload directly from browser -> ImageKit
      const uploadResponse = await upload({
        expire: auth.expire,
        token: auth.token,
        signature: auth.signature,
        publicKey: auth.publicKey,
        folder: auth.folder,
        file: fileToUpload,
        fileName: targetFileName,
        useUniqueFileName: true,
        abortSignal: controller.signal,
        onProgress: (progressEvent) => {
          // for calculating upload and converting into percentages
          if (progressEvent.total > 0) {
            const percent = Math.round(
              (progressEvent.loaded / progressEvent.total) * 100,
            );
            setProgress(percent);
          }
        },
      });

      if (
        !uploadResponse.filePath ||
        !uploadResponse.fileId ||
        !uploadResponse.url
      ) {
        throw new Error("ImageKit response was missing file details.");
      }

      let mediaType: "IMAGE" | "VIDEO" = "IMAGE";
      if (isVideo) {
        mediaType = "VIDEO";
      }

      // Save details for hidden inputs, preview, and parent form callback
      setUploadedFilePath(uploadResponse.filePath);
      setUploadedFileId(uploadResponse.fileId);
      setPreviewUrl(uploadResponse.url);
      setPreviewType(mediaType);
      setProgress(100);

      onUploadSuccess({
        filePath: uploadResponse.filePath,
        fileId: uploadResponse.fileId,
        url: uploadResponse.url,
        mediaType,
      });
    } catch (error) {
      if (error instanceof ImageKitAbortError) {
        setErrorMessage("Upload cancelled.");
      } else if (error instanceof ImageKitInvalidRequestError) {
        setErrorMessage(`Invalid upload request: ${error.message}`);
      } else if (error instanceof ImageKitUploadNetworkError) {
        setErrorMessage("Network error during upload. Please try again.");
      } else if (error instanceof ImageKitServerError) {
        setErrorMessage("ImageKit server error. Please try again later.");
      } else if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Upload failed. Please try again.");
      }
    } finally {
      abortControllerRef.current = null;
      updateUploadingState(false);
      event.target.value = "";
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-neutral-200 p-4">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-neutral-800">{label}</label>
        {isUploading && (
          <button
            type="button"
            onClick={handleCancelUpload}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            Cancel upload
          </button>
        )}
      </div>

      <input
        type="file"
        accept={acceptAttribute}
        disabled={isUploading}
        onChange={handleFileChange}
        className="block w-full text-sm text-neutral-700 file:mr-3 file:rounded-md file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-neutral-700 disabled:opacity-50"
      />

      {/* Hidden inputs in case a parent form reads them via FormData */}
      <input type="hidden" name="filePath" value={uploadedFilePath} />
      <input type="hidden" name="fileId" value={uploadedFileId} />

      {isUploading && (
        <div className="space-y-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-200">
            <div
              className="h-full bg-neutral-900 transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-neutral-600">Uploading... {progress}%</p>
        </div>
      )}

      {errorMessage && (
        <p className="text-xs font-medium text-red-600">{errorMessage}</p>
      )}

      {previewUrl && (
        <div className="overflow-hidden rounded-md border border-neutral-200 bg-neutral-50">
          {previewType === "VIDEO" ? (
            <video
              src={previewUrl}
              controls
              className="max-h-64 w-full object-contain"
            />
          ) : (
            <Image
              src={previewUrl}
              width={600}
              height={400}
              unoptimized
              alt="Uploaded preview"
              className="max-h-64 w-full object-contain"
            />
          )}
        </div>
      )}
    </div>
  );
}
