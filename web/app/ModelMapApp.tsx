"use client";
import { useEffect, useMemo, useState } from "react";
import {
  CLASSES,
  USE_CASES,
  HAVE_VOCAB,
  WANT_VOCAB,
  ALL_CARDS,
  VERSION,
  COUNTS,
  LENGTH_NEEDS,
  triage,
  wrongToolCheck,
  organismQuickPicks,
  classLabel,
  classDoes,
  type TriageResult,
  type WrongToolResult,
} from "@/lib/engine";
import { humanize, classColor } from "@/lib/display";
import { runAsk } from "@/lib/ask";
import { encodeShare, decodeShare, hasShare, type ShareState } from "@/lib/share";
import {
  getKey,
  clearKey,
  getModel,
  setModel as persistModel,
  startConnect,
  completeConnect,
  listModels,
  type ORModel,
} from "@/lib/openrouter";

type Mode = "wizard" | "ask" | "atlas";

// drive the per-class color through one CSS variable so the whole card system
// (tabs, plates, spines, links) keys off the method class.
const cvar = (color: string) => ({ ["--c"]: color }) as React.CSSProperties;

// the canonical ModelMap mark: a dichotomous key drawn as a colored class spine —
// an entry node, a trunk, and one branch per method-class hue ending in the same
// rounded square the UI uses for a class everywhere else. Same palette as the wordmark.
const KEY_HUES = ["#1d4ed8", "#0d9488", "#ea580c", "#7c3aed", "#db2777"];
function KeyMark() {
  const ys = [11.5, 18.25, 25, 31.75, 38.5];
  return (
    <svg className="keymark" viewBox="0 0 40 48" role="img" aria-label="ModelMap">
      {/* the spine + entry node — start here, key downward */}
      <circle cx="12.6" cy="6.4" r="3.5" fill="#16181d" />
      <rect x="11" y="6.4" width="3.2" height="35.4" rx="1.6" fill="#16181d" />
      {ys.map((y, i) => (
        <g key={i} className="node">
          <rect x="12.6" y={y - 1.2} width="13.5" height="2.4" rx="1.2" fill={KEY_HUES[i]} />
          <rect x="25.5" y={y - 4} width="8" height="8" rx="2" fill={KEY_HUES[i]} />
        </g>
      ))}
    </svg>
  );
}

export default function ModelMapApp() {
  const [mode, setMode] = useState<Mode>("wizard");
  // bumping this remounts the wizard so the brand-mark click is a real "start over".
  const [homeNonce, setHomeNonce] = useState(0);
  // a verdict opened from a shared link seeds the wizard at its result; cleared on goHome.
  const [seed, setSeed] = useState<ShareState | null>(null);
  // OpenRouter key state lives at the top so the PKCE return leg is handled even when
  // the user lands back on the default (wizard) tab.
  const [orKey, setOrKey] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      const justConnected = await completeConnect();
      setOrKey(getKey());
      if (justConnected) {
        setMode("ask");
        return;
      }
      // shared-verdict deep link: ?have=…&want=…&tools=… reopens the exact verdict.
      // bump the nonce too: the Wizard reads `seed` only in its mount-time useState
      // initializers, so it must remount once the seed resolves from the URL.
      const s = decodeShare(new URLSearchParams(window.location.search));
      if (hasShare(s)) {
        setSeed(s);
        setMode("wizard");
        setHomeNonce((n) => n + 1);
      }
    })();
  }, []);

  const goHome = () => {
    setMode("wizard");
    setSeed(null);
    setHomeNonce((n) => n + 1);
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="shell">
      <div className="content">
        <header className="top">
          <button className="brand" onClick={goHome} title="Back to the start">
            <KeyMark />
            <span className="wordwrap">
              <span className="logo">
                Model<span className="map">Map</span>
              </span>
              <span className="sub">find the right kind of genomic AI model</span>
            </span>
          </button>
          <div className="masthead-right">
            <span className="ru">research-use only · not clinical</span>
            <span className="ver">
              v{VERSION} · {COUNTS.models} models · {COUNTS.benchmarks} benchmarks · {COUNTS.datasets} datasets
            </span>
          </div>
        </header>

        <nav className="modes" aria-label="Ways to search">
          <button aria-current={mode === "wizard" ? "page" : undefined} className={mode === "wizard" ? "on" : ""} onClick={() => setMode("wizard")}>
            Find a model
          </button>
          <button aria-current={mode === "ask" ? "page" : undefined} className={mode === "ask" ? "on" : ""} onClick={() => setMode("ask")}>
            Ask a question
          </button>
          <button aria-current={mode === "atlas" ? "page" : undefined} className={mode === "atlas" ? "on" : ""} onClick={() => setMode("atlas")}>
            Browse models
          </button>
        </nav>

        <main>
          {mode === "wizard" && <Wizard key={homeNonce} seed={seed} />}
          {mode === "ask" && <Ask orKey={orKey} refreshKey={() => setOrKey(getKey())} />}
          {mode === "atlas" && <Atlas />}
        </main>
      </div>

      <Footer />
    </div>
  );
}

