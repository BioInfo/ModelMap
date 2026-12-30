// One place that turns a ShareState into a render-ready verdict summary. Both the page
// metadata (OG/Twitter text) and the OG image route call this, so the unfurl text and the
// unfurl picture can never disagree — and both run the SAME deterministic engine the app
// runs, so a shared link can't show a verdict the app wouldn't.
import { triage, wrongToolCheck, classLabel, classDoes } from "@/lib/engine";
import { humanize } from "@/lib/display";
import type { ShareState } from "@/lib/share";

export type VerdictSummary = {
  // the dominant payload: a category mismatch if one fired, else the recommended class
  kind: "mismatch" | "class" | "none";
  // mismatch fields
  tool?: string;
  fromClass?: string; // class id the user reached for
  toClass?: string | null; // class id the task needs
  // class-recommendation fields
  recClass?: string | null; // class id
  // shared
  taskLine: string; // "a FASTA sequence -> expression prediction"
  title: string; // page <title> / og:title
  description: string; // og:description
};

const arrow = " → "; // a real right-arrow, used the same way in the app

function taskLine(s: ShareState): string {
  const have = s.have.map(humanize);
  const want = s.want.map(humanize);
  const left = have.length ? have.join(", ") : "any input";
  const right = want.length ? want.join(", ") : "a result";
  return `${left}${arrow}${right}`;
}

export function summarize(s: ShareState): VerdictSummary {
  const tl = taskLine(s);
  const t = triage(s.have, s.want, s.organism || null, s.commercial);
  const wrong =
    s.tools.length && (s.have.length || s.want.length)
      ? wrongToolCheck(s.tools, s.have, s.want)
      : null;

  // a fired mismatch is the signature artifact — lead with it.
  const mismatch = wrong?.mismatches?.[0];
  if (mismatch) {
    const need = t?.recommended_class || null;
    return {
      kind: "mismatch",
      tool: mismatch.tool,
      fromClass: mismatch.tool_class,
      toClass: need,
      taskLine: tl,
      title: `${mismatch.tool} is the wrong tool for this task | ModelMap`,
      description: `${mismatch.tool} is a ${classLabel(mismatch.tool_class)}. This task needs a ${
        need ? classLabel(need) : "different method class"
      }. Check your own task on ModelMap.`,
    };
  }

  if (t?.recommended_class) {
    return {
      kind: "class",
      recClass: t.recommended_class,
      taskLine: tl,
      title: `${t.recommended_class_label} for this task | ModelMap`,
      description: `For ${tl}, the class to use is ${t.recommended_class_label}: ${classDoes(
        t.recommended_class
      )} Research-use only.`,
    };
  }

  return {
    kind: "none",
    taskLine: tl,
    title: "ModelMap: find a genomic AI model",
    description:
      "Say what data you have and what you want to get from it. ModelMap tells you which class of genomic model fits, warns you about the wrong tool, and lists models to try. Research-use only.",
  };
}
