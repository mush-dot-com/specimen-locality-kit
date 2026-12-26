import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import {
  createLocalityEngine,
  DatasetValidationError,
  type LocalityDataset,
  type LocalityQuery,
  type SearchResult,
} from "../src/index.js";
import {
  PARITY_CASES,
  SYNTHETIC_DATASET_ID,
  SYNTHETIC_DATA_VERSION,
} from "./expectations.js";

const fixturePath = resolve(process.cwd(), "fixtures/synthetic-dataset.json");
const baseDataset = JSON.parse(readFileSync(fixturePath, "utf8")) as LocalityDataset;

const FORBIDDEN_COORDINATE_KEYS = new Set([
  "lat",
  "lon",
  "lng",
  "latitude",
  "longitude",
  "coordinates",
  "decimalLatitude",
  "decimalLongitude",
]);

function assertNoCoordinateKeys(value: unknown, path = "$"): void {
  if (value === null || typeof value !== "object") {
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoCoordinateKeys(item, `${path}[${index}]`));
    return;
  }
  for (const [key, nested] of Object.entries(value)) {
    assert.equal(
      FORBIDDEN_COORDINATE_KEYS.has(key),
      false,
      `Unexpected coordinate field "${key}" found at ${path}.${key}`,
    );
    assertNoCoordinateKeys(nested, `${path}.${key}`);
  }
}

type MutableDataset = {
  manifest: Record<string, unknown>;
  places: Record<string, unknown>[];
  names: Record<string, unknown>[];
  successorRelations: Record<string, unknown>[];
  countryAliases: Record<string, unknown>[];
};

function cloneDataset(dataset: LocalityDataset): MutableDataset {
  return structuredClone(dataset) as unknown as MutableDataset;
}

function rotateArray<T>(items: readonly T[], offset: number): T[] {
  if (items.length === 0) return [];
  const shift = ((offset % items.length) + items.length) % items.length;
  return [...items.slice(shift), ...items.slice(0, shift)];
}

function assertMatchesExpectation(
  actual: SearchResult,
  expected: (typeof PARITY_CASES)[number]["expected"],
  caseId: string,
): void {
  assertNoCoordinateKeys(actual);
  assert.equal(actual.verbatimLocality, expected.verbatimLocality, `${caseId}: verbatimLocality`);
  if ("eventDate" in expected && expected.eventDate !== undefined) {
    assert.equal(actual.eventDate, expected.eventDate, `${caseId}: eventDate`);
  } else {
    assert.equal(actual.eventDate, undefined, `${caseId}: eventDate should be omitted`);
  }
  assert.equal(actual.status, expected.status, `${caseId}: status`);
  assert.deepEqual(actual.warnings, expected.warnings, `${caseId}: warnings`);
  assert.equal(actual.totalCandidates, expected.totalCandidates, `${caseId}: totalCandidates`);
  assert.equal(actual.dataVersion, expected.dataVersion, `${caseId}: dataVersion`);
  assert.equal(actual.candidates.length, expected.candidates.length, `${caseId}: candidates length`);

  expected.candidates.forEach((expCand, idx) => {
    const actCand = actual.candidates[idx];
    assert.ok(actCand, `${caseId}: missing candidate at index ${idx}`);
    assert.equal(actCand.placeId, expCand.placeId, `${caseId}[${idx}]: placeId`);
    assert.equal(actCand.name, expCand.name, `${caseId}[${idx}]: name`);
    assert.equal(actCand.countryCode, expCand.countryCode, `${caseId}[${idx}]: countryCode`);
    assert.equal(actCand.matchType, expCand.matchType, `${caseId}[${idx}]: matchType`);
    assert.deepEqual(actCand.reasonCodes, expCand.reasonCodes, `${caseId}[${idx}]: reasonCodes`);
    assert.deepEqual(
      actCand.source,
      { datasetId: SYNTHETIC_DATASET_ID, recordId: expCand.sourceRecordId },
      `${caseId}[${idx}]: source`,
    );
    if (expCand.modernReferencePlaceIds) {
      assert.deepEqual(
        actCand.modernReferences.map((ref) => ref.placeId),
        expCand.modernReferencePlaceIds,
        `${caseId}[${idx}]: modernReferences placeIds`,
      );
    } else {
      assert.deepEqual(actCand.modernReferences, [], `${caseId}[${idx}]: modernReferences empty`);
    }
  });
}