/* ---------- footer + report-an-error ---------- */
function Footer() {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [where, setWhere] = useState("");
  const [email, setEmail] = useState("");
  const [hp, setHp] = useState(""); // honeypot — hidden from real users
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [err, setErr] = useState("");

  async function send() {
    if (msg.trim().length < 8) {
      setErr("Tell us what's wrong in a few words.");
      setState("error");
      return;
    }
    setState("sending");
    setErr("");
    try {
      const r = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, context: where, email, website: hp }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `error ${r.status}`);
      setState("sent");
      setMsg("");
      setWhere("");
      setEmail("");
    } catch (e) {
      // fetch itself throws a TypeError when there is no connection
      setErr(e instanceof Error && !(e instanceof TypeError) ? e.message : "It didn't send. Check your connection and try again.");
      setState("error");
    }
  }

  return (
    <footer className="foot">
      <div className="foot-row">
        <span className="foot-ru">research-use only · not clinical, regulatory, or biosecurity guidance</span>
        <nav className="foot-links" aria-label="About ModelMap">
          <a href="https://github.com/BioInfo/ModelMap" target="_blank" rel="noopener noreferrer">source</a>
          <a href="https://github.com/BioInfo/ModelMap/blob/main/DATA-LICENSE.md" target="_blank" rel="noopener noreferrer">data license</a>
          <button
            className="foot-report"
            aria-expanded={open}
            onClick={() => {
              setOpen((o) => !o);
              setState("idle");
            }}
          >
            report an error
          </button>
        </nav>
      </div>

      {open && (
        <div className="report">
          {state === "sent" ? (
            <p className="report-ok" role="status">● Sent. Thank you.</p>
          ) : (
            <>
              <p className="report-lead">
                Found a wrong class, license, or fact? Tell us, and link to a primary source if you have one.
              </p>
              <textarea
                className="report-msg"
                aria-label="What is wrong"
                value={msg}
                placeholder="What's wrong? e.g. &ldquo;SpliceAI renders as X but its license is Y, see &lt;url&gt;&rdquo;"
                onChange={(e) => setMsg(e.target.value)}
              />
              <div className="report-row">
                <input
                  value={where}
                  placeholder="which card or page (optional)"
                  aria-label="Which card or page (optional)"
                  onChange={(e) => setWhere(e.target.value)}
                />
                <input
                  value={email}
                  placeholder="your email (optional, for follow-up)"
                  aria-label="Your email (optional)"
                  type="email"
                  autoComplete="email"
                  onChange={(e) => setEmail(e.target.value)}
                />
                {/* honeypot: off-screen, real users never see or fill it */}
                <input
                  className="hp"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={hp}
                  onChange={(e) => setHp(e.target.value)}
                />
                <button className="btn sm" disabled={state === "sending"} onClick={send}>
                  {state === "sending" ? "Sending…" : "Send report"}
                </button>
              </div>
              {state === "error" && <p className="report-err" role="alert">{err}</p>}
            </>
          )}
        </div>
      )}
    </footer>
  );
}

