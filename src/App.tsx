import { useMemo, useState } from "react";
import SceneCanvas from "./components/SceneCanvas";
import { SAMPLE_URLS } from "./data/SampleUrls";
import { analyzeArticle } from "./lib/api";
import type { WordDatum } from "./types/word";

type AnalyzeState = "idle" | "loading" | "success" | "error";

export default function App() {
  const [url, setUrl] = useState(SAMPLE_URLS[0]);
  const [status, setStatus] = useState<AnalyzeState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [words, setWords] = useState<WordDatum[]>([]);

  const helperText = useMemo(() => {
    if (status === "loading") return "Analyzing article...";
    if (status === "error") return errorMessage;
    if (status === "success") return `Received ${words.length} words from the backend.`;
    return "Enter an article URL, or choose one of the samples below.";
  }, [status, errorMessage, words.length]);

  async function handleAnalyze(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedUrl = url.trim();

    if (!trimmedUrl) {
      setStatus("error");
      setErrorMessage("Please enter an article URL.");
      return;
    }

    setStatus("loading");
    setErrorMessage("");

    try {
      const result = await analyzeArticle(trimmedUrl);
      setWords(result);
      setStatus("success");
    } catch (error) {
      setStatus("error");
      setWords([]);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while analyzing the article."
      );
    }
  }

  return (
    <main className="app">
      <header className="app__header">
        <p className="app__eyebrow">News Topic Visualizer</p>
        <h1 className="app__title">3D Word Cloud</h1>
        <p className="app__subtitle">
          Paste a news article URL, send it to the backend, and visualize the
          extracted topics in 3D.
        </p>
      </header>

      <section className="workspace">
        <aside className="panel">
          <div className="panel__section">
            <h2 className="panel__title">Analyze Article</h2>

            <form className="analyze-form" onSubmit={handleAnalyze}>
              <label className="field">
                <span className="field__label">Article URL</span>
                <input
                  className="field__input"
                  type="url"
                  placeholder="https://example.com/article"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                />
              </label>

              <button
                className="button"
                type="submit"
                disabled={status === "loading"}
              >
                {status === "loading" ? "Analyzing..." : "Analyze"}
              </button>
            </form>
          </div>

          <div className="panel__section">
            <h2 className="panel__title">Sample URLs</h2>

            <div className="sample-list">
              {SAMPLE_URLS.map((sampleUrl) => (
                <button
                  key={sampleUrl}
                  type="button"
                  className="sample-chip"
                  onClick={() => setUrl(sampleUrl)}
                >
                  {sampleUrl}
                </button>
              ))}
            </div>
          </div>

          <div className="panel__section">
            <h2 className="panel__title">Status</h2>

            <div
              className={`status-card status-card--${status}`}
              aria-live="polite"
            >
              {helperText}
            </div>
          </div>

          <div className="panel__section">
            <h2 className="panel__title">Results</h2>

            <div className="results-list">
              {words.length === 0 ? (
                <p className="results-empty">No analyzed words yet.</p>
              ) : (
                words.map((word) => (
                  <article className="result-card" key={word.text}>
                    <span
                      className="result-card__swatch"
                      style={{ backgroundColor: word.color ?? "#3156d3" }}
                    />
                    <div>
                      <h3 className="result-card__text">{word.text}</h3>
                      <p className="result-card__meta">Weight: {word.weight}</p>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </aside>

        <section className="canvas-panel">
          <SceneCanvas words={words} />
        </section>
        {/* {words.length === 0 ? (
          <p className="canvas-empty">Run an analysis to render the word cloud.</p>
        ) : null} */}
      </section>
    </main>
  );
}
