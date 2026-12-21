import {
  createLocalityEngine,
  createWorldHistoryEngine,
  parseCountryResearchStatusTsv,
  parseReviewedExamplesTsv,
} from "./dist/index.js";

const SYNTHETIC_PRESETS = [
  {
    label: "L01 同名の山（国なし）",
    query: { verbatimLocality: "Mount Aoba", countryCode: "", countryText: "", featureType: "", eventDate: "", limit: "" },
  },
  {
    label: "L03 国の矛盾 (JP + France)",
    query: { verbatimLocality: "Mount Aoba", countryCode: "JP", countryText: "France", featureType: "", eventDate: "", limit: "" },
  },
  {
    label: "L04 旧自治体名 + 合併前の年",
    query: { verbatimLocality: "Takahara Town", countryCode: "JP", countryText: "", featureType: "", eventDate: "1998", limit: "" },
  },
  {
    label: "L05 合併日当日 (2005-03-01)",
    query: { verbatimLocality: "Takahara Town", countryCode: "JP", countryText: "", featureType: "", eventDate: "2005-03-01", limit: "" },
  },
  {
    label: "L05 合併をまたぐ年 (2005)",
    query: { verbatimLocality: "Takahara Town", countryCode: "JP", countryText: "", featureType: "", eventDate: "2005", limit: "" },
  },
  {
    label: "L06 市・省候補・月精度 (2023-08)",
    query: { verbatimLocality: "Ran Tum", countryCode: "", countryText: "Veridia", featureType: "", eventDate: "2023-08", limit: "" },
  },
  {
    label: "L08 結果上限 (limit: 1)",
    query: { verbatimLocality: "Mount Aoba", countryCode: "", countryText: "", featureType: "", eventDate: "", limit: "1" },
  },
  {
    label: "L09 全角・改行つき原文",
    query: { verbatimLocality: "  Ｍｏｕｎｔ\n　Ａｏｂａ  ", countryCode: "JP", countryText: "", featureType: "", eventDate: "", limit: "" },
  },
  {
    label: "L09 該当なし",
    query: { verbatimLocality: "No Such Locality", countryCode: "", countryText: "", featureType: "", eventDate: "", limit: "" },
  },
  {
    label: "L09 無効日付 (2023-02-29)",
    query: { verbatimLocality: "Mount Aoba", countryCode: "", countryText: "", featureType: "", eventDate: "2023-02-29", limit: "" },
  },
];

const WORLD_PRESETS = [
  { label: "上九一色村 (分割2候補)", query: { verbatimLocality: "上九一色村", countryCode: "JP", countryText: "", featureType: "", eventDate: "2000", limit: "" } },
  { label: "旧鴨川市 (同名境界変更)", query: { verbatimLocality: "旧鴨川市", countryCode: "JP", countryText: "", featureType: "", eventDate: "2004", limit: "" } },
  { label: "Kon Tum (2023-08 未確定)", query: { verbatimLocality: "Kon Tum", countryCode: "VN", countryText: "", featureType: "", eventDate: "2023-08", limit: "" } },
  { label: "Valdez-Cordova (分割2候補)", query: { verbatimLocality: "Valdez-Cordova Census Area", countryCode: "US", countryText: "", featureType: "", eventDate: "2018", limit: "" } },
  { label: "Pretoria (入れ子単位)", query: { verbatimLocality: "Pretoria", countryCode: "ZA", countryText: "", featureType: "", eventDate: "", limit: "" } },
  { label: "Mount Cook (歴史衝突)", query: { verbatimLocality: "Mount Cook", countryCode: "NZ", countryText: "", featureType: "", eventDate: "", limit: "" } },
  { label: "Czechoslovakia (旧国名複数)", query: { verbatimLocality: "Czechoslovakia", countryCode: "", countryText: "", featureType: "", eventDate: "", limit: "" } },
];

