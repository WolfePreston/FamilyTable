interface BaseSubmission {
  recipeId: string;
  recipeTitle: string;
  cookbook: string;
  submittedBy: string;
  captchaToken: string;
}

export interface CorrectionSubmission extends BaseSubmission {
  submissionType: "correction";
  suggestedCorrection: string;
}

export interface PhotoSubmission extends BaseSubmission {
  submissionType: "photo";
  caption: string;
  consent: boolean;
  imageBase64: string;
}

export type Submission = CorrectionSubmission | PhotoSubmission;

export interface SubmissionResponse {
  success: boolean;
  message: string;
}

export async function submitToFamilyTable(
  submission: Submission,
): Promise<SubmissionResponse> {
  const apiUrl = import.meta.env.VITE_SUBMISSION_API_URL?.trim() ||
    "https://script.google.com/macros/s/AKfycbw8irTQRJaM5kX3yXwrfoWexLbaxn7RW9dFUL8_WTK-kqCkhxt7b-Npg77bb6AK0dd2vA/exec";

  const body = new URLSearchParams({
    payload: JSON.stringify(submission),
  });

  let response: Response;

  try {
    response = await fetch(apiUrl, {
      method: "POST",
      body,
    });
  } catch {
    throw new Error(
      "Unable to confirm your submission. It may have been received.",
    );
  }

  if (!response.ok) {
    throw new Error(`Unable to confirm submission (HTTP ${response.status}).`);
  }

  let result: SubmissionResponse;

  try {
    result = await response.json();
  } catch {
    throw new Error(
      "The server returned an unexpected response. Your submission may have been received.",
    );
  }

  if (!result || typeof result.success !== "boolean") {
    throw new Error("Unable to confirm the server response.");
  }

  if (!result.success) {
    throw new Error(
      typeof result.message === "string"
        ? result.message
        : "Submission failed. Please try again.",
    );
  }

  return {
    success: true,
    message: typeof result.message === "string" && result.message.trim()
      ? result.message
      : "Submission received successfully.",
  };
}
