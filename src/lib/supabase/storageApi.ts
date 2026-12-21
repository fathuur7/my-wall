import { ALLOWED_PHOTO_TYPES, WALL_PHOTOS_BUCKET } from "@/constants/wall";
import { ensureAnonymousSession } from "@/lib/supabase/authSession";
import { getSupabaseClient, getSupabaseUrl } from "@/lib/supabase/client";
import {
  isValidWallPhotoUrl,
  validateWallPhotoFile,
} from "@/lib/wall/validation";

const ALLOWED_TYPE_SET: ReadonlySet<string> = new Set(ALLOWED_PHOTO_TYPES);

const EXTENSION_TO_MIME: Readonly<Record<string, string>> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

function createUniqueSuffix(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    ""
  );
}

function resolveUploadContentType(fileType: string, extension: string): string {
  const normalized = fileType.trim().toLowerCase();
  if (ALLOWED_TYPE_SET.has(normalized)) {
    return normalized;
  }

  return EXTENSION_TO_MIME[extension] ?? "image/jpeg";
}

export async function uploadWallPhoto(file: File): Promise<string> {
  const validation = validateWallPhotoFile(file);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const supabase = getSupabaseClient();
  const supabaseUrl = getSupabaseUrl();

  if (supabase === null || supabaseUrl === null) {
    throw new Error("Photo storage is not configured yet.");
  }

  await ensureAnonymousSession();

  const objectPath = `${Date.now()}-${createUniqueSuffix()}.${validation.extension}`;
  const contentType = resolveUploadContentType(file.type, validation.extension);

  const { data, error } = await supabase.storage
    .from(WALL_PHOTOS_BUCKET)
    .upload(objectPath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType,
    });

  if (error) {
    throw new Error(error.message || "Could not upload the selected photo.");
  }

  const storedPath = data?.path ?? objectPath;
  const { data: publicUrlData } = supabase.storage
    .from(WALL_PHOTOS_BUCKET)
    .getPublicUrl(storedPath);

  const publicUrl = publicUrlData.publicUrl;

  if (!isValidWallPhotoUrl(publicUrl, supabaseUrl)) {
    throw new Error("Uploaded photo link did not pass validation.");
  }

  return publicUrl;
}
