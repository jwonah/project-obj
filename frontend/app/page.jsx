export default function Home() {
  return (
    <div className="page-root">
      <main className="page-card">
        <p className="eyebrow">App Router ready</p>
        <h1 className="page-title">Next.js Frontend shell</h1>
        <p className="description">
          This layout is powered by the App Router, built without TypeScript or Tailwind,
          and styled with a small custom CSS layer.
        </p>
        <div className="cta-row">
          <span className="pill">Next 16.2.2</span>
          <span className="pill">App Router</span>
        </div>
      </main>
    </div>
  );
}
