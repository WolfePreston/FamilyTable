import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { submitToFamilyTable } from "../services/submissionService";

import type { SubmissionModalProps, VisitorProfile } from "../types";

interface CorrectionProps extends Omit<SubmissionModalProps, "visitor"> {
  visitor: VisitorProfile | null;
  onVisitorChange: (profile: VisitorProfile | null) => void;
}

export default function SuggestCorrectionModal({
  recipe,
  visitor,
  onVisitorChange,
  onClose,
}: CorrectionProps) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [suggestedCorrection, setSuggestedCorrection] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");

  const dialogRef = useRef<HTMLDialogElement>(null);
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

    const profile = visitor ?? { username: username.trim(), email: email.trim() };
    if (!profile.username || !profile.email) {
      setError("Enter a temporary username and email address.");
      return;
    }

    if (!suggestedCorrection.trim()) {
      setError("Please describe your suggested correction.");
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
        submittedBy: profile.username,
        suggestedCorrection: suggestedCorrection.trim(),
      });

      setConfirmation(result.message);
      if (!visitor) onVisitorChange(profile);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to confirm your submission.",
      );
    } finally {
      setIsSubmitting(false);
      submittingRef.current = false;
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

        {visitor && (
          <div className="visitor-identity correction-visitor">
            <div>
              <strong>{visitor.username}</strong>
              <span>{visitor.email}</span>
            </div>
            {!confirmation && (
              <button
                type="button"
                aria-label="Clear visitor details"
                title="Clear visitor details"
                disabled={isSubmitting}
                onClick={() => {
                  setError("");
                  onVisitorChange(null);
                }}
              >
                ×
              </button>
            )}
          </div>
        )}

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
            {!visitor && (
              <div className="visitor-identity">
                <label>
                  Temporary username
                  <input
                    autoFocus
                    required
                    type="text"
                    value={username}
                    disabled={isSubmitting}
                    onChange={(event) => setUsername(event.target.value)}
                  />
                </label>
                <label>
                  Email
                  <input
                    required
                    type="email"
                    value={email}
                    disabled={isSubmitting}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
              </div>
            )}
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

            {error && (
              <p className="submission-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !suggestedCorrection.trim()}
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