describe("Specimen Locality Kit v0.1 acceptance tests (L01-L11)", () => {
  const engine = createLocalityEngine(baseDataset);

  it("L01: same-name mountains without and with country filter", () => {
    const withoutCountry = PARITY_CASES.find((c) => c.id === "L01-no-country")!;
    assertMatchesExpectation(engine.search(withoutCountry.query), withoutCountry.expected, withoutCountry.id);

    const withCountry = PARITY_CASES.find((c) => c.id === "L01-with-lowercase-country")!;
    assertMatchesExpectation(engine.search(withCountry.query), withCountry.expected, withCountry.id);
  });

  it("L02: same-name river and mountain are not merged", () => {
    for (const id of ["L02-no-feature-type", "L02-river-only", "L02-mountain-only"]) {
      const testCase = PARITY_CASES.find((c) => c.id === id)!;
      assertMatchesExpectation(engine.search(testCase.query), testCase.expected, testCase.id);
    }
  });

  it("L03: conflicting countryCode and countryText yields country_conflict and zero candidates", () => {
    const testCase = PARITY_CASES.find((c) => c.id === "L03-country-conflict")!;
    assertMatchesExpectation(engine.search(testCase.query), testCase.expected, testCase.id);
  });

  it("L04: historical municipality keeps verbatim name/year and lists modern successors in reference only", () => {
    const single = PARITY_CASES.find((c) => c.id === "L04-historical-before-merger")!;
    const singleRes = engine.search(single.query);
    assertMatchesExpectation(singleRes, single.expected, single.id);
    assert.deepEqual(singleRes.candidates[0]?.modernReferences, [
      {
        placeId: "syn:place:muni-shin-takahara",
        name: "Shin-Takahara City",
        effectiveFrom: "2005-03-01",
        source: { datasetId: SYNTHETIC_DATASET_ID, recordId: "rec-succ-001" },
      },
    ]);

    const multiple = PARITY_CASES.find((c) => c.id === "L04-historical-multiple-successors")!;
    const multiRes = engine.search(multiple.query);
    assertMatchesExpectation(multiRes, multiple.expected, multiple.id);
    assert.deepEqual(multiRes.candidates[0]?.modernReferences, [
      {
        placeId: "syn:place:muni-kita-city",
        name: "Kita City",
        effectiveFrom: "2008-04-01",
        source: { datasetId: SYNTHETIC_DATASET_ID, recordId: "rec-succ-002" },
      },
      {
        placeId: "syn:place:muni-minami-city",
        name: "Minami City",
        effectiveFrom: "2008-04-01",
        source: { datasetId: SYNTHETIC_DATASET_ID, recordId: "rec-succ-003" },
      },
    ]);
  });

  it("L05: merger boundary day is outside (half-open), spanning year is partial overlap, missing date is needs_review", () => {
    for (const id of [
      "L05-merger-day-outside",
      "L05-merger-year-partial",
      "L05-historical-date-unspecified",
    ]) {
      const testCase = PARITY_CASES.find((c) => c.id === id)!;
      assertMatchesExpectation(engine.search(testCase.query), testCase.expected, testCase.id);
    }
  });

  it("L06: month-precision ambiguous city/province keeps YYYY-MM without adding day or coordinates", () => {
    const testCase = PARITY_CASES.find((c) => c.id === "L06-month-precision-multiple")!;
    const result = engine.search(testCase.query);
    assertMatchesExpectation(result, testCase.expected, testCase.id);
    assert.equal(result.eventDate, "2023-08");
  });

  it("L07: deduplicates aliases of same placeId by priority and recordId while keeping distinct placeIds", () => {
    const testCase = PARITY_CASES.find((c) => c.id === "L07-dedupe-same-id-keep-distinct")!;
    assertMatchesExpectation(engine.search(testCase.query), testCase.expected, testCase.id);
  });

  it("L08: limit truncates returned candidates after counting totalCandidates and status", () => {
    const testCase = PARITY_CASES.find((c) => c.id === "L08-limit-truncation")!;
    assertMatchesExpectation(engine.search(testCase.query), testCase.expected, testCase.id);
  });

  it("L09: preserves full-width/newline verbatimLocality and distinguishes no_match from invalid_input", () => {
    for (const id of ["L09-fullwidth-newline-verbatim", "L09-no-match", "L09-invalid-date"]) {
      const testCase = PARITY_CASES.find((c) => c.id === id)!;
      assertMatchesExpectation(engine.search(testCase.query), testCase.expected, testCase.id);
    }

    const invalidDates = ["2023-13", "2023/05/01", "", "2023-00", "2023-04-31"];
    for (const badDate of invalidDates) {
      const res = engine.search({ verbatimLocality: "Mount Aoba", eventDate: badDate });
      assert.equal(res.status, "invalid_input", `badDate=${JSON.stringify(badDate)}`);
      assert.equal(res.eventDate, badDate);
      assert.equal(res.candidates.length, 0);
      assert.equal(res.totalCandidates, 0);
    }

    const blankRes = engine.search({ verbatimLocality: " \t\n " });
    assert.equal(blankRes.status, "invalid_input");
    assert.equal(blankRes.verbatimLocality, " \t\n ");
    assert.equal(blankRes.totalCandidates, 0);

    for (const badLimit of [0, 51, 1.5, -3]) {
      const res = engine.search({ verbatimLocality: "Mount Aoba", limit: badLimit });
      assert.equal(res.status, "invalid_input", `badLimit=${badLimit}`);
      assert.equal(res.totalCandidates, 0);
    }

    const badFeature = engine.search({
      verbatimLocality: "Mount Aoba",
      featureType: "lake" as unknown as LocalityQuery["featureType"],
    });
    assert.equal(badFeature.status, "invalid_input");
    assert.equal(badFeature.totalCandidates, 0);

    const badLocalityType = engine.search({
      verbatimLocality: 123 as unknown as string,
    });
    assert.equal(badLocalityType.status, "invalid_input");
    assert.equal(badLocalityType.dataVersion, SYNTHETIC_DATA_VERSION);
  });

  it("L10: row order permutations and compiled public entry produce identical results across all cases", async () => {
    const baseline = PARITY_CASES.map((c) => engine.search(c.query));

    // Verify compiled public entry (dist/index.js) matches source
    const distUrl = pathToFileURL(resolve(process.cwd(), "dist/index.js")).href;
    const distModule = (await import(distUrl)) as {
      createLocalityEngine: typeof createLocalityEngine;
    };
    const distEngine = distModule.createLocalityEngine(baseDataset);
    PARITY_CASES.forEach((testCase, idx) => {
      assert.deepEqual(
        distEngine.search(testCase.query),
        baseline[idx],
        `dist/index.js mismatch on ${testCase.id}`,
      );
    });

    const reversedDataset: LocalityDataset = {
      manifest: { ...baseDataset.manifest },
      places: [...baseDataset.places].reverse(),
      names: [...baseDataset.names].reverse(),
      successorRelations: [...baseDataset.successorRelations].reverse(),
      countryAliases: [...baseDataset.countryAliases].reverse(),
    };

    const rotatedDataset: LocalityDataset = {
      manifest: { ...baseDataset.manifest },
      places: rotateArray(baseDataset.places, 5),
      names: rotateArray(baseDataset.names, 7),
      successorRelations: rotateArray(baseDataset.successorRelations, 1),
      countryAliases: rotateArray(baseDataset.countryAliases, 4),
    };

    for (const [label, datasetVariant] of [
      ["reversed", reversedDataset],
      ["rotated", rotatedDataset],
    ] as const) {
      const variantEngine = createLocalityEngine(datasetVariant);
      PARITY_CASES.forEach((testCase, idx) => {
        const actual = variantEngine.search(testCase.query);
        assert.deepEqual(actual, baseline[idx], `${label} permutation mismatch on ${testCase.id}`);
      });
    }
  });

  it("L11: rejects broken datasets at load time and never widens unknown/ambiguous country queries", () => {
    const asDataset = (d: MutableDataset): LocalityDataset => d as unknown as LocalityDataset;

    // 1. Dangling placeId in names
    const danglingName = cloneDataset(baseDataset);
    danglingName.names[0]!.placeId = "syn:place:does-not-exist";
    assert.throws(() => createLocalityEngine(asDataset(danglingName)), DatasetValidationError);

    // 2. Dangling placeId in successorRelations
    const danglingSuccessor = cloneDataset(baseDataset);
    danglingSuccessor.successorRelations[0]!.toPlaceId = "syn:place:missing";
    assert.throws(
      () => createLocalityEngine(asDataset(danglingSuccessor)),
      DatasetValidationError,
    );

    // 3. Duplicate placeId
    const dupPlace = cloneDataset(baseDataset);
    dupPlace.places.push({
      ...dupPlace.places[0]!,
      recordId: "rec-place-dup",
    });
    assert.throws(() => createLocalityEngine(asDataset(dupPlace)), DatasetValidationError);

    // 4. Duplicate recordId across tables
    const dupRecord = cloneDataset(baseDataset);
    dupRecord.names[0]!.recordId = "rec-place-001";
    assert.throws(() => createLocalityEngine(asDataset(dupRecord)), DatasetValidationError);

    // 5. Invalid date in dataset
    const badDatasetDate = cloneDataset(baseDataset);
    const histName = badDatasetDate.names.find((n) => n.nameType === "historical")!;
    histName.validFrom = "2023-02-29";
    assert.throws(() => createLocalityEngine(asDataset(badDatasetDate)), DatasetValidationError);

    // 6. Reversed historical interval (validFrom >= validToExclusive)
    const reversedInterval = cloneDataset(baseDataset);
    const revHist = reversedInterval.names.find((n) => n.nameType === "historical")!;
    revHist.validFrom = "2005-03-01";
    revHist.validToExclusive = "2005-03-01";
    assert.throws(
      () => createLocalityEngine(asDataset(reversedInterval)),
      DatasetValidationError,
    );

    // 7. Unknown countryCode does not widen to all countries
    const unknownCode = engine.search({ verbatimLocality: "Mount Aoba", countryCode: "ZZ" });
    assert.equal(unknownCode.status, "needs_review");
    assert.deepEqual(unknownCode.warnings, ["unknown_country"]);
    assert.equal(unknownCode.candidates.length, 0);
    assert.equal(unknownCode.totalCandidates, 0);

    // 8. Unknown countryText does not widen to all countries
    const unknownText = engine.search({ verbatimLocality: "Mount Aoba", countryText: "Atlantis" });
    assert.equal(unknownText.status, "needs_review");
    assert.deepEqual(unknownText.warnings, ["unknown_country"]);
    assert.equal(unknownText.candidates.length, 0);
    assert.equal(unknownText.totalCandidates, 0);

    // 9. Ambiguous countryText does not pick a country silently
    const ambiguous = engine.search({ verbatimLocality: "Port Sol", countryText: "Unionia" });
    assert.equal(ambiguous.status, "needs_review");
    assert.deepEqual(ambiguous.warnings, ["ambiguous_country"]);
    assert.equal(ambiguous.candidates.length, 0);
    assert.equal(ambiguous.totalCandidates, 0);
  });

  it("issue #1: includes linked quickstart and ensures all relative README links are packaged", () => {
    const pkg = JSON.parse(readFileSync(resolve(process.cwd(), "package.json"), "utf8")) as {
      files?: string[];
    };
    const patterns = pkg.files ?? [];
    assert.equal(patterns.includes("examples/quickstart.mjs"), true, "package.json files must include examples/quickstart.mjs");
    assert.equal(patterns.includes("examples"), false, "do not broaden package.json files to the whole examples directory");
    assert.equal(existsSync(resolve(process.cwd(), "examples/quickstart.mjs")), true);

    const isPackaged = (relPath: string): boolean => {
      const normalized = relPath.replace(/^\.\//, "");
      if (["LICENSE", "README.md", "package.json"].includes(normalized)) return true;
      return patterns.some((pat) => {
        const clean = pat.replace(/^\.\//, "").replace(/\/$/, "");
        if (clean === normalized) return true;
        if (clean.includes("*")) {
          const escaped = clean.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*");
          return new RegExp(`^${escaped}$`).test(normalized);
        }
        return normalized.startsWith(`${clean}/`);
      });
    };

    const broken: string[] = [];
    for (const readme of ["README.md", "README.ja.md"]) {
      const full = resolve(process.cwd(), readme);
      if (!existsSync(full)) continue;
      const text = readFileSync(full, "utf8");
      for (const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
        const rawTarget = (match[1] ?? "").trim();
        if (!rawTarget || /^(?:https?:|mailto:|#)/i.test(rawTarget)) continue;
        const target = rawTarget.split("#")[0] ?? "";
        if (!target) continue;
        if (!existsSync(resolve(process.cwd(), target)) || !isPackaged(target)) {
          broken.push(`${readme} -> ${target}`);
        }
      }
    }
    assert.deepEqual(broken, [], `Unpackaged or missing README link targets: ${broken.join(", ")}`);
  });
});
