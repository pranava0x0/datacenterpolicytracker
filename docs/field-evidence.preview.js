// Generated from field-evidence.js by tools/build_preview.py.
window.__FIELD_EVIDENCE__ = (() => {
const FIELD_EVIDENCE_STATUS_LABELS = Object.freeze({
  supported: "Supported by cited source",
  unverified: "Unverified",
});

const FIELD_EVIDENCE_BASIS_LABELS = Object.freeze({
  source_review: "Source reviewed",
  text_match: "Automatic text match",
  number_match: "Automatic number match",
  unreadable: "Source unreadable",
  unmatched: "No match found",
});

const FIELD_EVIDENCE_EXPORT_HEADERS = Object.freeze([
  "dataset", "collection",
  "record_id", "record_name", "company_slug", "statement_aliases", "related_site_ids", "field_path", "value", "value_as_stated",
  "status", "basis", "scope", "unit", "source_unit", "currency",
  "job_category", "as_of", "event_date", "checked_at", "limitation",
  "source_url", "source_title", "source_quote", "source_published_at",
]);

const EVIDENCE_LABELS = Object.freeze([
  ["value", "Recorded value"], ["value_as_stated", "Source wording"], ["status", "Review status"], ["basis", "How checked"],
  ["scope", "Scope"], ["unit", "Recorded unit"], ["source_unit", "Source unit"],
  ["currency", "Currency"], ["job_category", "Job category"], ["as_of", "As of"],
  ["event_date", "Event date"], ["checked_at", "Checked on"],
]);

function humanizePath(path, record = {}) {
  if (path === "power_mw") return "Capacity (type unverified)";
  const term = /^key_terms\[(\d+)\]$/.exec(path);
  if (term) return `Key term ${Number(term[1]) + 1}`;
  const candidate = /^candidates\[(\d+)\]\.statements\[(\d+)\]\.statement$/.exec(path);
  if (candidate) return `${record.candidates?.[Number(candidate[1])]?.name || `Candidate ${Number(candidate[1]) + 1}`} · statement ${Number(candidate[2]) + 1}`;
  const prior = /^outgoing\.statements\[(\d+)\]\.statement$/.exec(path);
  if (prior) return `${record.outgoing?.name || "Outgoing officeholder"} · prior statement ${Number(prior[1]) + 1}`;
  if (path === "outgoing.evidence.statement") return `${record.outgoing?.name || "Outgoing officeholder"} · officeholder source`;
  if (path === "result.evidence.statement") return "Result source";
  if (path === "ballot_evidence.statement") return "Ballot wording";
  const context = /^context\[(\d+)\]\.verbatim$/.exec(path);
  if (context) return `Background quotation ${Number(context[1]) + 1}`;
  const label = String(path).replace(/^parameters\./, "").replace(/\.verbatim$/, "")
    .replaceAll("_", " ").replaceAll(".", " · ")
    .replace(/\b(usd|mw|mva|gpu|gpus|it)\b/gi, (unit) => unit.toUpperCase());
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function sortObject(value) {
  if (Array.isArray(value)) return value.map(sortObject);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortObject(value[key])]));
}

function stableValue(value) {
  if (value === null || value === undefined || value === "") return "Not stated";
  if (typeof value === "string") return value;
  if (typeof value !== "object") return String(value);
  return JSON.stringify(sortObject(value));
}

function fieldEntries(record) {
  const map = record?.field_evidence;
  if (!map || typeof map !== "object" || Array.isArray(map)) return [];
  return Object.keys(map).sort().map((path) => [path, map[path]]);
}

function appendText(parent, tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = value;
  parent.append(node);
  return node;
}

function safeURL(value) {
  try {
    const parsed = new URL(value);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
  } catch {
    return "";
  }
}

function displayValue(field, key) {
  if (key === "value" && typeof field?.value?.amount === "number") return field.value.amount.toLocaleString("en-US") + " " + field.value.currency + (field.value.as_stated ? " · " + field.value.as_stated : "");
  if (key === "value" && typeof field?.value === "number") return field.value.toLocaleString("en-US", {maximumFractionDigits: 10}) + (field.unit ? " " + field.unit : "");
  if (key === "status") return FIELD_EVIDENCE_STATUS_LABELS[field?.status] || "Not stated";
  if (key === "basis") return FIELD_EVIDENCE_BASIS_LABELS[field?.basis] || "Not stated";
  return stableValue(field?.[key]);
}

