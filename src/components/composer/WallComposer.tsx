"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type RefObject } from "react";
import { MAX_AUTHOR_LENGTH, MAX_MESSAGE_LENGTH } from "@/constants/wall";
import { usePostComposer } from "@/hooks/usePostComposer";
import type { WallPost } from "@/types/wall";
import { MoodPicker } from "./MoodPicker";
import { PhotoDropzone } from "./PhotoDropzone";

interface WallComposerProps {
  onPostCreated: (post: WallPost) => void;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
}

const AUTHOR_INPUT_ID = "wall-author-input";

export function WallComposer({ onPostCreated, textareaRef }: WallComposerProps) {
  const id = useId();
  const bodyId = `${id}-body`;
  const countId = `${id}-count`;
  const statusId = `${id}-status`;
  const authorInputRef = useRef<HTMLInputElement | null>(null);
  const internalTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const activeTextareaRef = textareaRef ?? internalTextareaRef;
  const [postedNotice, setPostedNotice] = useState(false);

  useEffect(() => {
    const focusAuthor = () => {
      if (window.location.hash !== `#${AUTHOR_INPUT_ID}`) return;
      authorInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      authorInputRef.current?.focus();
    };
    focusAuthor();
    window.addEventListener("hashchange", focusAuthor);
    return () => window.removeEventListener("hashchange", focusAuthor);
  }, []);

  const composer = usePostComposer({ onPostCreated });
  const trimmedAuthor = composer.authorName.trim();
  const trimmedBody = composer.body.trim();
  const isAuthorError =
    Boolean(composer.submitError) &&
    (trimmedAuthor.length === 0 || trimmedAuthor.length > MAX_AUTHOR_LENGTH);
  const isBodyError =
    Boolean(composer.submitError) &&
    !isAuthorError &&
    (trimmedBody.length === 0 || composer.body.length > MAX_MESSAGE_LENGTH);
  const progressScale = Math.min(1, composer.body.length / MAX_MESSAGE_LENGTH);

  const clearNotice = () => {
    if (postedNotice) setPostedNotice(false);
  };

  const executeSubmit = async () => {
    setPostedNotice(false);
    const ok = await composer.submit();
    if (ok) {
      setPostedNotice(true);
      return;
    }
    if (trimmedAuthor.length === 0 || trimmedAuthor.length > MAX_AUTHOR_LENGTH) {
      authorInputRef.current?.focus();
    } else if (trimmedBody.length === 0 || composer.body.length > MAX_MESSAGE_LENGTH) {
      activeTextareaRef.current?.focus();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!composer.isSubmitting) void executeSubmit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      if (!composer.isSubmitting) void executeSubmit();
    }
  };

  const statusClass = composer.submitError
    ? "wall-helper wall-helper--error"
    : postedNotice
      ? "wall-helper wall-helper--ok"
      : "wall-helper";

  return (
    <section id="composer" className="wall-composer-band" aria-labelledby="wall-composer-heading">
      <div className="wall-section-head">
        <h2 id="wall-composer-heading">Share on the wall</h2>
        <span className="wall-composer-meta">
          Press <kbd className="num">Ctrl+Enter</kbd> to share
        </span>
      </div>

      <form className="wall-composer" onSubmit={handleSubmit} noValidate>
        <div className="wall-composer-row">
          <div className="wall-field">
            <label htmlFor={AUTHOR_INPUT_ID} className="wall-label">Your name</label>
            <input
              ref={authorInputRef}
              id={AUTHOR_INPUT_ID}
              name="author_name"
              type="text"
              className="wall-input"
              value={composer.authorName}
              onChange={(e) => { composer.setAuthorName(e.target.value); clearNotice(); }}
              maxLength={MAX_AUTHOR_LENGTH}
              autoComplete="name"
              disabled={composer.isSubmitting}
              aria-describedby={statusId}
              aria-invalid={isAuthorError ? "true" : undefined}
            />
          </div>

          <div className="wall-field">
            <span className="wall-label">Mood (optional)</span>
            <MoodPicker
              value={composer.mood}
              disabled={composer.isSubmitting}
              onChange={(m) => { composer.setMood(m); clearNotice(); }}
            />
          </div>
        </div>

        <div className="wall-field">
          <label htmlFor={bodyId} className="wall-label">Message</label>
          <textarea
            ref={activeTextareaRef}
            id={bodyId}
            name="body"
            className="wall-textarea"
            placeholder="What's on your mind?"
            value={composer.body}
            onChange={(e) => { composer.setBody(e.target.value); clearNotice(); }}
            onKeyDown={handleKeyDown}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={3}
            disabled={composer.isSubmitting}
            aria-describedby={`${countId} ${statusId}`}
            aria-invalid={isBodyError ? "true" : undefined}
          />
          <div className="wall-progress" aria-hidden="true">
            <div
              className="wall-progress-fill"
              data-over={composer.remainingChars < 0 ? "true" : undefined}
              style={{ transform: `scaleX(${progressScale})` }}
            />
          </div>
          <p id={countId} className="wall-helper wall-char-count" data-over={composer.remainingChars < 0 ? "true" : undefined} aria-live="polite">
            <span className="num">{composer.remainingChars}</span> characters remaining
          </p>
        </div>

        <PhotoDropzone
          photoFile={composer.photoFile}
          photoPreviewUrl={composer.photoPreviewUrl}
          photoError={composer.photoError}
          disabled={composer.isSubmitting}
          onSelectPhoto={(file) => { composer.selectPhoto(file); clearNotice(); }}
          onClearPhoto={composer.clearPhoto}
        />

        <div className="wall-composer-actions">
          <p id={statusId} className={statusClass} role={composer.submitError ? "alert" : postedNotice ? "status" : undefined}>
            {composer.submitError ?? (postedNotice ? "Shared to the wall." : "")}
          </p>
          <button type="submit" className="wall-btn wall-btn--primary" disabled={composer.isSubmitting}>
            {composer.isSubmitting ? "Sharing…" : "Share"}
          </button>
        </div>
      </form>
    </section>
  );
}
