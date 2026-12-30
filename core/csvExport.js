const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Escapes a single CSV cell per RFC 4180 and neutralizes Excel/Sheets formula injection.
 */
export function escapeCsvCell(value) {
  let str = value == null ? "" : String(value);
  if (FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Converts an array of validation result objects into a formula-safe CSV string.
 */
export function toCsv(results) {
  const headers = [
    "Line",
    "Input",
    "Status",
    "Errors / Warnings",
    "Entity",
    "Listed",
    "State / ROC",
    "Year",
    "Company Type"
  ];

  const rows = results.map((r) => {
    const statusLabel =
      r.status === "valid"
        ? "Structurally Valid"
        : r.status === "warning"
          ? "Valid (Warning)"
          : "Invalid";
    const messages = [...r.errors, ...r.warnings].join("; ");

    return [
      r.lineNumber,
      r.input,
      statusLabel,
      messages,
      r.entity,
      r.listed,
      r.state,
      r.year,
      r.companyType
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");
}