const form = document.getElementById("search-form");
const presetContainer = document.getElementById("preset-buttons");
const verbatimInput = document.getElementById("verbatim-locality");
const countryCodeInput = document.getElementById("country-code");
const countryTextInput = document.getElementById("country-text");
const featureTypeInput = document.getElementById("feature-type");
const eventDateInput = document.getElementById("event-date");
const limitInput = document.getElementById("limit-input");
const clearButton = document.getElementById("clear-button");
const engineStatus = document.getElementById("engine-status");
const dataVersionEl = document.getElementById("data-version");
const resultSummary = document.getElementById("result-summary");
const outVerbatim = document.getElementById("out-verbatim");
const outEventDate = document.getElementById("out-event-date");
const outStatus = document.getElementById("out-status");
const outCounts = document.getElementById("out-counts");
const outWarnings = document.getElementById("out-warnings");
const candidatesContainer = document.getElementById("candidates-container");

let engine = null;
let worldEngine = null;
let datasetMode = "synthetic";
const datasetModeNote = document.getElementById("dataset-mode-note");

function clearElement(el) {
  while (el.firstChild) {
    el.removeChild(el.firstChild);
  }
}

function makeChip(text, isWarning = false) {
  const span = document.createElement("span");
  span.className = isWarning ? "chip chip-warn" : "chip";
  span.textContent = text;
  return span;
}

function buildQueryFromForm() {
  const query = {
    verbatimLocality: verbatimInput.value,
  };

  if (countryCodeInput.value.length > 0) {
    query.countryCode = countryCodeInput.value;
  }
  if (countryTextInput.value.length > 0) {
    query.countryText = countryTextInput.value;
  }
  if (featureTypeInput.value.length > 0) {
    query.featureType = featureTypeInput.value;
  }
  if (eventDateInput.value.length > 0) {
    query.eventDate = eventDateInput.value;
  }
  if (limitInput.value.trim().length > 0) {
    const parsed = Number(limitInput.value.trim());
    query.limit = Number.isNaN(parsed) ? limitInput.value : parsed;
  }

  return query;
}

function renderResult(result) {
  resultSummary.hidden = false;
  outVerbatim.textContent = result.verbatimLocality;
  outEventDate.textContent =
    result.eventDate !== undefined ? result.eventDate : "（未指定）";
  dataVersionEl.textContent = `dataVersion: ${result.dataVersion}`;

  outStatus.textContent = result.status;
  outStatus.className = `status-badge status-${result.status}`;
  outCounts.textContent = `${result.candidates.length} / ${result.totalCandidates}`;

  clearElement(outWarnings);
  if (result.warnings.length === 0) {
    outWarnings.appendChild(makeChip("なし"));
  } else {
    for (const warning of result.warnings) {
      outWarnings.appendChild(makeChip(warning, true));
    }
  }

  clearElement(candidatesContainer);

  if (result.candidates.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-message";
    if (result.status === "invalid_input") {
      empty.textContent = "入力不備のため検索を実行できませんでした。";
    } else if (result.status === "needs_review") {
      empty.textContent = "要確認の条件があるため候補を表示していません。warnings を確認してください。";
    } else {
      empty.textContent = "該当する候補は見つかりませんでした。";
    }
    candidatesContainer.appendChild(empty);
    return;
  }

  for (const cand of result.candidates) {
    const card = document.createElement("article");
    card.className = "candidate-card";

    const titleRow = document.createElement("div");
    titleRow.className = "candidate-title-row";

    const title = document.createElement("h3");
    title.className = "candidate-name";
    title.textContent = cand.name;

    const placeIdEl = document.createElement("span");
    placeIdEl.className = "candidate-id";
    placeIdEl.textContent = cand.placeId;

    titleRow.appendChild(title);
    titleRow.appendChild(placeIdEl);
    card.appendChild(titleRow);

    const adminPathEl = document.createElement("div");
    adminPathEl.className = "admin-path";
    adminPathEl.textContent = `階層: ${cand.adminPath.join(" > ")} ／ 種別: ${cand.featureType} ／ 国: ${cand.countryCode}`;
    card.appendChild(adminPathEl);

    const kv = document.createElement("dl");
    kv.className = "kv";

    const rows = [
      ["matchedName", cand.matchedName],
      ["matchType", cand.matchType],
      ["source", `${cand.source.datasetId} :: ${cand.source.recordId}`],
    ];
    for (const [k, v] of rows) {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      const code = document.createElement("code");
      code.textContent = v;
      dd.appendChild(code);
      kv.appendChild(dt);
      kv.appendChild(dd);
    }

    const rdt = document.createElement("dt");
    rdt.textContent = "reasonCodes";
    const rdd = document.createElement("dd");
    const reasonChips = document.createElement("div");
    reasonChips.className = "chip-list";
    for (const reason of cand.reasonCodes) {
      reasonChips.appendChild(makeChip(reason));
    }
    rdd.appendChild(reasonChips);
    kv.appendChild(rdt);
    kv.appendChild(rdd);

    card.appendChild(kv);

    if (cand.modernReferences.length > 0) {
      const refBox = document.createElement("div");
      refBox.className = "modern-ref-box";

      const refHeading = document.createElement("h4");
      refHeading.textContent = "現代名の参考欄（採集当時の表記を上書きしません）";
      refBox.appendChild(refHeading);

      const list = document.createElement("ul");
      list.className = "modern-ref-list";
      for (const ref of cand.modernReferences) {
        const li = document.createElement("li");
        li.textContent = `${ref.name} (${ref.placeId}) / 発効日: ${ref.effectiveFrom} / 出典: ${ref.source.datasetId} :: ${ref.source.recordId}`;
        list.appendChild(li);
      }
      refBox.appendChild(list);
      card.appendChild(refBox);
    }

    candidatesContainer.appendChild(card);
  }
}

