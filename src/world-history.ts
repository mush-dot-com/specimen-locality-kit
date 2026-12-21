import { evaluateHistoricalInterval, parseBoundaryStartDay, parseDateInterval } from "./date.js";
import { compareCodePoint, normalizeCountryCode, normalizeSearchKey } from "./normalize.js";

export type TemporalMatch = "within" | "outside" | "overlaps" | "unknown";

export type EvidenceDateKind =
  | "valid_period"
  | "effective_date"
  | "publication_date"
  | "db_record_date"
  | "cog_period"
  | "unknown";

export type EvidenceClass =
  | "reviewed_primary_example"
  | "official_change_record"
  | "attested_variant"
  | "index_candidate";

export type GeonamesHistoryPolicy =
  | "historic_flag"
  | "fr_1793_attestation"
  | "dated_alias_unverified_history";

export type ParsedTsv = Readonly<{
  headers: readonly string[];
  rows: readonly Readonly<Record<string, string>>[];
}>;

export function parseTsv(text: string): ParsedTsv {
  const cleaned = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const lines = cleaned.split(/\r?\n/);
  let headerIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]!.length > 0) {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) {
    return { headers: [], rows: [] };
  }
  const headers = lines[headerIdx]!.split("\t");
  const rows: Record<string, string>[] = [];
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.length === 0) continue;
    const cols = line.split("\t");
    const row: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      row[headers[c]!] = cols[c] ?? "";
    }
    rows.push(row);
  }
  return { headers, rows };
}

export type ReviewedExampleRecord = Readonly<{
  recordId: string;
  area: string;
  contextCountryCode: string;
  recordedNames: readonly string[];
  references: readonly string[];
  relation: string;
  dateOrYear: string;
  sourceUrl: string;
  notes: string;
}>;

export type CountryResearchStatusRecord = Readonly<{
  code: string;
  upstreamAreaName: string;
  linkedGeonamesHistoricalCandidateIds: number;
  localPublicEvidenceInThisBundle: string;
  nextStepIfGap: string;
}>;

export type GeonamesHistoryCandidateRecord = Readonly<{
  alternateId: string;
  geonamesId: string;
  language: string;
  attestedName: string;
  preferred: string;
  short: string;
  colloquial: string;
  historicFlag: string;
  fromVerbatim: string;
  toVerbatim: string;
  policy: GeonamesHistoryPolicy;
  target: Readonly<{
    currentIndexName: string;
    upstreamCurrentCountryCode: string;
    featureClass: string;
    featureCode: string;
    admin1: string;
    admin2: string;
  }> | null;
}>;

export type InseeCommuneMovementRecord = Readonly<{
  recordId: string;
  mod: string;
  dateEff: string;
  typeComAv: string;
  comAv: string;
  libelleAv: string;
  typeComAp: string;
  comAp: string;
  libelleAp: string;
}>;

export type InseeCountryPeriodRecord = Readonly<{
  recordId: string;
  cog: string;
  crpay: string;
  libcog: string;
  libenr: string;
  dateDebut: string;
  dateFin: string;
}>;

export type SwissBfsMutationEdgeRecord = Readonly<{
  recordId: string;
  mutationNumber: string;
  mutationDateRaw: string;
  mutationDateIso: string;
  initialHistoricalCode: string;
  initialCode: string;
  initialName: string;
  initialParentHistoricalCode: string;
  initialParentName: string;
  initialStep: string;
  terminalHistoricalCode: string;
  terminalCode: string;
  terminalName: string;
  terminalParentHistoricalCode: string;
  terminalParentName: string;
  terminalStep: string;
}>;

export type JpHistoricCityRecord = Readonly<{
  recordId: string;
  geolodId: string;
  entryId: string;
  body: string;
  bodyVariants: readonly string[];
  suffix: string;
  cleanSuffix: string;
  prefname: string;
  countyname: string;
  neClass: string;
  hypernym: string;
  code: string;
  validFrom: string;
  validTo: string;
  source: string;
}>;

export type UsGnisHistoricalFeatureRecord = Readonly<{
  featureId: string;
  featureName: string;
  featureClass: string;
  stateName: string;
  stateNumeric: string;
  countyName: string;
  countyNumeric: string;
  mapName: string;
  dateCreated: string;
  dateEdited: string;
  bgnType: string;
  bgnAuthority: string;
  bgnDate: string;
}>;

