"use client";

import { useId, useState, type ChangeEvent, type DragEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { ALLOWED_PHOTO_TYPES } from "@/constants/wall";
import { formatFileSize } from "@/lib/wall/formatTime";

interface PhotoDropzoneProps {
  photoFile: File | null;
  photoPreviewUrl: string | null;
  photoError: string | null;
  disabled: boolean;
  onSelectPhoto: (file: File | null) => void;
  onClearPhoto: () => void;
}

const ACCEPT_TYPES = ALLOWED_PHOTO_TYPES.join(",");

export function PhotoDropzone({
  photoFile,
  photoPreviewUrl,
  photoError,
  disabled,
  onSelectPhoto,
  onClearPhoto,
}: PhotoDropzoneProps) {
  const inputId = useId();
  const helperId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    onSelectPhoto(file);
    event.target.value = "";
  };

  const handleDragEnter = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!disabled && !isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) {
      return;
    }
    const file = event.dataTransfer.files?.[0] ?? null;
    if (file) {
      onSelectPhoto(file);
    }
  };

  const hasPreview = Boolean(photoFile && photoPreviewUrl);

  return (
    <div className="wall-field">
      {hasPreview && photoFile && photoPreviewUrl ? (
        <div className="wall-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoPreviewUrl}
            alt={`Selected photo preview: ${photoFile.name}`}
            className="wall-preview-thumb"
          />
          <div className="wall-preview-info">
            <span>{photoFile.name}</span>{" "}
            <span className="num">({formatFileSize(photoFile.size)})</span>
          </div>
          <button
            type="button"
            className="wall-btn wall-btn--sm"
            onClick={onClearPhoto}
            disabled={disabled}
          >
            <X size={14} aria-hidden="true" />
            <span>Remove photo</span>
          </button>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          className="wall-dropzone cursor-pointer"
          data-dragging={isDragging || isFocused ? "true" : undefined}
          data-disabled={disabled ? "true" : undefined}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <input
            id={inputId}
            name="photo"
            type="file"
            accept={ACCEPT_TYPES}
            disabled={disabled}
            className="sr-only"
            aria-describedby={helperId}
            aria-invalid={photoError ? "true" : undefined}
            onChange={handleFileChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
          />
          <span className="inline-flex items-center gap-2">
            <ImagePlus size={16} aria-hidden="true" />
            <span>
              {isDragging
                ? "Drop photo to attach"
                : "Add a photo (drop here or click to choose)"}
            </span>
          </span>
          <span className="num">JPG, PNG, WebP, GIF (max 5 MB)</span>
        </label>
      )}

      <p
        id={helperId}
        className={photoError ? "wall-helper wall-helper--error" : "wall-helper"}
        role={photoError ? "alert" : undefined}
      >
        {photoError ??
          (hasPreview
            ? "Photo ready to upload with your note."
            : "Optional photo attachment, up to 5 MB.")}
      </p>
    </div>
  );
}
