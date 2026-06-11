// The shareable-verdict OG card. A 1200x630 social-unfurl image rendered with next/og
// (Satori). Design = a printed taxonomic field-guide PLATE: warm paper base, heavy ink
// rules, the KeyMark branching-key spine, and the signature payload — the category-mismatch
// verdict drawn as two class-hue-flooded panels ("what you reached for" -> "what this needs").
// No DB: the verdict is reconstructed from the URL params by the SAME engine the app runs.
//
// Satori notes (hard-won): it does NOT parse the `flex` shorthand — use flexGrow/flexBasis;
// always set flexDirection explicitly; every element with >1 child needs display:flex.
import { ImageResponse } from "next/og";
import { classColor } from "@/lib/display";
import { classLabel, classDoes } from "@/lib/engine";
import { decodeShare } from "@/lib/share";
import { summarize } from "@/lib/verdict";

export const runtime = "edge";

// field-guide tokens, lifted verbatim from web/app/globals.css so the card and the app
// are the same object.
const PAPER = "#f3efe6";
const INK = "#16181d";
const INK2 = "#383c44";
const FAINT = "#686b73";
const RULE = "#d4cdbd";
const BAD = "#b43c0a";
const KEY_HUES = ["#1d4ed8", "#0d9488", "#ea580c", "#7c3aed", "#db2777"];

const SG = "Space Grotesk";
const PM = "IBM Plex Mono";

const clamp = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

// the canonical mark, redrawn as inline SVG for Satori (entry node + trunk + 5 hue branches).
function KeyMark({ size = 56 }: { size?: number }) {
  const ys = [11.5, 18.25, 25, 31.75, 38.5];
  return (
    <svg width={size} height={(size * 48) / 40} viewBox="0 0 40 48">
      <circle cx="12.6" cy="6.4" r="3.5" fill={INK} />
      <rect x="11" y="6.4" width="3.2" height="35.4" rx="1.6" fill={INK} />
      {ys.map((y, i) => (
        <g key={i}>
          <rect x="12.6" y={y - 1.2} width="13.5" height="2.4" rx="1.2" fill={KEY_HUES[i]} />
          <rect x="25.5" y={y - 4} width="8" height="8" rx="2" fill={KEY_HUES[i]} />
        </g>
      ))}
    </svg>
  );
}