export type GnisVariantAttestationRecord = Readonly<{
  recordId: string;
  gnisFeatureId: string;
  variantName: string;
  officialName: string | null;
  sourceOriginator: string;
  title: string;
  sourceUrl: string;
  sourcePublicationDate: string;
  sourceEndingDate: string;
  databaseRecordCreated: string;
  citationSourceId: string;
  policy: string;
}>;

export function parseReviewedExamplesTsv(text: string): readonly ReviewedExampleRecord[] {
  const { rows } = parseTsv(text);
  return rows.map((r, idx) => ({
    recordId: `reviewed-${String(idx + 1).padStart(3, "0")}`,
    area: r.area ?? "",
    contextCountryCode: r.context_country_code ?? "",
    recordedNames: (r.recorded_name ?? "")
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0),
    references: (r.references_semicolon ?? "")
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0),
    relation: r.relation ?? "",
    dateOrYear: r.date_or_year ?? "",
    sourceUrl: r.source_url ?? "",
    notes: r.notes ?? "",
  }));
}

export function parseCountryResearchStatusTsv(
  text: string,
): readonly CountryResearchStatusRecord[] {
  const { rows } = parseTsv(text);
  return rows.map((r) => ({
    code: normalizeCountryCode(r.code ?? ""),
    upstreamAreaName: r.upstream_area_name ?? "",
    linkedGeonamesHistoricalCandidateIds: Number(r.linked_geonames_historical_candidate_ids ?? 0),
    localPublicEvidenceInThisBundle: r.local_public_evidence_in_this_bundle ?? "",
    nextStepIfGap: r.next_step_if_gap ?? "",
  }));
}

export function parseGeonamesHistoryTsv(
  candidatesTsv: string,
  targetsTsv: string,
): readonly GeonamesHistoryCandidateRecord[] {
  const targetsMap = new Map<
    string,
    {
      currentIndexName: string;
      upstreamCurrentCountryCode: string;
      featureClass: string;
      featureCode: string;
      admin1: string;
      admin2: string;
    }
  >();
  const targetParsed = parseTsv(targetsTsv);
  for (const r of targetParsed.rows) {
    const id = r.geonames_id ?? "";
    if (!id) continue;
    targetsMap.set(id, {
      currentIndexName: r.current_index_name ?? "",
      upstreamCurrentCountryCode: r.upstream_current_country_code ?? "",
      featureClass: r.feature_class ?? "",
      featureCode: r.feature_code ?? "",
      admin1: r.admin1 ?? "",
      admin2: r.admin2 ?? "",
    });
  }

  const candParsed = parseTsv(candidatesTsv);
  return candParsed.rows.map((r) => {
    const geonamesId = r.geonames_id ?? "";
    const policyRaw = r.policy ?? "historic_flag";
    const policy: GeonamesHistoryPolicy =
      policyRaw === "fr_1793_attestation" || policyRaw === "dated_alias_unverified_history"
        ? policyRaw
        : "historic_flag";
    return {
      alternateId: r.alternate_id ?? "",
      geonamesId,
      language: r.language ?? "",
      attestedName: r.attested_name ?? "",
      preferred: r.preferred ?? "",
      short: r.short ?? "",
      colloquial: r.colloquial ?? "",
      historicFlag: r.historic_flag ?? "",
      fromVerbatim: r.from_verbatim ?? "",
      toVerbatim: r.to_verbatim ?? "",
      policy,
      target: targetsMap.get(geonamesId) ?? null,
    };
  });
}

export function parseInseeCommuneMovementsTsv(text: string): readonly InseeCommuneMovementRecord[] {
  const { rows } = parseTsv(text);
  return rows.map((r, idx) => ({
    recordId: `insee-com-${String(idx + 1).padStart(6, "0")}`,
    mod: r.MOD ?? "",
    dateEff: r.DATE_EFF ?? "",
    typeComAv: r.TYPECOM_AV ?? "",
    comAv: r.COM_AV ?? "",
    libelleAv: r.LIBELLE_AV ?? "",
    typeComAp: r.TYPECOM_AP ?? "",
    comAp: r.COM_AP ?? "",
    libelleAp: r.LIBELLE_AP ?? "",
  }));
}

