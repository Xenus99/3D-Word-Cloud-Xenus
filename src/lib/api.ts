import type { WordDatum } from "../types/word";

type AnalyzeResponse = {
  words: WordDatum[];
};

const API_BASE_URL = "http://127.0.0.1:8000";

export async function analyzeArticle(url: string): Promise<WordDatum[]> {
  const response = await fetch(`${API_BASE_URL}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    let message = "Failed to analyze article.";

    try {
      const errorData = (await response.json()) as { detail?: string };
      if (errorData.detail) {
        message = errorData.detail;
      }
    } catch {
      // Keep fallback message if error response is not JSON.
    }

    throw new Error(message);
  }

  const data = (await response.json()) as AnalyzeResponse;
  return data.words;
}
