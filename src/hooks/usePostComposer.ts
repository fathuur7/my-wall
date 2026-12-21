"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_MESSAGE_LENGTH } from "@/constants/wall";
import { useAuthorName } from "@/hooks/useAuthorName";
import { usePhotoSelection } from "@/hooks/usePhotoSelection";
import { createWallPost } from "@/lib/supabase/postsApi";
import { uploadWallPhoto } from "@/lib/supabase/storageApi";
import {
  validateAuthorName,
  validateMessageBody,
  validateWallPhotoFile,
} from "@/lib/wall/validation";
import type { WallMood, WallPost } from "@/types/wall";

export interface UsePostComposerOptions {
  onPostCreated: (post: WallPost) => void;
}

export interface UsePostComposerResult {
  authorName: string;
  setAuthorName: (value: string) => void;
  body: string;
  setBody: (value: string) => void;
  mood: WallMood | null;
  setMood: (mood: WallMood | null) => void;
  remainingChars: number;
  photoFile: File | null;
  photoPreviewUrl: string | null;
  photoError: string | null;
  submitError: string | null;
  isSubmitting: boolean;
  selectPhoto: (file: File | null) => void;
  clearPhoto: () => void;
  submit: () => Promise<boolean>;
}

function getSubmitErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message.trim().length > 0) return err.message;
  return "Could not share your post right now. Try again in a moment.";
}

export function usePostComposer(
  options: UsePostComposerOptions
): UsePostComposerResult {
  const { onPostCreated } = options;
  const { authorName, setAuthorName: setStoredAuthorName } = useAuthorName();
  const photo = usePhotoSelection();
  const { selectPhoto: selectValidatedPhoto, clearPhoto, setPhotoError, photoFile } = photo;

  const [body, setBodyState] = useState("");
  const [mood, setMoodState] = useState<WallMood | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const setAuthorName = useCallback((value: string) => {
    setStoredAuthorName(value);
    setSubmitError(null);
  }, [setStoredAuthorName]);

  const setBody = useCallback((value: string) => {
    setBodyState(value);
    setSubmitError(null);
  }, []);

  const setMood = useCallback((nextMood: WallMood | null) => {
    setMoodState(nextMood);
    setSubmitError(null);
  }, []);

  const selectPhoto = useCallback((file: File | null) => {
    setSubmitError(null);
    selectValidatedPhoto(file);
  }, [selectValidatedPhoto]);

  const submit = useCallback(async (): Promise<boolean> => {
    if (isSubmittingRef.current) return false;

    const authorCheck = validateAuthorName(authorName);
    if (!authorCheck.ok) {
      setSubmitError(authorCheck.error);
      return false;
    }

    const bodyCheck = validateMessageBody(body);
    if (!bodyCheck.ok) {
      setSubmitError(bodyCheck.error);
      return false;
    }

    if (photoFile !== null) {
      const photoCheck = validateWallPhotoFile(photoFile);
      if (!photoCheck.ok) {
        setPhotoError(photoCheck.error);
        return false;
      }
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    setPhotoError(null);

    try {
      const imageUrl = photoFile ? await uploadWallPhoto(photoFile) : null;
      const createdPost = await createWallPost({
        author_name: authorCheck.value,
        body: bodyCheck.value,
        image_url: imageUrl,
        mood,
      });

      if (authorName !== authorCheck.value) setStoredAuthorName(authorCheck.value);
      onPostCreated(createdPost);

      if (isMountedRef.current) {
        setBodyState("");
        setMoodState(null);
        clearPhoto();
      }
      return true;
    } catch (err: unknown) {
      if (isMountedRef.current) setSubmitError(getSubmitErrorMessage(err));
      return false;
    } finally {
      isSubmittingRef.current = false;
      if (isMountedRef.current) setIsSubmitting(false);
    }
  }, [authorName, body, clearPhoto, mood, onPostCreated, photoFile, setPhotoError, setStoredAuthorName]);

  return {
    authorName, setAuthorName, body, setBody, mood, setMood,
    remainingChars: MAX_MESSAGE_LENGTH - body.length,
    photoFile: photo.photoFile, photoPreviewUrl: photo.photoPreviewUrl,
    photoError: photo.photoError, submitError, isSubmitting,
    selectPhoto, clearPhoto, submit,
  };
}