export function parseInseeCountriesTsv(text: string): readonly InseeCountryPeriodRecord[] {
  const { rows } = parseTsv(text);
  return rows.map((r, idx) => ({
    recordId: `insee-cog-${String(idx + 1).padStart(4, "0")}`,
    cog: r.COG ?? "",
    crpay: r.CRPAY ?? "",
    libcog: r.LIBCOG ?? "",
    libenr: r.LIBENR ?? "",
    dateDebut: r.DATE_DEBUT ?? "",
    dateFin: r.DATE_FIN ?? "",
  }));
}

export function parseSwissBfsMutationsTsv(text: string): readonly SwissBfsMutationEdgeRecord[] {
  const { rows } = parseTsv(text);
  return rows.map((r, idx) => ({
    recordId: `ch-bfs-${String(idx + 1).padStart(5, "0")}`,
    mutationNumber: r.MutationNumber ?? "",
    mutationDateRaw: r.MutationDate ?? "",
    mutationDateIso: r.mutation_date_iso ?? "",
    initialHistoricalCode: r.InitialHistoricalCode ?? "",
    initialCode: r.InitialCode ?? "",
    initialName: r.InitialName ?? "",
    initialParentHistoricalCode: r.InitialParentHistoricalCode ?? "",
    initialParentName: r.InitialParentName ?? "",
    initialStep: r.InitialStep ?? "",
    terminalHistoricalCode: r.TerminalHistoricalCode ?? "",
    terminalCode: r.TerminalCode ?? "",
    terminalName: r.TerminalName ?? "",
    terminalParentHistoricalCode: r.TerminalParentHistoricalCode ?? "",
    terminalParentName: r.TerminalParentName ?? "",
    terminalStep: r.TerminalStep ?? "",
  }));
}

