import type { CSSProperties, ReactNode } from "react";
import FlipBook, { type Spread } from "./FlipBook.tsx";
import { CONTACT_EMAIL } from "../../constants/contact.ts";
import { notifyToast } from "../../utils/toastEvents.ts";

const serif: CSSProperties = { display: "flex", flexDirection: "column", height: "100%" };
const heading: CSSProperties = { margin: "0 0 .5em", fontSize: "2.5em", lineHeight: 1.05, fontWeight: 700 };
const text: CSSProperties = { margin: "0 0 1.4em", fontSize: "1.05em", lineHeight: 1.6 };
const bodytext: CSSProperties = { margin: "0 0 1.0em", fontSize: "1.0em" };

function TextPage({ title, intro, body, rows, folio, children }: {
  title: string; intro: string; body?: string; rows?: [string, ReactNode][]; folio: number; children?: ReactNode;
}) {
  return (
    <div style={serif}>
      <h2 style={heading}>{title}</h2>
      <p style={text}>{intro}</p>
      {body && <p style={bodytext}>{body}</p>}
      {rows && (
        <dl style={{ margin: 0 }}>
          {rows.map(([term, value]) => (
            <div key={term} style={{ display: "flex", alignItems: "baseline", gap: ".5em", padding: ".35em 0" }}>
              <dt>{term}</dt>
              <span aria-hidden="true" style={{ flex: 1, borderBottom: "2px dotted rgb(100 70 45 / .45)" }} />
              <dd style={{ margin: 0, fontStyle: "italic" }}>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
      <span style={{ marginTop: "auto", fontSize: ".85em" }}>{folio}</span>
    </div>
  );
}

function CopyEmail() {
  async function copy() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      notifyToast("Email address copied.");
    } catch {
      notifyToast("Could not copy. Select the address and copy it yourself.", "error");
    }
  }

  return (
    <button type="button" onClick={copy} aria-label={`Copy email address ${CONTACT_EMAIL}`}
      style={{ background: "none", border: 0, padding: 0, color: "inherit", fontStyle: "inherit", textDecoration: "underline", cursor: "pointer" }}>
      {CONTACT_EMAIL}
    </button>
  );
}

const BOOKS = [
  { x: 42, h: 150, w: 30, c: "#874741" }, { x: 75, h: 182, w: 36, c: "#2f5d4e" },
  { x: 114, h: 164, w: 26, c: "#2d5f86" }, { x: 143, h: 196, w: 34, c: "#c08a3a" },
  { x: 180, h: 142, w: 28, c: "#5b3a63" }, { x: 222, h: 170, w: 32, c: "#8a5a3c", tilt: -11 },
];

/** Original placeholder art: a shelf of spines. `lift` picks the book pulled forward. */
function ShelfArt({ caption, lift, folio, wall }: { caption: string; lift: number; folio: number; wall: string }) {
  return (
    <figure style={{ ...serif, margin: 0 }}>
      <svg viewBox="0 0 300 300" role="img" aria-label={caption} style={{ width: "100%", flex: 1, minHeight: 0, background: wall }}>
        <ellipse cx="150" cy="248" rx="130" ry="10" fill="rgb(50 25 10 / .2)" />
        {BOOKS.map((b, i) => (
          <g key={b.x} transform={`translate(0 ${i === lift ? -18 : 0}) rotate(${b.tilt ?? 0} ${b.x} 242)`}>
            <rect x={b.x} y={242 - b.h} width={b.w} height={b.h} rx="3" fill={b.c} />
            <path d={`M${b.x + 4} ${262 - b.h}h${b.w - 8}M${b.x + 4} ${270 - b.h}h${b.w - 8}M${b.x + 4} 222h${b.w - 8}`} stroke="#f3dfb5" strokeWidth="2" />
          </g>
        ))}
        <rect x="16" y="242" width="268" height="12" rx="2" fill="#68402c" />
      </svg>
      <figcaption style={{ display: "flex", justifyContent: "space-between", gap: "1em", marginTop: "1em", fontStyle: "italic" }}>
        <span>{caption}</span><span>{folio}</span>
      </figcaption>
    </figure>
  );
}

const SPREADS: Spread[] = [
  {
    label: "Contact",
    left:
      <TextPage
        title="Contact"
        intro="Every good collection starts with a conversation."
        body="Have a question, encountered a problem, or want to share feedback? I'd love to hear from you."
        rows={[
          ["General inquiries", (
            <CopyEmail />
          )],
          ["Support", (
            <CopyEmail />
          )],
        ]}
        folio={1}
      />
    ,
    right: <ShelfArt folio={3} lift={1} wall="#eadfca" caption="I'm here for your inquiries" />,
  },
  {
    label: "How It Works",
    left:
      <TextPage
        title="How It Works"
        intro="A few simple steps to get started."
        rows={[
          ["Create a shelf", "Organize your collection."],
          ["Add books", "Build your personal library."],
          ["Display Only", "Show books without offering them."],
          ["For Sale", "Make books available for purchase."],
          ["Free", "Offer books at no cost."],
          ["Discover", "Explore other readers' collections."],
        ]}
        folio={2}
      />,
    right: <ShelfArt folio={7} lift={2} wall="#dbe4ec" caption="A little guide to sharing books." />,
  },
  {
    label: "Privacy",
    left:
      <TextPage
        title="Privacy"
        intro="Your books are meant to be shared. Your personal information isn't."
        body="ShelfShare gives you control over the information you share with other readers."
        rows={[
          ["Email", "Never displayed publicly."],
          ["Profile", "You control what you share."],
          ["Library", "You choose if it is open."],
          ["Account deletion", "Has a grace period."],
        ]}
        folio={3}
      />,
    right: <ShelfArt folio={3} lift={1} wall="#eadfca" caption="Your information, your choice." />,
  },
  {
    label: "About ShelfShare",
    left:
      <TextPage
        title="About ShelfShare"
        intro="Every book deserves a chance to be read again."
        body="ShelfShare is a community-driven platform for sharing physical books. Whether you're discovering your next read, passing along a finished book, or showcasing your collection, ShelfShare brings readers together."
        folio={4}
      />,
    right: <ShelfArt folio={5} lift={3} wall="#dde5da" caption="Bringing readers and books together." />,
  },
  {
    label: "Accessibility",
    left:
      <TextPage
        title="Accessibility"
        intro="Reading should be accessible to everyone."
        body="We aim to make ShelfShare comfortable and easy to use through clear layouts, readable content, keyboard navigation, and responsive design across devices."
        rows={[
          ["Feedback", "We welcome accessibility suggestions."],
          ["Need help?", <CopyEmail />],
        ]}
        folio={5}
      />,
    right: <ShelfArt folio={7} lift={2} wall="#dbe4ec" caption="A welcoming experience for every reader." />,
  },
];

export default function ShelfShareBook() {
  return (
    <>
      <h1 className="sr-only">ShelfShare guide</h1>
      <FlipBook spreads={SPREADS} title="The ShelfShare book" />
    </>
  );
}
