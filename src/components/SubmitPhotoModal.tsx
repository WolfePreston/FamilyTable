import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { Turnstile } from "@marsidev/react-turnstile";
import type { TurnstileInstance } from "@marsidev/react-turnstile";

import { submitToFamilyTable } from "../services/submissionService";
import { compressImageToBase64 } from "../utils/imageCompression";

import type { SubmissionModalProps } from "../types";

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim();

export default function SubmitPhotoModal({
  recipe,
  visitor,
  onClose,
}: SubmissionModalProps) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [caption, setCaption] = useState("");
  const [consent, setConsent] = useState(false);

  const [captchaToken, setCaptchaToken] = useState("");
  const verificationPending = Boolean(siteKey) && !captchaToken;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");

  const dialogRef = useRef<HTMLDialogElement>(null);
  const turnstileRef = useRef<TurnstileInstance>(null);
  const submittingRef = useRef(false);

  // Open the modal when the component mounts.
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  // Generate a preview whenever a photo is selected.
  useEffect(() => {
    if (!photo) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(photo);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [photo]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (submittingRef.current) return;

    if (!photo) {
      setError("Please select a photo.");
      return;
    }

    if (!consent) {
      setError("Please agree to the photo submission terms.");
      return;
    }

    if (verificationPending) {
      setError("Please complete the security verification.");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const imageBase64 = await compressImageToBase64(photo);

      const result = await submitToFamilyTable({
        submissionType: "photo",
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        cookbook: recipe.source.replace(/\.pdf$/i, ""),
        submittedBy: visitor.username,
        caption: caption.trim(),
        consent,
        imageBase64,
        captchaToken,
      });

      setConfirmation(result.message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to confirm your submission.",
      );
    } finally {
      setIsSubmitting(false);
      submittingRef.current = false;
      setCaptchaToken("");
      turnstileRef.current?.reset();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="submission-modal"
      aria-labelledby="photo-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!isSubmitting) onClose();
      }}
    >
      <div className="modal-content">
        <div className="modal-header">
          <h2 id="photo-modal-title">Share your creation</h2>

          <button
            type="button"
            aria-label="Close modal"
            disabled={isSubmitting}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <p>{recipe.title}</p>

        <div className="visitor-identity">
          <strong>{visitor.username}</strong>
          <span>{visitor.email}</span>
        </div>

        {confirmation ? (
          <div className="submission-success" role="status">
            <h3>Thank you!</h3>

            <p>{confirmation}</p>

            <button type="button" onClick={onClose}>
              Continue
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="photo-upload">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Your selected recipe photo"
                  className="photo-preview"
                />
              )}

              <label>
                {photo ? "Change photo" : "Choose a photo"}

                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  disabled={isSubmitting}
                  onChange={(event) => {
                    setPhoto(event.target.files?.[0] ?? null);
                    setError("");
                  }}
                />
              </label>
            </div>

            <label>
              Caption (optional)
              <textarea
                value={caption}
                maxLength={1000}
                disabled={isSubmitting}
                placeholder="Tell us about your creation..."
                onChange={(event) => setCaption(event.target.value)}
              />
            </label>

            <label className="consent-checkbox">
              <input
                type="checkbox"
                checked={consent}
                disabled={isSubmitting}
                onChange={(event) => setConsent(event.target.checked)}
              />
              I agree to have my photo displayed on Family Table.
            </label>

            {siteKey && (
              <Turnstile
                ref={turnstileRef}
                siteKey={siteKey}
                onSuccess={(token) => {
                  setCaptchaToken(token);
                }}
                onExpire={() => setCaptchaToken("")}
                onError={() => {
                  setCaptchaToken("");
                  setError("Security verification failed. Please try again.");
                }}
                options={{ size: "compact", theme: "light" }}
              />
            )}

            {error && (
              <p className="submission-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !photo || !consent || verificationPending}
            >
              {isSubmitting ? "Submitting..." : "Submit photo"}
            </button>

            <p className="submission-disclaimer">
              Your photo will be reviewed before being published.
            </p>
          </form>
        )}
      </div>
    </dialog>
  );
}
