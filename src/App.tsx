import SceneCanvas from "./components/SceneCanvas";

export default function App() {
  return (
    <main className="app">
      <header className="app__header">
        <p className="app__eyebrow">Setup</p>
        <h1 className="app__title">3D Word Cloud</h1>
        <p className="app__subtitle">
          The React project is ready. This is the first live 3D scene.
        </p>
      </header>

      <SceneCanvas />
    </main>
  );
}