export function parseJpHistoricCitiesTsv(text: string): readonly JpHistoricCityRecord[] {
  const { rows } = parseTsv(text);
  return rows.map((r, idx) => {
    const suffix = r.suffix ?? "";
    const cleanSuffix = suffix.replace(/\/+$/, "").trim();
    const variantsRaw = r.body_variants ?? "";
    const bodyVariants = variantsRaw
      .split(/[;,|]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    return {
      recordId: r.entry_id ? `jp-city-${r.entry_id}` : `jp-city-${String(idx + 1).padStart(6, "0")}`,
      geolodId: r.geolod_id ?? "",
      entryId: r.entry_id ?? "",
      body: r.body ?? "",
      bodyVariants,
      suffix,
      cleanSuffix,
      prefname: r.prefname ?? "",
      countyname: r.countyname ?? "",
      neClass: r.ne_class ?? "",
      hypernym: r.hypernym ?? "",
      code: r.code ?? "",
      validFrom: r.valid_from ?? "",
      validTo: r.valid_to ?? "",
      source: r.source ?? "",
    };
  });
}

export function parseUsGnisHistoricalFeaturesTsv(
  text: string,
): readonly UsGnisHistoricalFeatureRecord[] {
  const { rows } = parseTsv(text);
  return rows.map((r) => ({
    featureId: r.feature_id ?? "",
    featureName: r.feature_name ?? "",
    featureClass: r.feature_class ?? "",
    stateName: r.state_name ?? "",
    stateNumeric: r.state_numeric ?? "",
    countyName: r.county_name ?? "",
    countyNumeric: r.county_numeric ?? "",
    mapName: r.map_name ?? "",
    dateCreated: r.date_created ?? "",
    dateEdited: r.date_edited ?? "",
    bgnType: r.bgn_type ?? "",
    bgnAuthority: r.bgn_authority ?? "",
    bgnDate: r.bgn_date ?? "",
  }));
}

export function parseGnisVariantsTsv(
  attestationsTsv: string,
  officialTsv: string,
): readonly GnisVariantAttestationRecord[] {
  const officialMap = new Map<string, string>();
  const offParsed = parseTsv(officialTsv);
  for (const r of offParsed.rows) {
    const id = r.gnis_feature_id ?? "";
    if (id) officialMap.set(id, r.official_name ?? "");
  }

  const attParsed = parseTsv(attestationsTsv);
  return attParsed.rows.map((r, idx) => {
    const fid = r.gnis_feature_id ?? "";
    return {
      recordId: `gnis-var-${String(idx + 1).padStart(7, "0")}`,
      gnisFeatureId: fid,
      variantName: r.variant_name ?? "",
      officialName: officialMap.has(fid) ? (officialMap.get(fid) ?? null) : null,
      sourceOriginator: r.source_originator ?? "",
      title: r.title ?? "",
      sourceUrl: r.source_url ?? "",
      sourcePublicationDate: r.source_publication_date ?? "",
      sourceEndingDate: r.source_ending_date ?? "",
      databaseRecordCreated: r.database_record_created ?? "",
      citationSourceId: r.citation_source_id ?? "",
      policy: r.policy ?? "variant_attestation_not_rename",
    };
  });
}

export type WorldHistoryLayers = Readonly<{
  reviewedExamples?: readonly ReviewedExampleRecord[];
  countryStatus?: readonly CountryResearchStatusRecord[];
  geonamesHistory?: readonly GeonamesHistoryCandidateRecord[];
  inseeCommunes?: readonly InseeCommuneMovementRecord[];
  inseeCountries?: readonly InseeCountryPeriodRecord[];
  swissBfs?: readonly SwissBfsMutationEdgeRecord[];
  jpHistoricCities?: readonly JpHistoricCityRecord[];
  usGnisHistorical?: readonly UsGnisHistoricalFeatureRecord[];
  gnisVariants?: readonly GnisVariantAttestationRecord[];
}>;

export type WorldHistoryQuery = Readonly<{
  verbatimLocality: string;
  countryCode?: string;
  eventDate?: string;
  limit?: number;
}>;

export type WorldHistoryCandidate = Readonly<{
  sourceNamespace: string;
  sourceId: string;
  recordId: string;
  evidenceClass: EvidenceClass;
  matchedName: string;
  countryCode: string | null;
  relation: string;
  dateVerbatim: string;
  evidenceDateKind: EvidenceDateKind;
  temporalMatch: TemporalMatch;
  adminContext: string;
  sourceUrl: string;
  notes: string;
  currentReferences: readonly string[];
  warnings: readonly string[];
}>;

export type WorldHistorySearchResult = Readonly<{
  verbatimLocality: string;
  eventDate?: string;
  status: "candidates" | "needs_review" | "no_match" | "invalid_input";
  warnings: readonly string[];
  candidates: readonly WorldHistoryCandidate[];
  totalCandidates: number;
  countryStatus: CountryResearchStatusRecord | null;
  loadedLayers: readonly string[];
}>;

export type WorldHistoryEngine = Readonly<{
  search: (query: WorldHistoryQuery) => WorldHistorySearchResult;
  getCountryStatus: (countryCode: string) => CountryResearchStatusRecord | null;
  getLayerCounts: () => Readonly<Record<string, number>>;
  getLoadedLayers: () => readonly string[];
}>;

const EVIDENCE_RANK: Readonly<Record<EvidenceClass, number>> = {
  reviewed_primary_example: 0,
  official_change_record: 1,
  attested_variant: 2,
  index_candidate: 3,
};

function computeTemporalMatch(
  queryEventDate: string | undefined,
  cand: WorldHistoryCandidate,
): TemporalMatch {
  if (!queryEventDate || cand.evidenceDateKind !== "valid_period") {
    return "unknown";
  }
  const queryInterval = parseDateInterval(queryEventDate);
  if (!queryInterval) return "unknown";
  const parts = cand.dateVerbatim.split("..");
  if (parts.length !== 2) return "unknown";
  const fromStr = parts[0]!.trim();
  const toStr = parts[1]!.trim();
  const fromDay = fromStr && fromStr !== "?" ? parseBoundaryStartDay(fromStr) : null;
  const toDay = toStr ? parseBoundaryStartDay(toStr) : null;
  if (fromDay === null && toDay === null) return "unknown";

  const status = evaluateHistoricalInterval(queryInterval, fromDay, toDay);
  if (status === "historical_period_match") return "within";
  if (status === "historical_period_outside") return "outside";
  if (status === "historical_period_partial_overlap") return "overlaps";
  return "unknown";
}

function pushIndex(
  index: Map<string, WorldHistoryCandidate[]>,
  rawName: string,
  candidate: WorldHistoryCandidate,
): void {
  const key = normalizeSearchKey(rawName);
  if (key.length === 0) return;
  let bucket = index.get(key);
  if (!bucket) {
    bucket = [];
    index.set(key, bucket);
  }
  bucket.push(candidate);
}

/**
 * Pure multi-source world history search engine.
 * - Keeps every source namespace separated (never merges by name alone).
 * - Preserves verbatim locality and date precision.
 * - Zero coordinate fields anywhere.
 */
export function createWorldHistoryEngine(layers: WorldHistoryLayers): WorldHistoryEngine {
  const index = new Map<string, WorldHistoryCandidate[]>();
  const countryStatusMap = new Map<string, CountryResearchStatusRecord>();

  for (const row of layers.countryStatus ?? []) {
    if (row.code) countryStatusMap.set(row.code, row);
  }

  // 1. Reviewed primary examples
  for (const row of layers.reviewedExamples ?? []) {
    const warnings: string[] = [];
    if (row.references.length > 1) warnings.push("multiple_successors_or_targets");
    if (row.relation === "same_name_boundary_change") {
      warnings.push("same_name_does_not_imply_same_boundary");
    }
    if (row.relation === "city_vs_municipality") {
      warnings.push("nested_admin_unit_not_simple_rename");
    }
    if (row.relation === "historical_name_collision") {
      warnings.push("historical_name_collision");
    }
    if (row.relation === "ambiguous_label_2023") {
      warnings.push("ambiguous_admin_level");
    }
    for (const recorded of row.recordedNames) {
      pushIndex(index, recorded, {
        sourceNamespace: "reviewed_examples",
        sourceId: row.recordId,
        recordId: row.recordId,
        evidenceClass: "reviewed_primary_example",
        matchedName: recorded,
        countryCode: row.contextCountryCode || null,
        relation: row.relation,
        dateVerbatim: row.dateOrYear,
        evidenceDateKind: row.dateOrYear ? "effective_date" : "unknown",
        temporalMatch: "unknown",
        adminContext: row.area,
        sourceUrl: row.sourceUrl,
        notes: row.notes,
        currentReferences: Object.freeze([...row.references]),
        warnings: Object.freeze([...warnings]),
      });
    }
  }

  // 2. French INSEE commune movements (official change records)
  for (const row of layers.inseeCommunes ?? []) {
    const refs = row.libelleAp ? [row.libelleAp] : [];
    const cand: WorldHistoryCandidate = {
      sourceNamespace: "insee_cog_2026_commune",
      sourceId: `${row.typeComAv}:${row.comAv}->${row.typeComAp}:${row.comAp}`,
      recordId: row.recordId,
      evidenceClass: "official_change_record",
      matchedName: row.libelleAv,
      countryCode: "FR",
      relation: `insee_mod_${row.mod}`,
      dateVerbatim: row.dateEff,
      evidenceDateKind: row.dateEff ? "effective_date" : "unknown",
      temporalMatch: "unknown",
      adminContext: `${row.typeComAv} ${row.comAv} -> ${row.typeComAp} ${row.comAp}`,
      sourceUrl: "https://www.insee.fr/fr/information/8740222",
      notes: "INSEE COG 2026 commune movement (single row may not list all successors).",
      currentReferences: Object.freeze(refs),
      warnings: Object.freeze([]),
    };
    pushIndex(index, row.libelleAv, cand);
  }

  // 3. French INSEE country periods (COG usage periods, NOT legal rename dates)
  for (const row of layers.inseeCountries ?? []) {
    const period =
      row.dateDebut || row.dateFin ? `${row.dateDebut || "?"}..${row.dateFin || ""}` : "";
    const cand: WorldHistoryCandidate = {
      sourceNamespace: "insee_cog_pays_1943",
      sourceId: `COG:${row.cog}`,
      recordId: row.recordId,
      evidenceClass: "official_change_record",
      matchedName: row.libenr || row.libcog,
      countryCode: null,
      relation: "insee_cog_country_period",
      dateVerbatim: period,
      evidenceDateKind: "cog_period",
      temporalMatch: "unknown",
      adminContext: `COG ${row.cog}${row.crpay ? ` (parent ${row.crpay})` : ""}`,
      sourceUrl: "https://www.insee.fr/fr/information/8740222",
      notes: "INSEE COG code usage period; not a legal state rename date.",
      currentReferences: Object.freeze(row.libcog && row.libcog !== row.libenr ? [row.libcog] : []),
      warnings: Object.freeze(["cog_period_not_legal_rename_date"]),
    };
    pushIndex(index, row.libenr, cand);
    if (row.libcog && row.libcog !== row.libenr) {
      pushIndex(index, row.libcog, cand);
    }
  }

  // 4. Swiss BFS 1960–2025 mutation edges (preserve ALL many-to-many rows!)
  for (const row of layers.swissBfs ?? []) {
    const cand: WorldHistoryCandidate = {
      sourceNamespace: "ch_bfs_mutations",
      sourceId: `${row.mutationNumber}:${row.initialHistoricalCode}->${row.terminalHistoricalCode}`,
      recordId: row.recordId,
      evidenceClass: "official_change_record",
      matchedName: row.initialName,
      countryCode: "CH",
      relation: `bfs_step_${row.initialStep}_to_${row.terminalStep}`,
      dateVerbatim: row.mutationDateIso || row.mutationDateRaw,
      evidenceDateKind: row.mutationDateIso ? "effective_date" : "unknown",
      temporalMatch: "unknown",
      adminContext: `${row.initialParentName} -> ${row.terminalParentName}`,
      sourceUrl: "https://opendata.swiss/en/dataset/historisiertes-gemeindeverzeichnis-der-schweiz",
      notes: `MutationNumber ${row.mutationNumber} (date raw: ${row.mutationDateRaw})`,
      currentReferences: Object.freeze(row.terminalName ? [row.terminalName] : []),
      warnings: Object.freeze(["many_to_many_mutation_edge"]),
    };
    pushIndex(index, row.initialName, cand);
  }

  // 5. Japan GeoNLP historic city names (distinct entry_ids preserved)
  for (const row of layers.jpHistoricCities ?? []) {
    const fullName = row.body + row.cleanSuffix;
    const period =
      row.validFrom || row.validTo ? `${row.validFrom || "?"}..${row.validTo || ""}` : "";
    const cand: WorldHistoryCandidate = {
      sourceNamespace: "jp_geonlp_historic_city",
      sourceId: row.entryId || row.geolodId,
      recordId: row.recordId,
      evidenceClass: "index_candidate",
      matchedName: fullName,
      countryCode: "JP",
      relation: row.neClass || "historic_municipality_index",
      dateVerbatim: period,
      evidenceDateKind: row.validFrom || row.validTo ? "valid_period" : "unknown",
      temporalMatch: "unknown",
      adminContext: [row.prefname, row.countyname].filter(Boolean).join(" / "),
      sourceUrl: row.source || "https://geonlp.ex.nii.ac.jp/dictionary/geoshape-city/",
      notes: "GeoNLP historic city index (not an administrative event table).",
      currentReferences: Object.freeze([]),
      warnings: Object.freeze([]),
    };
    pushIndex(index, fullName, cand);
    for (const v of row.bodyVariants) {
      const variantFull = v + row.cleanSuffix;
      if (variantFull !== fullName) {
        pushIndex(index, variantFull, { ...cand, matchedName: variantFull });
      }
    }
  }

  // 6. US GNIS historical features (never fabricate modern successor)
  for (const row of layers.usGnisHistorical ?? []) {
    const cand: WorldHistoryCandidate = {
      sourceNamespace: "us_gnis_historical_features",
      sourceId: row.featureId,
      recordId: `us-gnis-hist-${row.featureId}`,
      evidenceClass: "index_candidate",
      matchedName: row.featureName,
      countryCode: "US",
      relation: "gnis_historical_feature",
      dateVerbatim: row.bgnDate || row.dateCreated || "",
      evidenceDateKind: "db_record_date",
      temporalMatch: "unknown",
      adminContext: [row.stateName, row.countyName, row.featureClass].filter(Boolean).join(" / "),
      sourceUrl: "https://www.usgs.gov/us-board-on-geographic-names/download-gnis-data",
      notes: `DB created: ${row.dateCreated}, edited: ${row.dateEdited}`,
      currentReferences: Object.freeze([]),
      warnings: Object.freeze(["db_date_not_disappearance_date"]),
    };
    pushIndex(index, row.featureName, cand);
  }

  // 7. GNIS variant attestations (publication date != rename date)
  for (const row of layers.gnisVariants ?? []) {
    const refs = row.officialName ? [row.officialName] : [];
    const warnings = ["publication_date_is_not_rename_date"];
    if (!row.officialName) warnings.push("unlinked_official_name");
    const cand: WorldHistoryCandidate = {
      sourceNamespace: "us_gnis_variants",
      sourceId: `${row.gnisFeatureId}:${row.citationSourceId || row.recordId}`,
      recordId: row.recordId,
      evidenceClass: "attested_variant",
      matchedName: row.variantName,
      countryCode: "US",
      relation: row.policy,
      dateVerbatim: row.sourcePublicationDate || row.databaseRecordCreated || "",
      evidenceDateKind: row.sourcePublicationDate ? "publication_date" : "db_record_date",
      temporalMatch: "unknown",
      adminContext: [row.sourceOriginator, row.title].filter(Boolean).join(" / "),
      sourceUrl:
        row.sourceUrl || "https://www.usgs.gov/us-board-on-geographic-names/download-gnis-data",
      notes: `Variant attestation (citation: ${row.citationSourceId || "none"}).`,
      currentReferences: Object.freeze(refs),
      warnings: Object.freeze(warnings),
    };
    pushIndex(index, row.variantName, cand);
  }

  // 8. GeoNames history candidates (current country code != historical sovereignty)
  for (const row of layers.geonamesHistory ?? []) {
    const warnings: string[] = ["current_country_code_not_historical_sovereignty"];
    if (row.policy === "dated_alias_unverified_history") {
      warnings.push("dated_alias_unverified_history");
    }
    const period =
      row.fromVerbatim || row.toVerbatim
        ? `${row.fromVerbatim || "?"}..${row.toVerbatim || ""}`
        : "";
    const target = row.target;
    const refs = target?.currentIndexName ? [target.currentIndexName] : [];
    const cand: WorldHistoryCandidate = {
      sourceNamespace: "geonames_history",
      sourceId: `gn:${row.geonamesId}:alt:${row.alternateId}`,
      recordId: `gn-alt-${row.alternateId}`,
      evidenceClass: "index_candidate",
      matchedName: row.attestedName,
      countryCode: target?.upstreamCurrentCountryCode || null,
      relation: row.policy,
      dateVerbatim: period,
      evidenceDateKind: "unknown",
      temporalMatch: "unknown",
      adminContext: target
        ? [target.upstreamCurrentCountryCode, target.featureClass, target.featureCode, target.admin1, target.admin2]
            .filter(Boolean)
            .join(" / ")
        : "unlinked_geonames_id",
      sourceUrl: "https://www.geonames.org/export/",
      notes: `GeoNames alternateId=${row.alternateId} geonamesId=${row.geonamesId} lang=${row.language || "und"}`,
      currentReferences: Object.freeze(refs),
      warnings: Object.freeze(warnings),
    };
    pushIndex(index, row.attestedName, cand);
  }

  function getCountryStatus(countryCode: string): CountryResearchStatusRecord | null {
    const code = normalizeCountryCode(countryCode);
    return countryStatusMap.get(code) ?? null;
  }

  function getLayerCounts(): Readonly<Record<string, number>> {
    return Object.freeze({
      reviewedExamples: layers.reviewedExamples?.length ?? 0,
      countryStatus: layers.countryStatus?.length ?? 0,
      geonamesHistory: layers.geonamesHistory?.length ?? 0,
      inseeCommunes: layers.inseeCommunes?.length ?? 0,
      inseeCountries: layers.inseeCountries?.length ?? 0,
      swissBfs: layers.swissBfs?.length ?? 0,
      jpHistoricCities: layers.jpHistoricCities?.length ?? 0,
      usGnisHistorical: layers.usGnisHistorical?.length ?? 0,
      gnisVariants: layers.gnisVariants?.length ?? 0,
    });
  }

  function getLoadedLayers(): readonly string[] {
    const counts = getLayerCounts();
    return Object.freeze(Object.keys(counts).filter((k) => (counts[k] ?? 0) > 0));
  }

  function search(query: WorldHistoryQuery): WorldHistorySearchResult {
    const loadedLayers = getLoadedLayers();
    const verbatimLocality = typeof query?.verbatimLocality === "string" ? query.verbatimLocality : "";
    const preservedEventDate = typeof query?.eventDate === "string" ? query.eventDate : undefined;

    if (typeof query?.verbatimLocality !== "string" || query.verbatimLocality.trim().length === 0) {
      return Object.freeze({
        verbatimLocality,
        ...(preservedEventDate !== undefined ? { eventDate: preservedEventDate } : {}),
        status: "invalid_input",
        warnings: Object.freeze(["invalid_verbatim_locality"]),
        candidates: Object.freeze([]),
        totalCandidates: 0,
        countryStatus: null,
        loadedLayers,
      });
    }

    if (preservedEventDate !== undefined && parseDateInterval(preservedEventDate) === null) {
      return Object.freeze({
        verbatimLocality,
        eventDate: preservedEventDate,
        status: "invalid_input",
        warnings: Object.freeze(["invalid_event_date"]),
        candidates: Object.freeze([]),
        totalCandidates: 0,
        countryStatus: null,
        loadedLayers,
      });
    }

    const limit = query.limit ?? 20;
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return Object.freeze({
        verbatimLocality,
        ...(preservedEventDate !== undefined ? { eventDate: preservedEventDate } : {}),
        status: "invalid_input",
        warnings: Object.freeze(["invalid_limit"]),
        candidates: Object.freeze([]),
        totalCandidates: 0,
        countryStatus: null,
        loadedLayers,
      });
    }

    const countryFilter =
      query.countryCode && query.countryCode.trim().length > 0
        ? normalizeCountryCode(query.countryCode)
        : null;
    const countryStatus = countryFilter ? getCountryStatus(countryFilter) : null;

    const topWarnings = new Set<string>();
    if (loadedLayers.filter((l) => l !== "countryStatus").length === 0) {
      topWarnings.add("layer_not_loaded");
    }
    if (
      countryStatus &&
      countryStatus.localPublicEvidenceInThisBundle === "no_national_event_table_included"
    ) {
      topWarnings.add("no_national_event_table_for_country");
    }

    const key = normalizeSearchKey(verbatimLocality);
    const rawMatches = index.get(key) ?? [];
    const filtered = countryFilter
      ? rawMatches.filter(
          (c) => c.countryCode === null || normalizeCountryCode(c.countryCode) === countryFilter,
        )
      : rawMatches;

    if (filtered.length === 0) {
      return Object.freeze({
        verbatimLocality,
        ...(preservedEventDate !== undefined ? { eventDate: preservedEventDate } : {}),
        status: "no_match",
        warnings: Object.freeze([...topWarnings].sort(compareCodePoint)),
        candidates: Object.freeze([]),
        totalCandidates: 0,
        countryStatus,
        loadedLayers,
      });
    }

    // Evaluate temporalMatch strictly when evidenceDateKind === "valid_period"
    const evaluated = filtered.map((cand) => {
      const temporalMatch = computeTemporalMatch(preservedEventDate, cand);
      const warns = [...cand.warnings];
      if (temporalMatch === "outside") warns.push("temporal_outside_valid_period");
      if (temporalMatch === "overlaps") warns.push("temporal_partial_overlap");
      return Object.freeze({
        ...cand,
        temporalMatch,
        warnings: Object.freeze([...new Set(warns)].sort(compareCodePoint)),
      });
    });

    // Deterministic sort BEFORE applying limit
    const sorted = evaluated.sort((a, b) => {
      const er = EVIDENCE_RANK[a.evidenceClass] - EVIDENCE_RANK[b.evidenceClass];
      if (er !== 0) return er;
      const ns = compareCodePoint(a.sourceNamespace, b.sourceNamespace);
      if (ns !== 0) return ns;
      const sid = compareCodePoint(a.sourceId, b.sourceId);
      if (sid !== 0) return sid;
      const rid = compareCodePoint(a.recordId, b.recordId);
      if (rid !== 0) return rid;
      return compareCodePoint(a.matchedName, b.matchedName);
    });

    for (const c of sorted) {
      for (const w of c.warnings) topWarnings.add(w);
    }

    const totalCandidates = sorted.length;
    if (totalCandidates > 1) topWarnings.add("multiple_candidates");
    if (totalCandidates > limit) topWarnings.add("results_truncated");

    const needsReview =
      totalCandidates > 1 ||
      sorted.some(
        (c) =>
          c.currentReferences.length > 1 ||
          c.warnings.length > 0 ||
          c.temporalMatch === "outside" ||
          c.temporalMatch === "overlaps" ||
          c.evidenceClass !== "reviewed_primary_example",
      );

    return Object.freeze({
      verbatimLocality,
      ...(preservedEventDate !== undefined ? { eventDate: preservedEventDate } : {}),
      status: needsReview ? "needs_review" : "candidates",
      warnings: Object.freeze([...topWarnings].sort(compareCodePoint)),
      candidates: Object.freeze(sorted.slice(0, limit)),
      totalCandidates,
      countryStatus,
      loadedLayers,
    });
  }

  return Object.freeze({ search, getCountryStatus, getLayerCounts, getLoadedLayers });
}
