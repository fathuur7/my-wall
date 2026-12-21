import {
  ALLOWED_PHOTO_EXTENSIONS,
  ALLOWED_PHOTO_TYPES,
  DEFAULT_AUTHOR_NAME,
  MAX_AUTHOR_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_PHOTO_BYTES,
  MIME_TO_PHOTO_EXTENSION,
  WALL_PHOTOS_BUCKET,
} from "@/constants/wall";
import type { UploadValidationResult } from "@/types/wall";

type TextValidationResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

const ALLOWED_TYPE_SET: ReadonlySet<string> = new Set(ALLOWED_PHOTO_TYPES);
const ALLOWED_EXTENSION_SET: ReadonlySet<string> = new Set(
  ALLOWED_PHOTO_EXTENSIONS
);
const SAFE_STORAGE_PATH_PATTERN = /^[A-Za-z0-9._/-]+$/;
const INVALID_PHOTO_TYPE_ERROR = "Choose a JPG, PNG, WebP, or GIF image.";

export function sanitizeAuthorName(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : DEFAULT_AUTHOR_NAME;
}

export function validateAuthorName(raw: string): TextValidationResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: "Enter a name or leave the default." };
  }
  if (trimmed.length > MAX_AUTHOR_LENGTH) {
    return {
      ok: false,
      error: `Name must be ${MAX_AUTHOR_LENGTH} characters or fewer.`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateMessageBody(raw: string): TextValidationResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: "Write a short message before sharing." };
  }
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
    };
  }
  return { ok: true, value: trimmed };
}

function extractFileExtension(fileName: string): string {
  const trimmedName = fileName.trim();
  const dotIndex = trimmedName.lastIndexOf(".");
  if (dotIndex <= 0 || dotIndex === trimmedName.length - 1) {
    return "";
  }
  return trimmedName.slice(dotIndex + 1).toLowerCase();
}

function resolveValidatedExtension(name: string, type: string): string | null {
  const normalizedType = type.trim().toLowerCase();
  if (normalizedType.length > 0) {
    if (!ALLOWED_TYPE_SET.has(normalizedType)) {
      return null;
    }
    return MIME_TO_PHOTO_EXTENSION[normalizedType] ?? null;
  }

  const fallbackExtension = extractFileExtension(name);
  if (!ALLOWED_EXTENSION_SET.has(fallbackExtension)) {
    return null;
  }
  return fallbackExtension === "jpeg" ? "jpg" : fallbackExtension;
}

export function validateWallPhotoFile(file: {
  name: string;
  type: string;
  size: number;
}): UploadValidationResult {
  const extension = resolveValidatedExtension(file.name, file.type);
  if (extension === null) {
    return { ok: false, error: INVALID_PHOTO_TYPE_ERROR };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, error: "Selected image file is empty." };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return { ok: false, error: "Image must be 5 MB or smaller." };
  }
  return { ok: true, extension };
}

export function isValidWallPhotoUrl(
  url: string | null | undefined,
  supabaseUrl?: string
): boolean {
  if (url == null) {
    return true;
  }
  const trimmed = url.trim();
  if (trimmed.length === 0) {
    return true;
  }
  if (url !== trimmed) {
    return false;
  }

  const baseUrl = (supabaseUrl ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  if (baseUrl.length === 0) {
    return false;
  }

  let origin: string;
  try {
    const parsedBase = new URL(baseUrl);
    if (parsedBase.protocol !== "https:" && parsedBase.protocol !== "http:") {
      return false;
    }
    origin = parsedBase.origin;
  } catch {
    return false;
  }

  const expectedPrefix = `${origin}/storage/v1/object/public/${WALL_PHOTOS_BUCKET}/`;
  if (!url.startsWith(expectedPrefix) || url.includes("..")) {
    return false;
  }

  const objectPath = url.slice(expectedPrefix.length);
  if (objectPath.length === 0 || objectPath.startsWith("/")) {
    return false;
  }
  return SAFE_STORAGE_PATH_PATTERN.test(objectPath);
}