function renderWorldResult(result) {
  resultSummary.hidden = false;
  outVerbatim.textContent = result.verbatimLocality;
  outEventDate.textContent =
    result.eventDate !== undefined ? result.eventDate : "（未指定）";
  dataVersionEl.textContent = "source: world-history-v3 (reviewed-examples + status)";

  outStatus.textContent = result.status;
  outStatus.className = `status-badge status-${result.status}`;
  outCounts.textContent = `${result.candidates.length} / ${result.totalCandidates}`;

  clearElement(outWarnings);
  if (result.warnings.length === 0) {
    outWarnings.appendChild(makeChip("なし"));
  } else {
    for (const warning of result.warnings) {
      outWarnings.appendChild(makeChip(warning, true));
    }
  }

  clearElement(candidatesContainer);

  if (result.countryStatus) {
    const statusCard = document.createElement("article");
    statusCard.className = "candidate-card";
    const sTitle = document.createElement("div");
    sTitle.textContent = `国別収録状況 [${result.countryStatus.code}] ${result.countryStatus.upstreamAreaName}: ${result.countryStatus.localPublicEvidenceInThisBundle} (GeoNames候補ID: ${result.countryStatus.linkedGeonamesHistoricalCandidateIds})`;
    statusCard.appendChild(sTitle);
    candidatesContainer.appendChild(statusCard);
  }

  if (result.candidates.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-message";
    empty.textContent =
      result.status === "invalid_input"
        ? "入力不備のため検索を実行できませんでした。"
        : "該当する検証例は見つかりませんでした（未収録または別ソースが必要です）。";
    candidatesContainer.appendChild(empty);
    return;
  }

  for (const cand of result.candidates) {
    const card = document.createElement("article");
    card.className = "candidate-card";

    const titleRow = document.createElement("div");
    titleRow.className = "candidate-title-row";
    const title = document.createElement("h3");
    title.className = "candidate-name";
    title.textContent = cand.matchedName;
    const idEl = document.createElement("span");
    idEl.className = "candidate-id";
    idEl.textContent = `${cand.sourceNamespace} :: ${cand.sourceId}`;
    titleRow.appendChild(title);
    titleRow.appendChild(idEl);
    card.appendChild(titleRow);

    const adminPathEl = document.createElement("div");
    adminPathEl.className = "admin-path";
    adminPathEl.textContent = `地域: ${cand.adminContext || "-"} ／ 国: ${cand.countryCode || "-"} ／ 区分: ${cand.evidenceClass} ／ relation: ${cand.relation}`;
    card.appendChild(adminPathEl);

    const kv = document.createElement("dl");
    kv.className = "kv";
    const rows = [
      ["dateVerbatim", cand.dateVerbatim || "（不明・未記載）"],
      ["evidenceDateKind / temporalMatch", `${cand.evidenceDateKind} / ${cand.temporalMatch}`],
      ["sourceUrl", cand.sourceUrl || "（なし）"],
      ["notes", cand.notes || "（なし）"],
    ];
    for (const [k, v] of rows) {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      kv.appendChild(dt);
      kv.appendChild(dd);
    }
    card.appendChild(kv);

    if (cand.currentReferences.length > 0) {
      const refBox = document.createElement("div");
      refBox.className = "modern-ref-box";
      const refHeading = document.createElement("h4");
      refHeading.textContent = "現代名・後継の参考欄（採集当時の表記を上書きしません）";
      refBox.appendChild(refHeading);
      const list = document.createElement("ul");
      list.className = "modern-ref-list";
      for (const ref of cand.currentReferences) {
        const li = document.createElement("li");
        li.textContent = ref;
        list.appendChild(li);
      }
      refBox.appendChild(list);
      card.appendChild(refBox);
    }

    candidatesContainer.appendChild(card);
  }
}

