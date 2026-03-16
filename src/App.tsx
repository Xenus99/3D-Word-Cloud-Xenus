import ScenePlaceholder from "./components/ScenePlaceholder";

export default function App() {
  return (
    <main className="app">
      <header className="app__header">
        <p className="app__eyebrow">Setup</p>
        <h1 className="app__title">3D Word Cloud</h1>
        <p className="app__subtitle">
          React project is ready. Next we will add the 3D scene.
        </p>
      </header>

      <ScenePlaceholder />
    </main>
  );
}
