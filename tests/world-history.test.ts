import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getWorldHistoryDataDir,
  readWorldHistoryCounts,
} from "specimen-world-history-data/node";

import { createWorldHistoryEngine } from "../src/index.js";
import { loadWorldHistoryBundleFromDir } from "../src-node/index.js";

const DATA_DIR = getWorldHistoryDataDir();
const countsJson = readWorldHistoryCounts();

describe("World History v3 real-data integration tests", () => {
  const layers = loadWorldHistoryBundleFromDir(DATA_DIR);
  const engine = createWorldHistoryEngine(layers);

  it("loads exact counts matching upstream counts.json across global layers", () => {
    const counts = engine.getLayerCounts();
    assert.equal(counts.reviewedExamples, 22);
    assert.equal(counts.inseeCommunes, 13734);
    assert.equal(counts.inseeCountries, 468);
    assert.equal(counts.swissBfs, 3728);
    assert.equal(counts.jpHistoricCities, 16756);
    assert.equal(counts.usGnisHistorical, 26299);
    assert.equal(counts.gnisVariants, countsJson.gnis_variant_attestation_rows);

    const gnRows = layers.geonamesHistory!;
    const historicFlag = gnRows.filter((r) => r.policy === "historic_flag").length;
    const datedUnverified = gnRows.filter(
      (r) => r.policy === "dated_alias_unverified_history",
    ).length;
    const fr1793 = gnRows.filter((r) => r.policy === "fr_1793_attestation").length;
    assert.equal(historicFlag, countsJson.historic_flag);
    assert.equal(datedUnverified, countsJson.dated_alias_unverified_history);
    assert.equal(fr1793, countsJson.fr_1793_attestation);

    const unlinkedGn = gnRows.filter((r) => r.target === null).length;
    assert.equal(unlinkedGn, countsJson.unlinked_geonames_ids);

    const distinctGnisIds = new Set(layers.gnisVariants!.map((r) => r.gnisFeatureId));
    assert.equal(distinctGnisIds.size, countsJson.gnis_ids_with_variant_rows);
  });

  it("resolves reviewed primary examples with split/collision/boundary warnings", () => {
    const kamiku = engine.search({ verbatimLocality: "上九一色村", countryCode: "JP" });
    assert.equal(kamiku.status, "needs_review");
    const kamikuReviewed = kamiku.candidates.find(
      (c) => c.sourceNamespace === "reviewed_examples",
    )!;
    assert.ok(kamikuReviewed);
    assert.deepEqual(kamikuReviewed.currentReferences, ["甲府市", "富士河口湖町"]);
    assert.ok(kamikuReviewed.warnings.includes("multiple_successors_or_targets"));

    const kamogawa = engine.search({ verbatimLocality: "旧鴨川市", countryCode: "JP" });
    const kamoRev = kamogawa.candidates.find((c) => c.sourceNamespace === "reviewed_examples")!;
    assert.equal(kamoRev.relation, "same_name_boundary_change");
    assert.ok(kamoRev.warnings.includes("same_name_does_not_imply_same_boundary"));

    const kontum = engine.search({
      verbatimLocality: "Kon Tum",
      countryCode: "VN",
      eventDate: "2023-08",
    });
    assert.equal(kontum.eventDate, "2023-08");
    assert.equal(kontum.status, "needs_review");
    const ktRev = kontum.candidates.find((c) => c.sourceNamespace === "reviewed_examples")!;
    assert.deepEqual(ktRev.currentReferences, ["Kon Tum Province", "Kon Tum City"]);
    assert.ok(ktRev.warnings.includes("ambiguous_admin_level"));

    const valdez = engine.search({
      verbatimLocality: "Valdez-Cordova Census Area",
      countryCode: "US",
    });
    const valRev = valdez.candidates.find((c) => c.sourceNamespace === "reviewed_examples")!;
    assert.deepEqual(valRev.currentReferences, ["Chugach Census Area", "Copper River Census Area"]);

    const pretoria = engine.search({ verbatimLocality: "Pretoria", countryCode: "ZA" });
    const pretRev = pretoria.candidates.find((c) => c.sourceNamespace === "reviewed_examples")!;
    assert.equal(pretRev.relation, "city_vs_municipality");
    assert.ok(pretRev.warnings.includes("nested_admin_unit_not_simple_rename"));

    const mtCook = engine.search({ verbatimLocality: "Mount Cook", countryCode: "NZ" });
    const cookRev = mtCook.candidates.find((c) => c.sourceNamespace === "reviewed_examples")!;
    assert.equal(cookRev.relation, "historical_name_collision");
    assert.deepEqual(cookRev.currentReferences, ["Mount Stokes", "Aoraki / Mount Cook"]);

    const czech = engine.search({ verbatimLocality: "Czechoslovakia" });
    const czRev = czech.candidates.find((c) => c.sourceNamespace === "reviewed_examples")!;
    assert.deepEqual(czRev.currentReferences, ["Czechia", "Slovakia"]);
  });

  it("preserves official Swiss BFS many-to-many edges, INSEE COG warnings, JP GeoNLP, and US GNIS historical", () => {
    // Swiss BFS: MutationNumber 1002 has 2 rows (Lüterkofen & Ichertswil -> Lüterkofen-Ichertswil)
    const mut1002 = layers.swissBfs!.filter((r) => r.mutationNumber === "1002");
    assert.equal(mut1002.length, 2);
    const luter = engine.search({ verbatimLocality: "Lüterkofen", countryCode: "CH" });
    assert.equal(luter.status, "needs_review");
    assert.ok(
      luter.candidates.some(
        (c) =>
          c.sourceNamespace === "ch_bfs_mutations" &&
          c.currentReferences.includes("Lüterkofen-Ichertswil"),
      ),
    );

    // French INSEE commune movement + country COG warning
    const rignat = engine.search({ verbatimLocality: "Rignat", countryCode: "FR" });
    assert.ok(
      rignat.candidates.some(
        (c) =>
          c.sourceNamespace === "insee_cog_2026_commune" &&
          c.relation === "insee_mod_34" &&
          c.currentReferences.includes("Bohas-Meyriat-Rignat"),
      ),
    );
    const islande = engine.search({ verbatimLocality: "Royaume d’Islande" });
    const islCand = islande.candidates.find((c) => c.sourceNamespace === "insee_cog_pays_1943");
    assert.ok(islCand);
    assert.ok(islCand.warnings.includes("cog_period_not_legal_rename_date"));

    // Japan GeoNLP historic city names (strips trailing '/' from suffix)
    const sapporo = engine.search({ verbatimLocality: "札幌市", countryCode: "JP" });
    assert.ok(
      sapporo.candidates.some(
        (c) =>
          c.sourceNamespace === "jp_geonlp_historic_city" &&
          c.sourceId === "01100A1972" &&
          c.dateVerbatim.startsWith("1972-04-01"),
      ),
    );

    // US GNIS historical features (never fabricates modern successor)
    const amanda = engine.search({
      verbatimLocality: "Amanda Gulch (historical)",
      countryCode: "US",
    });
    const amCand = amanda.candidates.find(
      (c) => c.sourceNamespace === "us_gnis_historical_features",
    )!;
    assert.ok(amCand);
    assert.deepEqual(amCand.currentReferences, []);
    assert.ok(amCand.warnings.includes("db_date_not_disappearance_date"));
  });

  it("keeps GeoNames and GNIS variant warnings explicit with zero coordinates", () => {
    const jabal = engine.search({ verbatimLocality: "Jabal Yibir", countryCode: "AE" });
    assert.equal(jabal.status, "needs_review");
    assert.ok(jabal.warnings.includes("current_country_code_not_historical_sovereignty"));
    assert.ok(jabal.warnings.includes("no_national_event_table_for_country"));
    assert.ok(jabal.countryStatus);
    assert.equal(
      jabal.countryStatus.localPublicEvidenceInThisBundle,
      "no_national_event_table_included",
    );

    const brawly = engine.search({ verbatimLocality: "Brawly Wash", countryCode: "US" });
    const gnisCand = brawly.candidates.find((c) => c.sourceNamespace === "us_gnis_variants")!;
    assert.ok(gnisCand);
    assert.deepEqual(gnisCand.currentReferences, ["Brawley Wash"]);
    assert.ok(gnisCand.warnings.includes("publication_date_is_not_rename_date"));

    // Verify no coordinate keys leaked into search results
    const serialized = JSON.stringify([jabal, brawly]);
    for (const forbidden of ['"lat":', '"lon":', '"latitude":', '"longitude":']) {
      assert.equal(serialized.includes(forbidden), false, `Found forbidden key ${forbidden}`);
    }

    // Publication/DB dates must NEVER be treated as valid_period matches -> temporalMatch === "unknown"
    assert.equal(gnisCand.evidenceDateKind, "publication_date");
    assert.equal(gnisCand.temporalMatch, "unknown");
  });

  it("evaluates half-open temporalMatch [1900-01-01, 1920-07-01) and distinguishes unloaded layers from no_match", () => {
    const syntheticHistEngine = createWorldHistoryEngine({
      jpHistoricCities: [
        {
          recordId: "syn-jp-1",
          geolodId: "G1",
          entryId: "E1",
          body: "試験",
          bodyVariants: [],
          suffix: "村/",
          cleanSuffix: "村",
          prefname: "試験県",
          countyname: "試験郡",
          neClass: "市区町村",
          hypernym: "試験県/試験郡",
          code: "99999",
          validFrom: "1900-01-01",
          validTo: "1920-07-01",
          source: "https://example.org",
        },
      ],
    });

    const w1919 = syntheticHistEngine.search({ verbatimLocality: "試験村", eventDate: "1919" });
    assert.equal(w1919.candidates[0]?.evidenceDateKind, "valid_period");
    assert.equal(w1919.candidates[0]?.temporalMatch, "within");

    const w1920 = syntheticHistEngine.search({ verbatimLocality: "試験村", eventDate: "1920" });
    assert.equal(w1920.candidates[0]?.temporalMatch, "overlaps");
    assert.ok(w1920.warnings.includes("temporal_partial_overlap"));

    const wEndDay = syntheticHistEngine.search({
      verbatimLocality: "試験村",
      eventDate: "1920-07-01",
    });
    assert.equal(wEndDay.candidates[0]?.temporalMatch, "outside");
    assert.ok(wEndDay.warnings.includes("temporal_outside_valid_period"));

    // Unloaded layer emits layer_not_loaded vs regular no_match when layers are loaded
    const emptyEngine = createWorldHistoryEngine({});
    const unloaded = emptyEngine.search({ verbatimLocality: "試験村" });
    assert.equal(unloaded.status, "no_match");
    assert.ok(unloaded.warnings.includes("layer_not_loaded"));
    assert.deepEqual(unloaded.loadedLayers, []);

    const loadedNoMatch = syntheticHistEngine.search({ verbatimLocality: "存在しない村" });
    assert.equal(loadedNoMatch.status, "no_match");
    assert.equal(loadedNoMatch.warnings.includes("layer_not_loaded"), false);
  });
});
