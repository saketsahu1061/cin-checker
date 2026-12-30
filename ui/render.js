function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderCodeWithSpans(input, errorSpans = []) {
  if (input.length > 26) {
    const safe = escapeHtml(input);
    return `<span class="mono-code mono-clamped" title="${safe}">${safe}</span>` +
      `<button type="button" class="expand-btn" data-expand="true">Show</button>`;
  }

  if (!errorSpans.length) {
    return `<span class="mono-code">${escapeHtml(input)}</span>`;
  }

  const sorted = [...errorSpans].sort((a, b) => a[0] - b[0]);
  let html = "";
  let cursor = 0;

  for (const [start, end] of sorted) {
    if (start > cursor) html += escapeHtml(input.slice(cursor, start));
    html += `<span class="err-span">${escapeHtml(input.slice(start, end))}</span>`;
    cursor = Math.max(cursor, end);
  }
  if (cursor < input.length) html += escapeHtml(input.slice(cursor));

  return `<span class="mono-code">${html}</span>`;
}

function renderBadge(status) {
  if (status === "valid") return `<span class="badge badge-valid">✓ Structurally Valid</span>`;
  if (status === "warning") return `<span class="badge badge-warning">⚠ Valid (Warning)</span>`;
  return `<span class="badge badge-invalid">✕ Invalid</span>`;
}

function renderMessages(errors, warnings) {
  let html = "";
  if (errors.length) {
    html += `<ul class="msg-list err">${errors.map((e) => `<li>${escapeHtml(e)}</li>`).join("")}</ul>`;
  }
  if (warnings.length) {
    html += `<ul class="msg-list warn">${warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}</ul>`;
  }
  return html;
}

export function renderResults(pageItems, { tableBody, cardList }) {
  const tableRows = [];
  const cards = [];

  for (const r of pageItems) {
    const codeHtml = renderCodeWithSpans(r.input, r.errorSpans);
    const badgeHtml = renderBadge(r.status);
    const msgHtml = renderMessages(r.errors, r.warnings);

    // Desktop table row
    tableRows.push(`
      <tr>
        <td>${r.lineNumber}</td>
        <td>${codeHtml}</td>
        <td>${badgeHtml}${msgHtml}</td>
        <td>${escapeHtml(r.entity)}</td>
        <td>${escapeHtml(r.listed)}</td>
        <td>${escapeHtml(r.state)}</td>
        <td>${escapeHtml(r.year)}</td>
        <td>${escapeHtml(r.companyType)}</td>
      </tr>
    `);

    // Mobile / tablet card (omit metadata grid if unparseable)
    const hasMetadata = r.entity !== "—";
    const metaGrid = hasMetadata
      ? `<dl class="card-grid">
          <div><dt>Entity</dt><dd>${escapeHtml(r.entity)}</dd></div>
          <div><dt>Listed</dt><dd>${escapeHtml(r.listed)}</dd></div>
          <div><dt>State / ROC</dt><dd>${escapeHtml(r.state)}</dd></div>
          <div><dt>Year</dt><dd>${escapeHtml(r.year)}</dd></div>
          <div><dt>Company Type</dt><dd>${escapeHtml(r.companyType)}</dd></div>
        </dl>`
      : "";

    cards.push(`
      <article class="result-card">
        <div class="card-header">
          <div><span class="card-line">#${r.lineNumber}</span>${codeHtml}</div>
          ${badgeHtml}
        </div>
        ${msgHtml}
        ${metaGrid}
      </article>
    `);
  }

  tableBody.innerHTML = tableRows.join("");
  cardList.innerHTML = cards.join("");
}