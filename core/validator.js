import { MCA_STATE_CODES, MCA_COMPANY_TYPES } from "../data/mcaCodes.js";
import { normalizeLines } from "./normalizer.js";

const MIN_INCORP_YEAR = 1850;
const LLPIN_RE = /^[A-Z]{3}-\d{4}$/;

function validateLLPIN(value) {
  const errors = [];
  const errorSpans = [];

  if (LLPIN_RE.test(value)) {
    return {
      status: "valid",
      entity: "LLP",
      listed: "Not applicable",
      state: "Not encoded in LLPIN",
      year: "Not encoded in LLPIN",
      companyType: "Not encoded in LLPIN",
      errors,
      warnings: [],
      errorSpans
    };
  }

  if (/^[A-Z]{3}\d{4}$/.test(value)) {
    errors.push("Missing hyphen in LLPIN (expected format AAA-1234)");
  } else {
    const parts = value.split("-");
    if (parts.length !== 2) {
      errors.push(`Invalid LLPIN format (expected 3 letters, hyphen, 4 digits like AAA-1234)`);
    } else {
      const [prefix, suffix] = parts;
      if (!/^[A-Z]{3}$/.test(prefix)) {
        errors.push(`LLPIN prefix '${prefix}' must be 3 uppercase letters`);
        errorSpans.push([0, prefix.length]);
      }
      if (!/^\d{4}$/.test(suffix)) {
        errors.push(`LLPIN suffix '${suffix}' must be 4 numeric digits`);
        errorSpans.push([prefix.length + 1, value.length]);
      }
    }
  }

  return {
    status: "invalid",
    entity: "LLP",
    listed: "—",
    state: "—",
    year: "—",
    companyType: "—",
    errors,
    warnings: [],
    errorSpans
  };
}

function validateCIN(value, currentYear) {
  const errors = [];
  const warnings = [];
  const errorSpans = [];

  const listingChar = value.slice(0, 1);
  const nicCode = value.slice(1, 6);
  const stateCode = value.slice(6, 8);
  const yearStr = value.slice(8, 12);
  const typeCode = value.slice(12, 15);
  const regNo = value.slice(15, 21);

  // 1. Listing status (Pos 1)
  let listed = "—";
  if (listingChar === "L") listed = "Listed";
  else if (listingChar === "U") listed = "Unlisted";
  else {
    errors.push(`Pos 1 ('${listingChar}'): must be L (Listed) or U (Unlisted)`);
    errorSpans.push([0, 1]);
  }

  // 2. NIC Industry Code (Pos 2–6)
  if (!/^\d{5}$/.test(nicCode) || nicCode === "00000") {
    errors.push(`Pos 2–6 ('${nicCode}'): must be a 5-digit numeric NIC code (not 00000)`);
    errorSpans.push([1, 6]);
  }

  // 3. State / ROC Code (Pos 7–8)
  let state = "—";
  const stateEntry = MCA_STATE_CODES[stateCode];
  if (stateEntry) {
    state = stateEntry.note ? `${stateEntry.state} (${stateEntry.note})` : stateEntry.state;
  } else {
    errors.push(`Pos 7–8 ('${stateCode}'): unknown MCA state/ROC code`);
    errorSpans.push([6, 8]);
  }

  // 4. Year of Incorporation (Pos 9–12)
  let year = "—";
  if (/^\d{4}$/.test(yearStr)) {
    const y = Number(yearStr);
    if (y >= MIN_INCORP_YEAR && y <= currentYear) {
      year = yearStr;
    } else {
      errors.push(`Pos 9–12 ('${yearStr}'): year must be between ${MIN_INCORP_YEAR} and ${currentYear}`);
      errorSpans.push([8, 12]);
    }
  } else {
    errors.push(`Pos 9–12 ('${yearStr}'): must be a 4-digit incorporation year`);
    errorSpans.push([8, 12]);
  }

  // 5. Company Type (Pos 13–15)
  let companyType = "—";
  if (MCA_COMPANY_TYPES[typeCode]) {
    companyType = MCA_COMPANY_TYPES[typeCode];
  } else {
    errors.push(`Pos 13–15 ('${typeCode}'): unknown MCA company type code`);
    errorSpans.push([12, 15]);
  }

  // 6. ROC Registration Number (Pos 16–21)
  if (!/^\d{6}$/.test(regNo) || regNo === "000000") {
    errors.push(`Pos 16–21 ('${regNo}'): must be a 6-digit registration number (not 000000)`);
    errorSpans.push([15, 21]);
  }

  // Cross-field sanity warning (non-blocking)
  if (errors.length === 0 && listingChar === "L" && (typeCode === "PTC" || typeCode === "OPC")) {
    warnings.push(
      `Unusual combination: 'L' (Listed) with '${typeCode}'. Equity listing is restricted to public companies; verify if debt-listed or a typo.`
    );
  }

  const status = errors.length > 0 ? "invalid" : warnings.length > 0 ? "warning" : "valid";

  return {
    status,
    entity: "Company",
    listed,
    state,
    year,
    companyType,
    errors,
    warnings,
    errorSpans
  };
}

export function validateEntry(entry, currentYear = new Date().getFullYear()) {
  const base = {
    lineNumber: entry.lineNumber,
    input: entry.value,
    raw: entry.raw
  };

  if (entry.isHeader) {
    return {
      ...base,
      status: "invalid",
      entity: "—",
      listed: "—",
      state: "—",
      year: "—",
      companyType: "—",
      errors: [`Header row detected ('${entry.value}') — remove header before validating`],
      warnings: [],
      errorSpans: []
    };
  }

  if (entry.multiColumn) {
    return {
      ...base,
      status: "invalid",
      entity: "—",
      listed: "—",
      state: "—",
      year: "—",
      companyType: "—",
      errors: ["Multiple columns detected (tab or comma); paste one ID per line or enable messy-row extraction"],
      warnings: [],
      errorSpans: []
    };
  }

  const val = entry.value;

  // Catch hyphenated CINs (e.g., L17110-MH-1973-PLC-019786)
  if (val.includes("-") && val.replace(/-/g, "").length === 21) {
    return {
      ...base,
      status: "invalid",
      entity: "Company",
      listed: "—",
      state: "—",
      year: "—",
      companyType: "—",
      errors: ["CINs must not contain hyphens (remove '-' to form a 21-character CIN)"],
      warnings: [],
      errorSpans: []
    };
  }

  // Route to LLPIN only when length is close to 7–8 chars
  if (val.length === 7 || val.length === 8 || (val.includes("-") && val.length <= 10)) {
    return { ...base, ...validateLLPIN(val) };
  }

  // Route to CIN if length is 21
  if (val.length === 21) {
    return { ...base, ...validateCIN(val, currentYear) };
  }

  // Length-first guard for all other malformed inputs
  const errors = [`Length is ${val.length}; expected 21-char CIN or 8-char LLPIN (AAA-1234)`];
  if (/\s/.test(val)) errors.push("Contains internal spaces");
  if (/[^A-Z0-9-]/.test(val)) errors.push("Contains invalid special characters");

  return {
    ...base,
    status: "invalid",
    entity: "—",
    listed: "—",
    state: "—",
    year: "—",
    companyType: "—",
    errors,
    warnings: [],
    errorSpans: []
  };
}

export function validateBatch(rawText, options = {}) {
  const { extractMessy = false, currentYear = new Date().getFullYear() } = options;
  const entries = normalizeLines(rawText, { extractMessy });
  return entries.map((entry) => validateEntry(entry, currentYear));
}