import { QR_CODES, type QrCode } from "../assets/qr-codes";

/*
 * The sign-off pair: two codes and their addresses, nothing else.
 *
 * Both codes are baked in at build time by `scripts/generate-qr.mjs`, so nothing is fetched
 * at runtime and the same markup prints into every PDF preset. The plate deliberately keeps
 * its own light ground in dark theme: a camera needs dark modules on a light background, so
 * this is the one element on the canvas that ignores the palette.
 */

type Sign = {
  label: string;
  code: QrCode;
};

const SIGNS: Sign[] = [
  { label: "更多关于我", code: QR_CODES.site },
  { label: "演示文档", code: QR_CODES.deck },
];

/**
 * What people type by hand when the camera will not cooperate: the same URL the code encodes,
 * minus the scheme. Derived rather than written out, so the printed line and the QR payload
 * cannot drift apart — a helper that types the address under a stale code is worse than none.
 */
function displayUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

/** Two modules of quiet zone on each side — the minimum a camera needs around a code. */
const QUIET = 2;

function QrPlate({ code, label }: { code: QrCode; label: string }) {
  const box = code.size + QUIET * 2;
  return (
    <span className="qrsign-plate">
      <svg
        viewBox={`0 0 ${box} ${box}`}
        shapeRendering="crispEdges"
        role="img"
        aria-label={`二维码 · ${label} · ${code.url}`}
      >
        <rect width={box} height={box} fill="#fdfcf9" />
        <path d={code.path} fill="#171614" transform={`translate(${QUIET} ${QUIET})`} />
      </svg>
    </span>
  );
}

/** The two codes, side by side. Used by the sign-off page only. */
export function QrSign() {
  return (
    <div className="qrsign">
      {SIGNS.map((sign) => (
        <figure key={sign.label} className="qrsign-card">
          <QrPlate code={sign.code} label={sign.label} />
          <figcaption className="qrsign-copy">
            <b className="qrsign-label">{sign.label}</b>
            <code className="qrsign-url">{displayUrl(sign.code.url)}</code>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
