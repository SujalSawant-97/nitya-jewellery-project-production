"use server";

import { getUploadAuthParams } from "@imagekit/next/server";
import { requireShopAdmin } from "@/lib/auth/guards"; // match your actual guard path
import {
  PublicUploadAuthSchema,
  type PublicUploadAuthInputType,
} from "@/lib/validations/catalog";

export async function getPublicMediaUploadAuthAction(
  input: PublicUploadAuthInputType,
) {
  await requireShopAdmin();

  const parsed = PublicUploadAuthSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message ?? "Invalid upload request",
    );
  }

  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY?.trim();
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY?.trim();

  if (!privateKey || !publicKey) {
    throw new Error("Missing ImageKit environment variables");
  }

  const { token, expire, signature } = getUploadAuthParams({
    privateKey,
    publicKey,
  });

  return {
    token,
    expire,
    signature,
    publicKey,
    folder: parsed.data.folder,
  };
}
