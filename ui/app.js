import { normalizeLines } from "../core/normalizer.js";
import { validateEntry } from "../core/validator.js";
import { toCsv } from "../core/csvExport.js";
import { renderResults } from "./render.js";

const MAX_LINES = 50000;
const CHUNK_SIZE = 2000;
const PAGE_SIZE = 100;

const EXAMPLES = [
  "L17110MH1973PLC019786",
  "U40101OR2005PLC036808",
  "AAA-1234",
  "L27100MH2013PTC250979",
  "L17110ZZ2099XYZ000000"
].join("\n");

const el = {
  input: document.getElementById("id-input"),
  btnCheck: document.getElementById("btn-check"),
  btnExamples: document.getElementById("btn-examples"),
  btnClear: document.getElementById("btn-clear"),
  toggleExtract: document.getElementById("toggle-extract"),
  hint: document.getElementById("input-hint"),
  progressWrap: document.getElementById("progress-wrap"),
  progressBar: document.getElementById("progress-bar"),
  emptyState: document.getElementById("empty-state"),
  resultsSection: document.getElementById("results-section"),
  tableBody: document.getElementById("table-body"),
  cardList: document.getElementById("card-list"),
  tabs: document.querySelectorAll(".tab"),
  counts: {
    all: document.getElementById("count-all"),
    valid: document.getElementById("count-valid"),
    warning: document.getElementById("count-warning"),
    invalid: document.getElementById("count-invalid")
  },
  btnExport: document.getElementById("btn-export"),
  pagination: document.getElementById("pagination"),
  btnPrev: document.getElementById("btn-prev"),
  btnNext: document.getElementById("btn-next"),
  pageInfo: document.getElementById("page-info")
};

let allResults = [];
let activeFilter = "all";
let currentPage = 1;
let activeJobId = 0;

function getFilteredResults() {
  if (activeFilter === "all") return allResults;
  return allResults.filter((r) => r.status === activeFilter);
}

function updateCounts() {
  let valid = 0, warning = 0, invalid = 0;
  for (const r of allResults) {
    if (r.status === "valid") valid++;
    else if (r.status === "warning") warning++;
    else invalid++;
  }
  el.counts.all.textContent = allResults.length;
  el.counts.valid.textContent = valid;
  el.counts.warning.textContent = warning;
  el.counts.invalid.textContent = invalid;
}

function renderCurrentPage() {
  const filtered = getFilteredResults();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * PAGE_SIZE;
  const slice = filtered.slice(start, start + PAGE_SIZE);

  renderResults(slice, { tableBody: el.tableBody, cardList: el.cardList });

  el.pagination.hidden = filtered.length <= PAGE_SIZE;
  el.pageInfo.textContent = `Page ${currentPage} of ${totalPages} (${filtered.length.toLocaleString()} shown)`;
  el.btnPrev.disabled = currentPage <= 1;
  el.btnNext.disabled = currentPage >= totalPages;
  el.btnExport.disabled = filtered.length === 0;
}

function runValidation(rawText) {
  const jobId = ++activeJobId;
  const entries = normalizeLines(rawText, { extractMessy: el.toggleExtract.checked });

  if (entries.length === 0) {
    allResults = [];
    el.emptyState.hidden = false;
    el.resultsSection.hidden = true;
    el.progressWrap.hidden = true;
    return;
  }

  let capped = false;
  let workingEntries = entries;
  if (entries.length > MAX_LINES) {
    workingEntries = entries.slice(0, MAX_LINES);
    capped = true;
  }

  const currentYear = new Date().getFullYear();

  // Synchronous path for < 10,000 lines
  if (workingEntries.length < 10000) {
    allResults = workingEntries.map((e) => validateEntry(e, currentYear));
    finishJob(capped);
    return;
  }

  // Non-blocking chunked path for 10,000–50,000 lines
  allResults = new Array(workingEntries.length);
  el.progressWrap.hidden = false;
  el.progressBar.style.width = "0%";
  let idx = 0;

  function step() {
    if (jobId !== activeJobId) return;
    const end = Math.min(idx + CHUNK_SIZE, workingEntries.length);
    for (; idx < end; idx++) {
      allResults[idx] = validateEntry(workingEntries[idx], currentYear);
    }
    el.progressBar.style.width = `${Math.round((idx / workingEntries.length) * 100)}%`;

    if (idx < workingEntries.length) {
      requestAnimationFrame(step);
    } else {
      el.progressWrap.hidden = true;
      finishJob(capped);
    }
  }
  requestAnimationFrame(step);
}

function finishJob(capped) {
  el.emptyState.hidden = true;
  el.resultsSection.hidden = false;
  currentPage = 1;
  updateCounts();
  renderCurrentPage();
  el.hint.textContent = capped
    ? `Input exceeded ${MAX_LINES.toLocaleString()} lines; validated the first ${MAX_LINES.toLocaleString()} lines.`
    : "";
}

// Explicit check mode: show line count on input, validate only when Check is clicked
el.input.addEventListener("input", () => {
  const raw = el.input.value;
  if (!raw.trim()) {
    el.hint.textContent = "";
    runValidation("");
    return;
  }
  const lineCount = raw.split(/\r?\n/).filter((l) => l.trim()).length;
  el.hint.textContent = `${lineCount.toLocaleString()} line${lineCount === 1 ? "" : "s"} ready — click Check to validate.`;
});

el.toggleExtract.addEventListener("change", () => {
  if (el.input.value.trim() && allResults.length > 0) {
    runValidation(el.input.value);
  }
});

el.btnCheck.addEventListener("click", () => {
  if (!el.input.value.trim()) {
    el.hint.textContent = "Paste at least one CIN or LLPIN first.";
    el.input.focus();
    return;
  }
  runValidation(el.input.value);
});

el.btnExamples.addEventListener("click", () => {
  el.input.value = EXAMPLES;
  runValidation(EXAMPLES);
});

el.btnClear.addEventListener("click", () => {
  el.input.value = "";
  el.hint.textContent = "";
  runValidation("");
  el.input.focus();
});

el.tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    activeFilter = tab.dataset.filter;
    el.tabs.forEach((t) => {
      const isSelected = t === tab;
      t.classList.toggle("active", isSelected);
      t.setAttribute("aria-selected", String(isSelected));
    });
    currentPage = 1;
    renderCurrentPage();
  });
});

el.btnPrev.addEventListener("click", () => {
  if (currentPage > 1) { currentPage--; renderCurrentPage(); }
});

el.btnNext.addEventListener("click", () => {
  currentPage++;
  renderCurrentPage();
});

// Expand/collapse long malformed lines
document.addEventListener("click", (e) => {
  if (!e.target.matches("[data-expand]")) return;
  const span = e.target.previousElementSibling;
  const isClamped = span.classList.toggle("mono-clamped");
  e.target.textContent = isClamped ? "Show" : "Hide";
});

// Formula-safe CSV export of all filtered results
el.btnExport.addEventListener("click", () => {
  const filtered = getFilteredResults();
  if (!filtered.length) return;
  const csv = toCsv(filtered);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cin-llpin-results-${activeFilter}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});