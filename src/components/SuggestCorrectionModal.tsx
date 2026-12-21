import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { Turnstile } from "@marsidev/react-turnstile";
import type { TurnstileInstance } from "@marsidev/react-turnstile";

import { submitToFamilyTable } from "../services/submissionService";

import type { SubmissionModalProps } from "../types";

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim();

export default function SuggestCorrectionModal({
  recipe,
  visitor,
  onClose,
}: SubmissionModalProps) {
  const [suggestedCorrection, setSuggestedCorrection] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const verificationPending = Boolean(siteKey) && !captchaToken;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");

  const dialogRef = useRef<HTMLDialogElement>(null);
  const turnstileRef = useRef<TurnstileInstance | null>(null);
  const submittingRef = useRef(false);

  // Open the modal when the component mounts.
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (submittingRef.current) return;

    if (!suggestedCorrection.trim()) {
      setError("Please describe your suggested correction.");
      return;
    }

    if (verificationPending) {
      setError("Please complete the security verification.");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await submitToFamilyTable({
        submissionType: "correction",
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        cookbook: recipe.source.replace(/\.pdf$/i, ""),
        submittedBy: visitor.username,
        suggestedCorrection: suggestedCorrection.trim(),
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
      aria-labelledby="correction-modal-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="modal-content">
        <div className="modal-header">
          <h2 id="correction-modal-title">Suggest a correction</h2>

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
        <p>{recipe.source.replace(/\.pdf$/i, "")}</p>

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
            <label>
              What should we correct?
              <textarea
                value={suggestedCorrection}
                maxLength={10000}
                rows={5}
                required
                disabled={isSubmitting}
                placeholder="Describe what needs to be corrected..."
                onChange={(event) => setSuggestedCorrection(event.target.value)}
              />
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
              disabled={
                isSubmitting || !suggestedCorrection.trim() || verificationPending
              }
            >
              {isSubmitting ? "Submitting..." : "Send suggestion"}
            </button>

            <p className="submission-disclaimer">
              Your suggestion will be reviewed before the recipe is updated.
            </p>
          </form>
        )}
      </div>
    </dialog>
  );
}
