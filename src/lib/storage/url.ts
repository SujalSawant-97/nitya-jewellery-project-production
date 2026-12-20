//*

import { buildSrc } from "@imagekit/next";

// get env without crashing

export function getImageKitEndpoint() {
  const imagekitEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.trim();
  if (!imagekitEndpoint) {
    throw new Error("Missing IMAGEKIT_URL_ENDPOINT environment variable");
  }

  return imagekitEndpoint;
}

// public media url generator from filepath( most of operation can direct done through file path)

export function getPublicMediaUrl(filePath: string | null | undefined): string {
  if (filePath === null || filePath === undefined) {
    return "";
  }

  const defaultUrlEndpoint = getImageKitEndpoint();

  const publicMediaUrl = buildSrc({
    urlEndpoint: defaultUrlEndpoint,
    src: filePath,
  });

  return publicMediaUrl;
}