// one class-hue-flooded panel: the unit that makes the verdict unmistakably ModelMap.
function ClassPanel({ role, cid }: { role: string; cid: string | null }) {
  const hue = cid ? classColor(cid) : "#8a8d96";
  return (
    <div
      style={{
        // explicit width: Satori does not reliably resolve flexGrow in nested stretch
        // containers, so the two panels are pinned instead of grown.
        display: "flex",
        flexDirection: "column",
        width: 500,
        background: hue,
        borderRadius: 14,
        padding: "24px 26px",
        color: "#fff",
        justifyContent: "center",
        gap: 10,
      }}
    >
      <div
        style={{
          display: "flex",
          fontFamily: PM,
          fontSize: 16,
          letterSpacing: 1.4,
          color: "rgba(255,255,255,0.82)",
          textTransform: "uppercase",
        }}
      >
        {role}
      </div>
      <div style={{ display: "flex", fontFamily: SG, fontSize: 35, fontWeight: 700, lineHeight: 1.05 }}>
        {cid ? classLabel(cid) : "a different method class"}
      </div>
      {cid && (
        <div style={{ display: "flex", fontFamily: SG, fontSize: 19, lineHeight: 1.3, color: "rgba(255,255,255,0.94)" }}>
          {clamp(classDoes(cid), 88)}
        </div>
      )}
    </div>
  );
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const v = summarize(decodeShare(searchParams));

  const [bold, medium, mono] = await Promise.all([
    fetch(new URL("./fonts/SpaceGrotesk-Bold.woff", import.meta.url)).then((r) => r.arrayBuffer()),
    fetch(new URL("./fonts/SpaceGrotesk-Medium.woff", import.meta.url)).then((r) => r.arrayBuffer()),
    fetch(new URL("./fonts/IBMPlexMono-Medium.woff", import.meta.url)).then((r) => r.arrayBuffer()),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          display: "flex",
          flexDirection: "column",
          background: PAPER,
          padding: 50,
          fontFamily: SG,
        }}
      >
        {/* masthead plate: KeyMark + wordmark, heavy ink rule, research-use stamp */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "flex-end",
            justifyContent: "space-between",
            paddingBottom: 16,
            borderBottom: `3px solid ${INK}`,
          }}
        >
          <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 16 }}>
            <KeyMark />
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ display: "flex", flexDirection: "row", fontSize: 44, fontWeight: 700, letterSpacing: -1.6 }}>
                <span style={{ color: INK }}>Model</span>
                <span style={{ color: KEY_HUES[0] }}>M</span>
                <span style={{ color: KEY_HUES[3] }}>a</span>
                <span style={{ color: KEY_HUES[4] }}>p</span>
              </div>
              <div style={{ display: "flex", fontFamily: PM, fontSize: 14, letterSpacing: 2, color: INK2, textTransform: "uppercase" }}>
                a method-class key for genomic AI models
              </div>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: PM,
              fontSize: 14,
              letterSpacing: 0.6,
              color: BAD,
              border: `1.5px solid ${BAD}`,
              padding: "7px 12px",
              textTransform: "uppercase",
            }}
          >
            research-use only
          </div>
        </div>

        {/* the verdict (signature). mismatch leads; else the recommended class. */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flexGrow: 1,
            flexBasis: 0,
            justifyContent: "center",
            gap: 24,
          }}
        >
          {v.kind === "mismatch" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 18 }}>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 9,
                    fontFamily: PM,
                    fontSize: 19,
                    fontWeight: 500,
                    letterSpacing: 1,
                    color: "#fff",
                    background: BAD,
                    padding: "8px 14px",
                    borderRadius: 8,
                    textTransform: "uppercase",
                  }}
                >
                  {/* drawn X — the ✕ glyph is absent from the latin woff subset (tofu) */}
                  <svg width="15" height="15" viewBox="0 0 16 16">
                    <path d="M3.5 3.5 L12.5 12.5 M12.5 3.5 L3.5 12.5" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
                  </svg>
                  wrong tool
                </div>
                <div style={{ display: "flex", fontSize: 56, fontWeight: 700, color: INK, letterSpacing: -1.5 }}>
                  {clamp(v.tool || "", 26)}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "row", alignItems: "stretch", gap: 14 }}>
                <ClassPanel role="what you reached for" cid={v.fromClass || null} />
                <div
                  style={{
                    display: "flex",
                    width: 60,
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 46,
                    color: INK2,
                    fontWeight: 700,
                  }}
                >
                  →
                </div>
                <ClassPanel role="what this task needs" cid={v.toClass || null} />
              </div>
            </div>
          ) : v.kind === "class" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div
                style={{
                  display: "flex",
                  fontFamily: PM,
                  fontSize: 19,
                  letterSpacing: 1.5,
                  color: FAINT,
                  textTransform: "uppercase",
                }}
              >
                recommended method class
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  background: classColor(v.recClass || ""),
                  borderRadius: 16,
                  padding: "34px 38px",
                  color: "#fff",
                  gap: 14,
                }}
              >
                <div style={{ display: "flex", fontSize: 54, fontWeight: 700, lineHeight: 1.03, letterSpacing: -1 }}>
                  {classLabel(v.recClass || "")}
                </div>
                <div style={{ display: "flex", fontSize: 24, lineHeight: 1.34, color: "rgba(255,255,255,0.95)" }}>
                  {clamp(classDoes(v.recClass || ""), 132)}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div style={{ display: "flex", fontSize: 56, fontWeight: 700, color: INK, letterSpacing: -1.5, lineHeight: 1.06 }}>
                Classify the tool before you rank it.
              </div>
              <div style={{ display: "flex", fontSize: 25, color: INK2, lineHeight: 1.35 }}>
                Key out your genomics task to the right method class, and catch the wrong-tool category
                error before it costs you a project.
              </div>
            </div>
          )}
        </div>

        {/* footer band: the task in mono + the home URL */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: 16,
            borderTop: `1.5px solid ${RULE}`,
          }}
        >
          <div style={{ display: "flex", fontFamily: PM, fontSize: 17, color: INK2 }}>
            {v.kind === "none" ? "wrong-tool detection + an evidence atlas" : clamp(v.taskLine, 60)}
          </div>
          <div style={{ display: "flex", fontFamily: PM, fontSize: 17, fontWeight: 500, color: INK }}>
            modelmap.vercel.app
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: SG, data: bold, weight: 700, style: "normal" },
        { name: SG, data: medium, weight: 500, style: "normal" },
        { name: PM, data: mono, weight: 500, style: "normal" },
      ],
      headers: {
        "cache-control": "public, immutable, no-transform, max-age=31536000",
      },
    }
  );
}