function renderFieldEvidence(record, { title = "Field sources" } = {}) {
  const details = document.createElement("details");
  details.className = "field-evidence";
  const summary = document.createElement("summary");
  summary.textContent = title;
  details.append(summary);
  const entries = fieldEntries(record);
  const unverified = entries.filter(([, item]) => item.status === "unverified").length;
  if (unverified) summary.textContent += ` · ${unverified} unverified ${unverified === 1 ? "field" : "fields"}`;
  if (!entries.length) {
    appendText(details, "p", "field-evidence-empty", "No field-level source review is recorded.");
    return details;
  }

  appendText(details, "p", "field-evidence-empty", "Reviews cover the listed fields only.");
  const list = document.createElement("div");
  list.className = "field-evidence-list";
  for (const [path, evidence] of entries) {
    const section = document.createElement("section");
    section.className = "field-evidence-item";
    appendText(section, "h3", "", humanizePath(path, record));
    const facts = document.createElement("dl");
    facts.className = "field-evidence-facts";
    for (const [key, label] of EVIDENCE_LABELS) {
      appendText(facts, "dt", "", label);
      appendText(facts, "dd", "", displayValue(evidence, key));
    }
    section.append(facts);
    if (evidence?.limitation) appendText(section, "p", "field-evidence-limitation", "Limitation: " + evidence.limitation);
    const sources = Array.isArray(evidence?.sources) ? evidence.sources : [];
    if (sources.length) {
      appendText(section, "h4", "", "Sources");
      const sourceList = document.createElement("ul");
      sourceList.className = "field-evidence-sources";
      for (const source of sources) {
        const item = document.createElement("li");
        const href = safeURL(source?.url);
        if (href) {
          const link = document.createElement("a");
          link.href = href;
          link.textContent = source.title || source.url;
          link.rel = "noopener noreferrer";
          item.append(link);
        } else appendText(item, "span", "", source?.title || "Source URL not stated");
        appendText(item, "p", "field-evidence-published", "Published: " + stableValue(source?.published_at));
        appendText(item, "blockquote", "field-evidence-quote", source?.quote || "Quote: Not stated");
        sourceList.append(item);
      }
      section.append(sourceList);
    } else appendText(section, "p", "field-evidence-empty", "Sources: Not stated");
    list.append(section);
  }
  if (record.statement) {
    appendText(details, "p", "field-evidence-identity", "Statement ID: " + record.id);
    if (record.aliases?.length) appendText(details, "p", "field-evidence-identity", "Earlier IDs: " + record.aliases.join(", "));
  }
  details.append(list);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "field-evidence-export";
  button.textContent = "Export field sources (CSV)";
  button.addEventListener("click", () => {
    const blob = new Blob([buildFieldEvidenceCSV([record])], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = (record?.id || "record") + "-field-sources.csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  details.append(button);
  return details;
}

function identityFor(record, supplied = {}) {
  const embedded = record?._fieldEvidenceIdentity || {};
  const titleFallback = record?.title || record?.jurisdiction || record?.tariff_name || record?.code || record?.slug || "";
  return {
    dataset: supplied.dataset ?? embedded.dataset ?? record?.dataset ?? "",
    collection: supplied.collection ?? embedded.collection ?? record?.collection ?? "",
    record_id: supplied.record_id ?? embedded.record_id ?? record?.id ?? record?.slug ?? record?.code ?? "",
    record_name: supplied.record_name ?? embedded.record_name ?? record?.name ?? titleFallback,
    company_slug: supplied.company_slug ?? embedded.company_slug ?? record?.company_slug ?? "",
    statement_aliases: record?.aliases?.length ? JSON.stringify(record.aliases) : "",
    related_site_ids: JSON.stringify(record?.project_ids || (record?.project_id ? [record.project_id] : [])),
  };
}

function fieldEvidenceRows(record, identity = {}) {
  const who = identityFor(record, identity);
  const rows = [];
  for (const [path, evidence] of fieldEntries(record)) {
    const sources = Array.isArray(evidence?.sources) && evidence.sources.length ? evidence.sources : [null];
    for (const source of sources) rows.push({
      ...who,
      field_path: path,
      value: stableValue(evidence?.value),
      value_as_stated: stableValue(evidence?.value_as_stated),
      status: FIELD_EVIDENCE_STATUS_LABELS[evidence?.status] || stableValue(evidence?.status),
      basis: FIELD_EVIDENCE_BASIS_LABELS[evidence?.basis] || stableValue(evidence?.basis),
      scope: stableValue(evidence?.scope),
      unit: stableValue(evidence?.unit),
      source_unit: stableValue(evidence?.source_unit),
      currency: stableValue(evidence?.currency),
      job_category: stableValue(evidence?.job_category),
      as_of: stableValue(evidence?.as_of),
      event_date: stableValue(evidence?.event_date),
      checked_at: stableValue(evidence?.checked_at),
      limitation: stableValue(evidence?.limitation),
      source_url: stableValue(source?.url),
      source_title: stableValue(source?.title),
      source_quote: stableValue(source?.quote),
      source_published_at: stableValue(source?.published_at),
    });
  }
  return rows;
}

function csvCell(value) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[\u0000-\u0020]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

function buildFieldEvidenceCSV(records) {
  const rows = [];
  for (const item of records || []) {
    const record = item?.record && typeof item.record === "object" ? item.record : item;
    rows.push(...fieldEvidenceRows(record, item?.record ? item.identity || {} : {}));
  }
  return [FIELD_EVIDENCE_EXPORT_HEADERS, ...rows.map((row) => FIELD_EVIDENCE_EXPORT_HEADERS.map((key) => row[key] ?? ""))]
    .map((row) => row.map(csvCell).join(",")).join("\r\n");
}

function escapeHTML(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function fieldEvidenceHTML(records) {
  const chunks = [];
  for (const item of records || []) {
    const record = item?.record && typeof item.record === "object" ? item.record : item;
    const identity = identityFor(record, item?.record ? item.identity || {} : {});
    const fields = fieldEntries(record);
    if (!fields.length) continue;
    const sections = fields.map(([path, evidence]) => {
      const facts = EVIDENCE_LABELS.map(([key, label]) => "<dt>" + escapeHTML(label) + "</dt><dd>" + escapeHTML(displayValue(evidence, key)) + "</dd>").join("");
      const limitation = evidence?.limitation ? "<p><strong>Limitation:</strong> " + escapeHTML(evidence.limitation) + "</p>" : "";
      const sources = (Array.isArray(evidence?.sources) ? evidence.sources : []).map((source) => {
        const href = safeURL(source?.url);
        const title = escapeHTML(source?.title || source?.url || "Source URL not stated");
        const link = href ? '<a href="' + escapeHTML(href) + '">' + title + "</a>" : title;
        const rawUrl = source?.url ? "<p>URL: " + escapeHTML(source.url) + "</p>" : "<p>URL: Not stated</p>";
        const date = "<p>Published: " + escapeHTML(stableValue(source?.published_at)) + "</p>";
        const quote = "<blockquote>" + escapeHTML(source?.quote || "Quote: Not stated") + "</blockquote>";
        return "<li>" + link + rawUrl + date + quote + "</li>";
      }).join("");
      return "<section><h3>" + escapeHTML(humanizePath(path, record)) + "</h3><dl>" + facts + "</dl>" + limitation +
        "<h4>Sources</h4>" + (sources ? "<ul>" + sources + "</ul>" : "<p>Not stated</p>") + "</section>";
    }).join("");
    chunks.push("<article><h2>" + escapeHTML(identity.record_name || identity.record_id || "Record") + "</h2><p>" +
      escapeHTML(identity.record_id) + "</p>" +
      (identity.statement_aliases ? "<p>Earlier IDs: " + escapeHTML(identity.statement_aliases) + "</p>" : "") +
      (identity.related_site_ids !== "[]" ? "<p>Related site IDs: " + escapeHTML(identity.related_site_ids) + "</p>" : "") + sections + "</article>");
  }
  return '<section class="field-evidence-appendix"><h1>Field sources</h1>' + chunks.join("") + "</section>";
}

function fieldEvidenceJSON(record) {
  const map = record?.field_evidence;
  if (!map || typeof map !== "object" || Array.isArray(map) || !Object.keys(map).length) return "";
  return JSON.stringify(sortObject(map), null, 2);
}

// Bound each canvas before rendering; long source ledgers exceed browser limits.
function buildPDFChunks(title, bodyHTML, records, width = 1040) {
  const host = document.createElement("div");
  host.style.cssText = `position:absolute;left:-100000px;top:0;width:${width}px;visibility:hidden;`;
  host.setAttribute("aria-hidden", "true");
  document.body.append(host);
  const blocks = [];
  const body = document.createElement("div");
  const site = document.querySelector('link[rel="canonical"]')?.href || location.href.split("#")[0];
  body.innerHTML = `<h1>${escapeHTML(title)}</h1><p>Exported: ${escapeHTML(new Date().toLocaleDateString())} · ${escapeHTML(site)}</p>${bodyHTML}`;
  blocks.push(...body.children);
  const appendix = document.createElement("div");
  appendix.innerHTML = fieldEvidenceHTML(records);
  for (const article of appendix.querySelectorAll("article")) {
    for (const field of article.querySelectorAll(":scope > section")) {
      const block = document.createElement("div");
      block.className = "pdf-source-scope";
      block.innerHTML = '<h2>Field sources</h2>';
      for (const heading of article.querySelectorAll(":scope > h2, :scope > p")) block.append(heading.cloneNode(true));
      block.append(field);
      blocks.push(block);
    }
  }
  const chunks = [];
  const createChunk = () => {
    const chunk = document.createElement("div");
    // PDF reading copies use a fixed light palette, regardless of the site theme.
    chunk.style.cssText = "font:12px Arial,sans-serif;line-height:1.35;overflow-wrap:anywhere;color:#111;background:#fff;";
    chunk.innerHTML = '<style>.pdf-source-scope dl{display:grid;grid-template-columns:110px minmax(0,1fr);gap:2px 10px;margin:6px 0}.pdf-source-scope dd{margin:0}.pdf-source-scope a{color:inherit}.pdf-source-scope h2{font-size:14px;margin:8px 0}.pdf-source-scope h3,.pdf-source-scope h4{font-size:12px;margin:6px 0}.pdf-source-scope blockquote{margin:6px 0}</style>';
    host.append(chunk);
    chunks.push(chunk);
    return chunk;
  };
  let chunk = createChunk();
  try {
    for (const block of blocks) {
      if (block.tagName === "TABLE") {
        const startTable = () => {
          const table = block.cloneNode(false);
          if (block.tHead) table.append(block.tHead.cloneNode(true));
          const rows = table.createTBody();
          chunk.append(table);
          return {table, rows};
        };
        let current = startTable();
        for (const row of [...block.tBodies].flatMap((body) => [...body.rows])) {
          current.rows.append(row);
          if (chunk.scrollHeight > 6000 && (current.rows.rows.length > 1 || chunk.children.length > 2)) {
            row.remove();
            if (!current.rows.rows.length) current.table.remove();
            chunk = createChunk();
            current = startTable();
            current.rows.append(row);
          }
          if (chunk.scrollHeight > 12000) throw new Error("An export row is too long for PDF. Use the field sources CSV for this record.");
        }
        continue;
      }
      chunk.append(block);
      if (chunk.scrollHeight > 6000 && chunk.children.length > 2) {
        block.remove();
        chunk = createChunk();
        chunk.append(block);
      }
      if (chunk.scrollHeight > 12000) throw new Error("An export section is too long for PDF. Use the field sources CSV for this record.");
    }
    return chunks;
  } finally {
    host.remove();
  }
}

async function savePDFChunks(lib, options, chunks) {
  if (!chunks.length) return;
  const pdf = await lib().set(options).from(chunks[0]).toPdf().get("pdf");
  const margin = typeof options.margin === "number" ? options.margin : 10;
  const innerWidth = pdf.internal.pageSize.getWidth() - margin * 2;
  const innerHeight = pdf.internal.pageSize.getHeight() - margin * 2;
  for (const chunk of chunks.slice(1)) {
    const canvas = await lib().set(options).from(chunk).toCanvas().get("canvas");
    const pageHeight = Math.floor(canvas.width * innerHeight / innerWidth);
    for (let top = 0; top < canvas.height; top += pageHeight) {
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = Math.min(pageHeight, canvas.height - top);
      slice.getContext("2d").drawImage(canvas, 0, top, canvas.width, slice.height, 0, 0, slice.width, slice.height);
      pdf.addPage();
      pdf.addImage(slice.toDataURL("image/jpeg", options.image?.quality || 0.98), "JPEG", margin, margin, innerWidth, slice.height * innerWidth / canvas.width);
    }
    canvas.width = canvas.height = 0;
  }
  pdf.save(options.filename);
}

return {FIELD_EVIDENCE_STATUS_LABELS, FIELD_EVIDENCE_BASIS_LABELS, FIELD_EVIDENCE_EXPORT_HEADERS, renderFieldEvidence, fieldEvidenceRows, buildFieldEvidenceCSV, fieldEvidenceHTML, fieldEvidenceJSON, buildPDFChunks, savePDFChunks};
})();
