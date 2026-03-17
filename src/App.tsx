import { useMemo, useState } from "react";
import "./App.css";
import SceneCanvas from "./components/SceneCanvas";
import { SAMPLE_URLS } from "./data/sampleUrls";
import { analyzeArticle } from "./lib/api";
import type { WordDatum } from "./types/word";

type AnalyzeState = "idle" | "loading" | "success" | "error";

const SAMPLE_SOURCES = [
  { label: "BBC", shortLabel: "BBC" },
  { label: "LA Times", shortLabel: "LA" },
  { label: "The Guardian", shortLabel: "G" },
];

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

  async function runAnalyze(nextUrl: string) {
    const trimmedUrl = nextUrl.trim();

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

  async function handleAnalyze(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runAnalyze(url);
  }

  async function handleSampleSelect(sampleUrl: string) {
    setUrl(sampleUrl);
    await runAnalyze(sampleUrl);
  }

  return (
    <main className="app">
      <header className="app__header">
        <div className="panel__section panel__section--analyze">
          <form className="analyze-form" onSubmit={handleAnalyze}>
            <label className="field field--inline">
              <span className="field__label">Article URL</span>
              <input
                className="field__input"
                type="url"
                placeholder="https://example.com/article"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
              />
            </label>

            <div className="analyze-actions">
              <button
                className="button button--analyze"
                type="submit"
                disabled={status === "loading"}
              >
                {status === "loading" ? "Analyzing..." : "Analyze"}
              </button>

              <span className="field__label">Samples:</span>
              {SAMPLE_URLS.slice(0, 3).map((sampleUrl, index) => (
                <button
                  key={sampleUrl}
                  type="button"
                  className={`icon-button icon-button--${index}`}
                  onClick={() => void handleSampleSelect(sampleUrl)}
                  aria-label={`Use ${SAMPLE_SOURCES[index].label} sample article`}
                  title={SAMPLE_SOURCES[index].label}
                >
                  {index === 0 ? (
                    <span className="brand-bbc" aria-hidden="true">
                      <span>B</span>
                      <span>B</span>
                      <span>C</span>
                    </span>
                  ) : index === 1 ? (
                    <span className="brand-latimes" aria-hidden="true">
                      LA
                    </span>
                  ) : (
                    <span className="brand-guardian" aria-hidden="true">
                      G
                    </span>
                  )}
                </button>
              ))}
            </div>
          </form>
        </div>
      </header>

      {/* <section className="controls">
        <div className="panel">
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
            <div className={`status-card status-card--${status}`} aria-live="polite">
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
        </div>
      </section> */}

      <section className="canvas-panel">
        <SceneCanvas words={words} />
        <div className={`status-banner status-banner--${status}`} aria-live="polite">
          {helperText}
        </div>
      </section>
    </main>
  );
}
