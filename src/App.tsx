import { useMemo, useState } from "react";
import SceneCanvas from "./components/SceneCanvas";
import { SAMPLE_URLS } from "./data/SampleUrls.ts";
import { WORDS } from "./data/words";

type AnalyzeState = "idle" | "loading" | "success" | "error";

export default function App() {
  const [url, setUrl] = useState(SAMPLE_URLS[0]);
  const [status, setStatus] = useState<AnalyzeState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [resultCount, setResultCount] = useState(0);

  const helperText = useMemo(() => {
    if (status === "loading") return "Analyzing article...";
    if (status === "error") return errorMessage;
    if (status === "success") return `Received ${resultCount} words from the analysis pipeline.`;
    return "Enter an article URL, or choose one of the samples below.";
  }, [status, errorMessage, resultCount]);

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
      await new Promise((resolve) => setTimeout(resolve, 900));

      // Temporary mock result until backend is connected.
      setResultCount(WORDS.length);
      setStatus("success");
    } catch {
      setStatus("error");
      setErrorMessage("Something went wrong while analyzing the article.");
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
        </aside>

        <section className="canvas-panel">
          <SceneCanvas />
        </section>
      </section>
    </main>
  );
}
