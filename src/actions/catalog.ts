import ImageKit from "@imagekit/nodejs";

let client: ImageKit | null = null;

export function getImageKitClient(): ImageKit {
  if (client) {
    return client;
  }

  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY?.trim();
  if (!privateKey) {
    throw new Error("Missing IMAGEKIT_PRIVATE_KEY environment variable");
  }

  client = new ImageKit({ privateKey });
  return client;
}

export async function deleteImageKitFilesByIds(
  filesIdsArray: Array<string | null | undefined>,
): Promise<void> {
  // array cleanining
  const clearnedIdsArray = filesIdsArray
    .map((id) => id?.trim())
    .filter((id): id is string => Boolean(id));

  const IdsSet = new Set(clearnedIdsArray);

  const IdsUniqueArray = Array.from(IdsSet);

  // check
  if (IdsUniqueArray.length === 0) {
    return;
  }

  const client = getImageKitClient();

  // delete
  for (const fileId of IdsUniqueArray) {
    try {
      await client.files.delete(fileId);
    } catch (error) {
      console.warn(`Field to delete image kit file ${fileId}`, error);
    }
  }
}
