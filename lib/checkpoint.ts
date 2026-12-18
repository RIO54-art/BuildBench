// =============================================================================
// CHECKPOINT GRADING — compares a typed short answer with the accepted answers
// declared in data/curriculum.ts. Units, case and spacing are ignored, and
// numeric answers accept a small rounding tolerance so 2.5 and 2.50 both pass.
// =============================================================================

/** Numeric answers may miss the target by this fraction and still count. */
const RELATIVE_TOLERANCE = 0.02;

/** Absolute floor so small answers rounded to the same place still match. */
const ABSOLUTE_TOLERANCE = 0.005;

const LEADING_NUMBER = /^-?(?:\d+(?:\.\d+)?|\.\d+)/;

export function normaliseAnswer(value: string): string {
  return value
    .toLowerCase()
    .replace(/[µμ]/g, "u")
    .replace(/[Ωω]/g, "ohm")
    .replace(/[−–]/g, "-")
    .replace(/²/g, "2")
    .replace(/\s+/g, "")
    .replace(/(?<=[a-z])-(?=[a-z])/g, "")
    .replace(/[.,;:!?'"°]+$/g, "")
    .trim();
}

function leadingNumber(value: string): number | null {
  const match = value.match(LEADING_NUMBER);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * True when `input` matches any accepted answer.
 *
 * - Exact match after normalisation ("LOW", "low", "Low." all match "low").
 * - A purely numeric accepted answer also matches any input that starts with a
 *   number within tolerance, so "2.5", "2.50 v" and "2.5 volts" are equal.
 */
export function checkAnswer(input: string, accepts: string[]): boolean {
  const typed = normaliseAnswer(input);
  if (!typed) return false;

  return accepts.some((accepted) => {
    const expected = normaliseAnswer(accepted);
    if (!expected) return false;
    if (typed === expected) return true;
    if (!/^-?\d*\.?\d+$/.test(expected)) return false;

    const want = Number(expected);
    const got = leadingNumber(typed);
    if (got === null) return false;

    const margin = Math.max(Math.abs(want) * RELATIVE_TOLERANCE, ABSOLUTE_TOLERANCE);
    return Math.abs(got - want) <= margin;
  });
}