/* ---------- the class rail: 9 method classes as genome-browser-style tracks ---------- */
function ClassRail({ result }: { result: TriageResult | null }) {
  const rec = result?.recommended_class ? [result.recommended_class] : [];
  const sec = result?.secondary_classes || [];
  const avoid = result?.avoid_classes || [];
  // present model classes first (the seven anchors), then the meta classes.
  const order = Object.keys(CLASSES);
  return (
    <div className="rail">
      {order.map((cid) => {
        const c = CLASSES[cid];
        const state = rec.includes(cid) ? "rec" : sec.includes(cid) ? "sec" : avoid.includes(cid) ? "avoid" : "";
        return (
          <div key={cid} className={`lane ${state}`} style={cvar(classColor(cid))} title={c.what_it_actually_does || ""}>
            <span className="swatch" />
            <div>
              <div className="lname">{c.label}</div>
              <div className="ldoes">{(c.what_it_actually_does || c.plain || "").trim()}</div>
            </div>
            <span className="lid">{cid}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- the signature element: a category-mismatch verdict ---------- */
function MismatchCard({
  toolName,
  toolClass,
  neededClass,
}: {
  toolName: string;
  toolClass: string;
  neededClass: string | null;
}) {
  return (
    <div className="mismatch">
      <div className="mm-top">
        <span className="x">✕ wrong tool</span>
        <b>{toolName}</b>
      </div>
      <div className="mm-grid">
        <div className="mm-side wrong" style={cvar(classColor(toolClass))}>
          <div className="role">your tool</div>
          <div className="cn">
            <span className="d" />
            {classLabel(toolClass)}
          </div>
          <div className="does">{classDoes(toolClass)}</div>
        </div>
        <div className="mm-arrow">→</div>
        <div className="mm-side need" style={cvar(neededClass ? classColor(neededClass) : "#8a8d96")}>
          <div className="role">what this task needs</div>
          <div className="cn">
            <span className="d" />
            {neededClass ? classLabel(neededClass) : "a different class"}
          </div>
          <div className="does">{neededClass ? classDoes(neededClass) : ""}</div>
        </div>
      </div>
    </div>
  );
}

function CandidateRow({ m }: { m: TriageResult["candidate_models"][number] }) {
  const flagCommercial = ["unclear", "restricted", "prohibited"].includes(m.commercial_use_status || "");
  // the fit pill already shows primary/secondary — the basis line carries the rest of
  // the ranking reason (explicit benchmark eval, review status, commercial), so the order
  // is auditable rather than a black box.
  const basis = m.rank_basis.filter((b) => b !== "primary fit" && b !== "secondary fit");
  return (
    <div className="mrow" style={cvar(classColor(m.model_class))}>
      <span className={`fit ${m.fit}`}>{m.fit}</span>
      <div className="mcell">
        <div className="mtop">
          <span className="mname">{m.name}</span>
          {flagCommercial && <span className="badge unrev">commercial: {m.commercial_use_status}</span>}
          {m.unreviewed_fields.length > 0 && (
            <span className="badge unrev">unreviewed: {m.unreviewed_fields.join(", ")}</span>
          )}
        </div>
        {basis.length > 0 && (
          <div className="mbasis">
            {basis.map((b, i) => (
              <span key={i} className={b.startsWith("evaluated on") ? "be" : ""}>
                {b}
              </span>
            ))}
          </div>
        )}
      </div>
      <span className="mcls">{m.model_class}</span>
    </div>
  );
}

/* ---------- "To narrow further": the question line, made into real controls ---------- */
// A use-case's questions mix model-card-backed filters (organism, sequence length,
// commercial) with methodological questions ModelMap has no field to filter on. We render
// ONLY the backed ones as live controls and keep the rest as plain considerations — never
// a dead control. Length appears only when a candidate actually declares max_context_bp.
type NarrowHandlers = {
  organism: string;
  setOrganism: (v: string) => void;
  commercial: boolean;
  setCommercial: (v: boolean) => void;
  minLen: string | null;
  setMinLen: (v: string | null) => void;
  goToWant: () => void;
  orgPicks: { id: string; label: string }[];
  lenAvailable: boolean;
};
const NF_HANDLED = new Set(["organism", "sequence_length_bp", "commercial_use", "downstream_task"]);

function NarrowFurther({ questions, narrow }: { questions: string[]; narrow: NarrowHandlers }) {
  const handled = new Set(questions.filter((q) => NF_HANDLED.has(q)));
  const considerations = questions.filter((q) => !NF_HANDLED.has(q));
  const showOrg = handled.has("organism") && narrow.orgPicks.length > 0;
  const showLen = handled.has("sequence_length_bp") && narrow.lenAvailable;
  const showComm = handled.has("commercial_use");
  const showTask = handled.has("downstream_task");
  const anyControl = showOrg || showLen || showComm || showTask;
  if (!anyControl && considerations.length === 0) return null;
  const org = narrow.organism.toLowerCase();
  return (
    <>
      <div className="sec-label">To narrow further</div>
      {anyControl && (
        <div className="narrow">
          {showOrg && (
            <div className="nf-row">
              <span className="nf-label">organism</span>
              <div className="nf-picks">
                {narrow.orgPicks.map((p) => (
                  <button
                    key={p.id}
                    aria-pressed={org === p.id}
                    className={`chip sm ${org === p.id ? "on" : ""}`}
                    onClick={() => narrow.setOrganism(org === p.id ? "" : p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {showLen && (
            <div className="nf-row">
              <span className="nf-label">longest sequence</span>
              <div className="nf-picks">
                {LENGTH_NEEDS.map((b) => (
                  <button
                    key={b.id}
                    aria-pressed={narrow.minLen === b.id}
                    className={`chip sm ${narrow.minLen === b.id ? "on" : ""}`}
                    onClick={() => narrow.setMinLen(narrow.minLen === b.id ? null : b.id)}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {showComm && (
            <div className="nf-row">
              <span className="nf-label">commercial use</span>
              <div className="nf-picks">
                <button
                  aria-pressed={narrow.commercial}
                  className={`chip sm ${narrow.commercial ? "on" : ""}`}
                  onClick={() => narrow.setCommercial(!narrow.commercial)}
                >
                  commercial use allowed
                </button>
              </div>
            </div>
          )}
          {showTask && (
            <div className="nf-row">
              <span className="nf-label">downstream task</span>
              <div className="nf-picks">
                <button className="chip sm ghost-chip" onClick={narrow.goToWant}>
                  ↳ change what you want
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {considerations.length > 0 && (
        <p className="considerations">
          ModelMap can&rsquo;t filter on these, but think about them too: {considerations.map(humanize).join(" · ")}.
        </p>
      )}
    </>
  );
}

function ResultView({
  result,
  wrong,
  narrow,
}: {
  result: TriageResult | null;
  wrong: WrongToolResult | null;
  narrow?: NarrowHandlers;
}) {
  if (!result || !result.recommended_class) {
    return <p className="empty">Pick what you have and what you want to see a recommendation.</p>;
  }
  const need = result.recommended_class;
  return (
    <>
      <div className="verdict-head" style={cvar(classColor(need))}>
        <div className="kicker">use this class of model</div>
        <div className="cls">{result.recommended_class_label}</div>
      </div>
      {result.rationale && <p className="rationale">{result.rationale}</p>}

      {wrong &&
        (wrong.mismatches.length > 0 ||
          wrong.good_fit.length > 0 ||
          wrong.possibly_relevant.length > 0 ||
          wrong.unknown_tools.length > 0) && (
        <>
          <div className="sec-label">Wrong-tool check</div>
          {wrong.mismatches.map((m) => (
            <MismatchCard key={m.tool} toolName={m.tool} toolClass={m.tool_class} neededClass={need} />
          ))}
          {wrong.good_fit.map((g) => (
            <div className="fit-good" key={g.tool} style={cvar(classColor(g.tool_class))}>
              <b>{g.tool}</b> <span className="n">: {g.note}</span>
            </div>
          ))}
          {wrong.possibly_relevant.map((p) => (
            <div className="fit-good" key={p.tool} style={cvar(classColor(p.tool_class))}>
              <b>{p.tool}</b> <span className="n">: {p.note}</span>
            </div>
          ))}
          {wrong.unknown_tools.length > 0 && (
            <p className="empty">Not in the atlas: {wrong.unknown_tools.join(", ")}</p>
          )}
        </>
      )}

      <div className="sec-label">Candidate models {result.candidate_models.length ? `(${result.candidate_models.length})` : ""}</div>
      {result.candidate_models.length ? (
        result.candidate_models.map((m) => <CandidateRow key={m.id} m={m} />)
      ) : (
        <p className="empty">No models in this class match your filters. Try clearing the organism or the commercial-use box.</p>
      )}

      <div className="sec-label">All the classes</div>
      <ClassRail result={result} />

      {result.missing_information.length > 0 &&
        (narrow ? (
          <NarrowFurther questions={result.missing_information} narrow={narrow} />
        ) : (
          <>
            <div className="sec-label">To narrow further</div>
            <p className="rationale">{result.missing_information.map(humanize).join(" · ")}</p>
          </>
        ))}
      <p className="caveat">
        Fields flagged &ldquo;unreviewed&rdquo; are not verified. Research-use only, not clinical guidance.
      </p>
    </>
  );
}

/* ---------- share bar: turns the current verdict into a paste-able permalink ---------- */
function ShareBar({ state }: { state: ShareState }) {
  const [copied, setCopied] = useState(false);
  const url = useMemo(() => {
    const qs = encodeShare(state);
    if (typeof window === "undefined") return "";
    return `${window.location.origin}${window.location.pathname}${qs ? "?" + qs : ""}`;
  }, [state]);

  async function share() {
    // reflect the verdict in the address bar so a manual copy works too, then copy.
    const qs = encodeShare(state);
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="sharebar">
      <button className="btn share" onClick={share}>
        {copied ? "● Link copied" : "↗ Copy link to this result"}
      </button>
      <code className="shareurl" title={url}>
        {url.replace(/^https?:\/\//, "")}
      </code>
    </div>
  );
}

/* ---------- wizard ---------- */
function Wizard({ seed }: { seed?: ShareState | null }) {
  // a seed (from a shared link) opens the wizard straight at the recommendation.
  const [step, setStep] = useState(seed ? 3 : 1);
  const [have, setHave] = useState<string[]>(seed?.have || []);
  const [want, setWant] = useState<string[]>(seed?.want || []);
  const [organism, setOrganism] = useState(seed?.organism || "");
  const [commercial, setCommercial] = useState(seed?.commercial || false);
  const [toolsRaw, setToolsRaw] = useState((seed?.tools || []).join(", "));
  // a "narrow further" length pick (LENGTH_NEEDS id); not part of the shareable verdict.
  const [minLen, setMinLen] = useState<string | null>(null);

  const toggle = (arr: string[], set: (v: string[]) => void, v: string) =>
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const tools = useMemo(
    () => toolsRaw.split(",").map((s) => s.trim()).filter(Boolean),
    [toolsRaw]
  );
  const minBp = useMemo(() => LENGTH_NEEDS.find((b) => b.id === minLen)?.bp ?? null, [minLen]);
  const result = useMemo(
    () =>
      have.length || want.length
        ? triage(have, want, organism.trim() || null, commercial, { minContextBp: minBp })
        : null,
    [have, want, organism, commercial, minBp]
  );
  const wrong = useMemo(
    () => (tools.length && (have.length || want.length) ? wrongToolCheck(tools, have, want) : null),
    [tools, have, want]
  );

  // base pool ignores the organism + length filters so "narrow further" can offer the full
  // set of in-class options (quick-picks switch organisms; the length control only appears
  // when a candidate actually declares max_context_bp).
  const basePool = useMemo(
    () => (have.length || want.length ? triage(have, want, null, commercial) : null),
    [have, want, commercial]
  );
  const orgPicks = useMemo(
    () => (basePool ? organismQuickPicks(basePool.candidate_models.map((c) => c.organism_coverage)) : []),
    [basePool]
  );
  const lenAvailable = useMemo(
    () => !!basePool && basePool.candidate_models.some((c) => c.max_context_bp != null),
    [basePool]
  );
  const narrow: NarrowHandlers = {
    organism,
    setOrganism,
    commercial,
    setCommercial,
    minLen,
    setMinLen,
    goToWant: () => setStep(2),
    orgPicks,
    lenAvailable,
  };

  // A plain function, not a component: a component made here would be rebuilt on every
  // click, and the keyboard would lose its place.
  const chip = (token: string, arr: string[], set: (v: string[]) => void) => (
    <button key={token} aria-pressed={arr.includes(token)} className={`chip ${arr.includes(token) ? "on" : ""}`} onClick={() => toggle(arr, set, token)}>
      {humanize(token)}
      <span className="tok">{token}</span>
    </button>
  );

  return (
    <div className="panel">
      {step === 1 && (
        <>
          <div className="step-head">
            <span className="step-n">1</span>
            <h1 className="step-q">What do you have?</h1>
          </div>
          <p className="step-sub">Pick everything you&rsquo;re starting from.</p>
          <div className="chips">
            {HAVE_VOCAB.map((t) => chip(t, have, setHave))}
          </div>
          <div className="steprow">
            <button className="btn" disabled={!have.length} onClick={() => setStep(2)}>
              Next: what do you want →
            </button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div className="step-head">
            <span className="step-n">2</span>
            <h1 className="step-q">What do you want to produce?</h1>
          </div>
          <p className="step-sub">Pick the output you need. It has the most weight in the result.</p>
          <div className="chips">
            {WANT_VOCAB.map((t) => chip(t, want, setWant))}
          </div>
          <div className="steprow">
            <button className="btn ghost" onClick={() => setStep(1)}>
              ← Back
            </button>
            <button className="btn" disabled={!want.length} onClick={() => setStep(3)}>
              See the recommendation →
            </button>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <div className="step-head">
            <span className="step-n">3</span>
            <h1 className="step-q">Recommendation</h1>
          </div>
          <div className="opts">
            <label>
              organism
              <input type="text" value={organism} placeholder="optional, e.g. human" onChange={(e) => setOrganism(e.target.value)} />
            </label>
            <label>
              <input type="checkbox" checked={commercial} onChange={(e) => setCommercial(e.target.checked)} />
              needs commercial use
            </label>
            <label style={{ flex: 1, minWidth: 240 }}>
              check specific tools
              <input
                type="text"
                value={toolsRaw}
                placeholder="e.g. DNABERT-2, REGENIE, Enformer"
                onChange={(e) => setToolsRaw(e.target.value)}
                style={{ flex: 1, width: "100%" }}
              />
            </label>
          </div>
          <div style={{ height: 18 }} />
          <ResultView result={result} wrong={wrong} narrow={narrow} />
          {result?.recommended_class && (
            <ShareBar state={{ have, want, organism: organism.trim(), commercial, tools }} />
          )}
          <div className="steprow">
            <button className="btn ghost" onClick={() => setStep(2)}>
              ← Change what I want
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                setStep(1);
                setHave([]);
                setWant([]);
                setOrganism("");
                setCommercial(false);
                setToolsRaw("");
                setMinLen(null);
              }}
            >
              Start over
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- ask (free-text, LLM-grounded) ---------- */
const EXAMPLES = [
  "I have a human promoter FASTA and want to predict expression",
  "Is DNABERT-2 the right tool for a GWAS?",
  "Enformer for single-cell annotation?",
  "I have variants and want to score their effect, commercial use",
];

type AskResp = {
  query: string;
  triage: TriageResult | null;
  wrong_tool: WrongToolResult | null;
  answer: string;
  error?: string;
};

function Ask({ orKey, refreshKey }: { orKey: string | null; refreshKey: () => void }) {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [resp, setResp] = useState<AskResp | null>(null);
  const [err, setErr] = useState("");
  const [model, setModelState] = useState<string>("");
  const [models, setModels] = useState<ORModel[]>([]);

  // hydrate the chosen model + the (public) model catalog once on the client
  useEffect(() => {
    setModelState(getModel());
    listModels().then(setModels);
  }, []);

  function chooseModel(m: string) {
    setModelState(m);
    persistModel(m);
  }

  async function run(query: string) {
    if (!query.trim()) return;
    setLoading(true);
    setErr("");
    setResp(null);
    try {
      if (orKey) {
        // bring-your-own-key path: parse + explain run on the user's OpenRouter model,
        // the deterministic engine still decides the class. No shared key, no backend.
        const d = await runAsk(query, orKey, model || getModel());
        setResp(d);
      } else {
        // fallback: the server route (works on the tailnet deploy where a gateway key
        // is configured; on the public app it 503s and we nudge the user to connect).
        const r = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query }),
        });
        const d = await r.json();
        if (!r.ok) {
          setErr(
            d.error?.includes("gateway key") || r.status === 503
              ? "Connect OpenRouter above first. Questions run on your own account."
              : d.error || `error ${r.status}`
          );
        } else {
          setResp(d);
        }
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel">
      <div className="step-head">
        <h1 className="step-q">Ask a question</h1>
      </div>
      <p className="step-sub" style={{ marginLeft: 0 }}>
        A language model reads your question and words the answer. Fixed rules pick the class.
      </p>

      <div className="byok">
        {orKey ? (
          <>
            <span className="byok-ok">● OpenRouter connected</span>
            <label className="byok-model">
              model
              <input
                list="or-models"
                value={model}
                placeholder="any OpenRouter model id"
                onChange={(e) => chooseModel(e.target.value)}
              />
              <datalist id="or-models">
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name || m.id}
                  </option>
                ))}
              </datalist>
            </label>
            <button
              className="btn ghost sm"
              onClick={() => {
                clearKey();
                refreshKey();
              }}
            >
              disconnect
            </button>
          </>
        ) : (
          <>
            <span className="byok-cta">
              To ask, connect OpenRouter and pick any model. Your key stays in your browser, and ModelMap never sees it.
            </span>
            <button className="btn sm" onClick={() => startConnect()}>
              Connect OpenRouter
            </button>
          </>
        )}
      </div>

      <div className="ask-box">
        <input
          value={q}
          placeholder="describe what you have and what you want…"
          aria-label="Your question"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run(q)}
        />
        <button className="btn" disabled={loading || !q.trim()} onClick={() => run(q)}>
          {loading ? "Thinking…" : "Ask"}
        </button>
      </div>
      <div className="examples">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            onClick={() => {
              setQ(ex);
              run(ex);
            }}
          >
            {ex}
          </button>
        ))}
      </div>

      {loading && (
        <div className="answer thinking" role="status" style={{ marginTop: 22 }}>
          <span className="pulse" />
          Working on it…
        </div>
      )}
      {err && (
        <div className="answer" role="alert" style={{ marginTop: 22, borderColor: "#4a2f33" }}>
          <div className="lead" style={{ color: "var(--bad)" }}>No answer</div>
          {err}
        </div>
      )}
      {resp && !loading && (
        <>
          {resp.answer && (
            <div className="answer">
              <div className="lead">Answer</div>
              {resp.answer}
            </div>
          )}
          <ResultView result={resp.triage} wrong={resp.wrong_tool} />
        </>
      )}
    </div>
  );
}

/* ---------- atlas browse (the class map laid open) ---------- */
function Atlas() {
  const [q, setQ] = useState("");
  const norm = (s: string) => s.toLowerCase().replace(/[-_ ]/g, "");
  const nq = norm(q);
  const byClass = useMemo(() => {
    const m: Record<string, typeof ALL_CARDS> = {};
    for (const c of ALL_CARDS) {
      const hay = norm(
        [c.id, c.name, c.model_class, c.plain_language_summary, (c.aliases || []).join(" ")].join(" ")
      );
      if (nq && !hay.includes(nq)) continue;
      (m[c.model_class] ||= []).push(c);
    }
    return m;
  }, [nq]);
  const classOrder = Object.keys(CLASSES).filter((c) => byClass[c]?.length);

  return (
    <div>
      <h1 className="hp">Browse models</h1>
      <input
        className="search"
        value={q}
        placeholder="filter by name, id, class, or summary…"
        aria-label="Filter models"
        onChange={(e) => setQ(e.target.value)}
      />
      {classOrder.length === 0 && <p className="empty">No models match. Try another word.</p>}
      {classOrder.map((cid) => (
        <div className="cls-group" key={cid} style={cvar(classColor(cid))}>
          <h2>
            <span className="d" />
            {CLASSES[cid].label}
            <span className="gid">{cid}</span>
          </h2>
          <p className="gdoes">{(CLASSES[cid].what_it_actually_does || CLASSES[cid].plain || "").trim()}</p>
          <div className="bcards">
            {byClass[cid]
              .slice()
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((c) => (
                <div className="bcard" key={c.id}>
                  <div className="bt">
                    <b>{c.name}</b>
                    <span className="bid">{c.id}</span>
                    {["unclear", "restricted", "prohibited"].includes(c.commercial_use_status || "") && (
                      <span className="badge unrev">commercial: {c.commercial_use_status}</span>
                    )}
                  </div>
                  <p>{(c.plain_language_summary || "").trim()}</p>
                  {c.wrong_tool_warning && <div className="wt">⚠ {c.wrong_tool_warning.trim()}</div>}
                  {(c.paper_url || c.repo_url || c.hf_url) && (
                    <div className="links">
                      {c.paper_url && (
                        <a href={c.paper_url} target="_blank" rel="noopener noreferrer">
                          paper
                        </a>
                      )}
                      {c.repo_url && (
                        <a href={c.repo_url} target="_blank" rel="noopener noreferrer">
                          repo
                        </a>
                      )}
                      {c.hf_url && (
                        <a href={c.hf_url} target="_blank" rel="noopener noreferrer">
                          hf
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      ))}
      <p className="caveat">
        Wrong-tool warnings and licenses flagged unreviewed are not verified. Research-use only.
      </p>
    </div>
  );
}
