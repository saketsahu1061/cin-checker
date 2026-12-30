import test from "node:test";
import assert from "node:assert/strict";
import { validateBatch, validateEntry } from "../core/validator.js";
import { normalizeLines } from "../core/normalizer.js";
import { escapeCsvCell, toCsv } from "../core/csvExport.js";

test("Real MCA-registered CINs validate accurately", () => {
  const input = [
    "L17110MH1973PLC019786", // Reliance Industries
    "L85110KA1981PLC013115", // Infosys
    "L93030DL2010PLC198141", // Eternal (ex-Zomato)
    "U40101OR2005PLC036808", // Facor Power (legacy OR)
    "U27100MH2013PTC250979"  // Mahindra Auto Steel
  ].join("\n");

  const results = validateBatch(input, { currentYear: 2026 });
  assert.equal(results.length, 5);
  for (const r of results) {
    assert.equal(r.status, "valid", `Expected valid for ${r.input}, got ${r.errors.join("; ")}`);
    assert.equal(r.entity, "Company");
  }

  assert.equal(results[0].listed, "Listed");
  assert.equal(results[0].state, "Maharashtra");
  assert.equal(results[0].year, "1973");
  assert.equal(results[0].companyType, "Public Limited Company");

  assert.match(results[3].state, /Odisha.*Legacy/);
  assert.equal(results[4].companyType, "Private Limited Company");
});

test("Feb 2026 ROC jurisdiction codes are accepted", () => {
  const results = validateBatch("U62011DC2026PTC000123\nU62011MR2026PTC000456", { currentYear: 2026 });
  assert.equal(results[0].status, "valid");
  assert.match(results[0].state, /Delhi-II/);
  assert.equal(results[1].status, "valid");
  assert.match(results[1].state, /Mumbai-II/);
});

test("Valid LLPIN returns Not applicable for Listed and Not encoded for metadata", () => {
  const [res] = validateBatch("AAA-1234");
  assert.equal(res.status, "valid");
  assert.equal(res.entity, "LLP");
  assert.equal(res.listed, "Not applicable");
  assert.equal(res.state, "Not encoded in LLPIN");
  assert.equal(res.year, "Not encoded in LLPIN");
  assert.equal(res.companyType, "Not encoded in LLPIN");
});

test("Multi-error CIN reports every failing segment and still decodes valid ones", () => {
  const [res] = validateBatch("L17110ZZ2099XYZ000000", { currentYear: 2026 });
  assert.equal(res.status, "invalid");
  assert.equal(res.listed, "Listed"); // valid segment still decoded
  assert.equal(res.errors.length, 4);
  assert.equal(res.errorSpans.length, 4);
});

test("Cross-field warning triggers for Listed + Private Limited (L + PTC)", () => {
  const [res] = validateBatch("L27100MH2013PTC250979", { currentYear: 2026 });
  assert.equal(res.status, "warning");
  assert.equal(res.errors.length, 0);
  assert.equal(res.warnings.length, 1);
});

test("Messy Excel pastes: BOM, NBSP, headers, and multi-column extraction", () => {
  const messy = "\uFEFFCIN\r\n\"L17110MH1973PLC019786\"\u00A0\r\nReliance\tL17110MH1973PLC019786\r\nAAA1234";

  const strict = validateBatch(messy, { extractMessy: false, currentYear: 2026 });
  assert.equal(strict[0].status, "invalid"); // Header detected
  assert.equal(strict[1].status, "valid");   // Quotes + NBSP stripped
  assert.equal(strict[2].status, "invalid"); // Multi-column flagged
  assert.match(strict[3].errors[0], /Missing hyphen/);

  const extracted = validateBatch(messy, { extractMessy: true, currentYear: 2026 });
  assert.equal(extracted[2].status, "valid");
  assert.equal(extracted[2].input, "L17110MH1973PLC019786");
});

test("CSV export neutralizes formula injection", () => {
  assert.equal(escapeCsvCell("=SUM(A1:A2)"), `"'=SUM(A1:A2)"`);
  assert.equal(escapeCsvCell("+cmd|' /C calc'!A0"), `"'+cmd|' /C calc'!A0"`);
  assert.equal(escapeCsvCell("-1+1"), `"'-1+1"`);
  assert.equal(escapeCsvCell("@HYPERLINK"), `"'@HYPERLINK"`);

  const results = validateBatch("=CMD()\nL17110MH1973PLC019786", { currentYear: 2026 });
  const csv = toCsv(results);
  assert.match(csv, /"'=CMD\(\)"/);
});

test('hyphenated CIN is reported as a CIN, not an LLPIN', () => {
  const [entry] = normalizeLines('L17110-MH-1973-PLC-019786');
  const result = validateEntry(entry);
  assert.equal(result.entity, 'Company');
  assert.match(result.errors[0], /hyphens or spaces/);
});

test("Extraction works on space-separated and numbered rows", () => {
  const rows = "Reliance Industries L17110MH1973PLC019786\n1. L17110MH1973PLC019786";
  for (const line of normalizeLines(rows, { extractMessy: true })) {
    assert.equal(line.value, "L17110MH1973PLC019786");
    assert.equal(line.extracted, true);
  }
});