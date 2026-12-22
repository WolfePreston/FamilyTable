export const apiUrl =
  "https://script.google.com/macros/s/AKfycbwq-paXbMPGIhHx5F_6gGX9rlahPkDkxLQfQTzHppAln3efGklrkSy3P1bA5eOyEOVYVA/exec";

export async function getLikes(signal: AbortSignal): Promise<Record<string, number>> {
  const response = await fetch(apiUrl + "?action=getLikes", { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Could not load likes.");
  const data = await response.json();
  if (data?.success !== true || !data.likes || typeof data.likes !== "object" ||
      Array.isArray(data.likes) || !Object.values(data.likes).every(isCount)) {
    throw new Error("Invalid likes response.");
  }
  return data.likes;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export async function addLike(recipeId: string): Promise<number> {
  const response = await fetch(apiUrl, {
    method: "POST",
    body: new URLSearchParams({ payload: JSON.stringify({ action: "addLike", recipeId }) }),
  });
  if (!response.ok) throw new Error("Could not save like.");
  const data = await response.json();
  if (data?.success !== true || data.recipeId !== recipeId || !isCount(data.likes)) {
    throw new Error("Invalid like response.");
  }
  return data.likes;
}
