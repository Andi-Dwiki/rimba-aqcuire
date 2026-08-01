/**
 * Shapes for the rulebook reference screen. The prose itself is translated and
 * lives in /messages under `rules.sections` and `rules.terms.items`.
 */

export interface RuleBlock {
  heading?: string;
  body?: string;
  bullets?: string[];
  numbered?: string[];
  callout?: { tone: "info" | "warn"; text: string };
}

export interface RuleSection {
  id: string;
  title: string;
  kicker: string;
  blocks: RuleBlock[];
}

export interface GameTerm {
  term: string;
  definition: string;
}