function executeSearch() {
  const query = buildQueryFromForm();
  if (datasetMode === "world-history") {
    if (!worldEngine) return;
    renderWorldResult(worldEngine.search(query));
    return;
  }
  if (!engine) return;
  renderResult(engine.search(query));
}

function applyPreset(preset) {
  verbatimInput.value = preset.query.verbatimLocality;
  countryCodeInput.value = preset.query.countryCode;
  countryTextInput.value = preset.query.countryText;
  featureTypeInput.value = preset.query.featureType;
  eventDateInput.value = preset.query.eventDate;
  limitInput.value = preset.query.limit;
  executeSearch();
}

function initPresets() {
  clearElement(presetContainer);
  const activePresets = datasetMode === "world-history" ? WORLD_PRESETS : SYNTHETIC_PRESETS;
  for (const preset of activePresets) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-btn";
    btn.textContent = preset.label;
    btn.addEventListener("click", () => applyPreset(preset));
    presetContainer.appendChild(btn);
  }
}

for (const radio of document.querySelectorAll('input[name="dataset-mode"]')) {
  radio.addEventListener("change", (ev) => {
    datasetMode = ev.target.value;
    datasetModeNote.textContent =
      datasetMode === "world-history"
        ? "実出典モード: World History v3 の reviewed-examples.tsv と country-research-status.tsv を参照します（Node.js 側では全9レイヤーを読込可能）。"
        : "現在は架空フィクスチャ（synthetic）を検索します。実出典モードでは同梱の一次資料・検証例と国別収録状況を参照します（外部通信なし）。";
    resultSummary.hidden = true;
    clearElement(candidatesContainer);
    initPresets();
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  executeSearch();
});

clearButton.addEventListener("click", () => {
  verbatimInput.value = "";
  countryCodeInput.value = "";
  countryTextInput.value = "";
  featureTypeInput.value = "";
  eventDateInput.value = "";
  limitInput.value = "";
  resultSummary.hidden = true;
  clearElement(candidatesContainer);
});

async function bootstrap() {
  initPresets();
  try {
    const [synRes, revRes, statusRes] = await Promise.all([
      fetch("./fixtures/synthetic-dataset.json"),
      fetch("./data-packages/specimen-world-history-data/evidence/v1/reviewed-examples.tsv"),
      fetch("./data-packages/specimen-world-history-data/country-research-status.tsv"),
    ]);
    if (!synRes.ok) {
      throw new Error(`Failed to load fixture: HTTP ${synRes.status}`);
    }
    const dataset = await synRes.json();
    engine = createLocalityEngine(dataset);

    if (revRes.ok && statusRes.ok) {
      const [revText, statusText] = await Promise.all([revRes.text(), statusRes.text()]);
      worldEngine = createWorldHistoryEngine({
        reviewedExamples: parseReviewedExamplesTsv(revText),
        countryStatus: parseCountryResearchStatusTsv(statusText),
      });
    }

    dataVersionEl.textContent = `dataVersion: ${dataset.manifest.dataVersion}`;
    engineStatus.textContent = "準備完了（これ以降の検索は通信しません）";

    // Expose read-only test handle for automated Node vs Browser parity verification (L10)
    Object.defineProperty(window, "__LOCALITY_DEMO_ENGINE__", {
      value: Object.freeze({
        dataVersion: dataset.manifest.dataVersion,
        runQuery: (query) => engine.search(query),
        runWorldQuery: (query) => (worldEngine ? worldEngine.search(query) : null),
      }),
      writable: false,
      configurable: false,
    });
  } catch (error) {
    engineStatus.textContent = `初期化エラー: ${error instanceof Error ? error.message : String(error)}`;
  }
}

bootstrap();
