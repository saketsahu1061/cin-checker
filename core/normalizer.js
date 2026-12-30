const INVISIBLE_CHARS_RE = /[\u00A0\u200B-\u200D\uFEFF]/g;
const HEADER_TOKENS = new Set([
  "CIN",
  "LLPIN",
  "CIN/LLPIN",
  "CIN / LLPIN",
  "CORPORATE IDENTITY NUMBER",
  "COMPANY ID",
  "REGISTRATION NUMBER"
]);

// Matches a standalone 21-char CIN-like token or 8-char LLPIN-like token inside a messy row
const EXTRACT_TOKEN_RE = /\b([A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}|[A-Z]{3}-\d{4})\b/;

function cleanCell(str) {
  return str
    .replace(INVISIBLE_CHARS_RE, " ")
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .trim()
    .toUpperCase();
}

/**
 * Splits raw pasted text into normalized line objects, preserving 1-based line numbers.
 */
export function normalizeLines(rawText, { extractMessy = false } = {}) {
  if (!rawText || typeof rawText !== "string") return [];

  const rawLines = rawText.replace(/\r\n?/g, "\n").split("\n");
  const results = [];

  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const trimmed = raw.replace(INVISIBLE_CHARS_RE, " ").trim();
    if (!trimmed) continue;

    const cleaned = cleanCell(trimmed);
    const line = { lineNumber: i + 1, raw, value: cleaned, isHeader: false, multiColumn: false };

    if (HEADER_TOKENS.has(cleaned)) {
      results.push({ ...line, isHeader: true });
      continue;
    }

    if (extractMessy) {
      const match = cleaned.match(EXTRACT_TOKEN_RE);
      if (match && match[1] !== cleaned) {
        results.push({ ...line, value: match[1], extracted: true });
        continue;
      }
    }

    results.push({ ...line, multiColumn: /[\t,]/.test(trimmed) });
  }

  return results;
}