"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { validateWallPhotoFile } from "@/lib/wall/validation";

export interface UsePhotoSelectionResult {
  photoFile: File | null;
  photoPreviewUrl: string | null;
  photoError: string | null;
  setPhotoError: (error: string | null) => void;
  selectPhoto: (file: File | null) => void;
  clearPhoto: () => void;
}

export function usePhotoSelection(): UsePhotoSelectionResult {
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const revokePreviewUrl = useCallback(() => {
    if (previewUrlRef.current !== null) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokePreviewUrl();
    };
  }, [revokePreviewUrl]);

  const clearPhoto = useCallback(() => {
    revokePreviewUrl();
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    setPhotoError(null);
  }, [revokePreviewUrl]);

  const selectPhoto = useCallback(
    (file: File | null) => {
      if (file === null) {
        clearPhoto();
        return;
      }

      const validation = validateWallPhotoFile(file);
      revokePreviewUrl();
      if (!validation.ok) {
        setPhotoFile(null);
        setPhotoPreviewUrl(null);
        setPhotoError(validation.error);
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      previewUrlRef.current = objectUrl;
      setPhotoFile(file);
      setPhotoPreviewUrl(objectUrl);
      setPhotoError(null);
    },
    [clearPhoto, revokePreviewUrl]
  );

  return {
    photoFile,
    photoPreviewUrl,
    photoError,
    setPhotoError,
    selectPhoto,
    clearPhoto,
  };
}
