import { QrSign } from "./QrSign";

/*
 * The last page of every scenario: two codes, nothing else.
 *
 * It is its own page rather than a footer on the closing content pages — on stage it is the
 * slide that stays up while people leave, and in the PDF it is the page people photograph —
 * so it gets the whole canvas and no copy competing with the codes.
 */
export function SignOffSlide() {
  return (
    <div className="layout layout-signoff">
      <QrSign />
    </div>
  );
}
