/**
 * Audience-interaction pause: "which models do you all know?"
 *
 * Only the in-room talk can run this, so the component lives in its own module — the web
 * and print bundles never import it.
 */
export function ModelAudienceSlide() {
  return (
    <div className="layout layout-model-ask">
      <div className="model-ask-meta">
        <span className="kicker accent">INTERACTION · 现场互动</span>
      </div>
      <h1 className="model-ask-title">大家都知道哪些模型？</h1>
      <p className="model-ask-sub">
        平时在用的、或者只是听过名字的，都可以说说看
      </p>
    </div>
  );
}
