import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

import { getWorldHistoryDataDir } from "specimen-world-history-data/node";

import {
  parseCountryResearchStatusTsv,
  parseGeonamesHistoryTsv,
  parseGnisVariantsTsv,
  parseInseeCommuneMovementsTsv,
  parseInseeCountriesTsv,
  parseJpHistoricCitiesTsv,
  parseReviewedExamplesTsv,
  parseSwissBfsMutationsTsv,
  parseUsGnisHistoricalFeaturesTsv,
  type WorldHistoryLayers,
} from "../src/world-history.js";

export type LoadWorldHistoryOptions = Readonly<{
  reviewedExamples?: boolean;
  countryStatus?: boolean;
  inseeCommunes?: boolean;
  inseeCountries?: boolean;
  swissBfs?: boolean;
  jpHistoricCities?: boolean;
  usGnisHistorical?: boolean;
  geonamesHistory?: boolean;
  gnisVariants?: boolean;
}>;

function readUtf8(filePath: string): string {
  if (filePath.endsWith(".gz")) {
    return gunzipSync(readFileSync(filePath)).toString("utf8");
  }
  return readFileSync(filePath, "utf8");
}

/**
 * Loads selected layers from an extracted `01-Specimen-Locality-World-History-v3` directory.
 * Defaults to loading every layer.
 */
export function loadWorldHistoryBundleFromDir(
  dirPath: string = getWorldHistoryDataDir(),
  options?: LoadWorldHistoryOptions,
): WorldHistoryLayers {
  const loadAll = options === undefined;
  const layers: {
    reviewedExamples?: ReturnType<typeof parseReviewedExamplesTsv>;
    countryStatus?: ReturnType<typeof parseCountryResearchStatusTsv>;
    inseeCommunes?: ReturnType<typeof parseInseeCommuneMovementsTsv>;
    inseeCountries?: ReturnType<typeof parseInseeCountriesTsv>;
    swissBfs?: ReturnType<typeof parseSwissBfsMutationsTsv>;
    jpHistoricCities?: ReturnType<typeof parseJpHistoricCitiesTsv>;
    usGnisHistorical?: ReturnType<typeof parseUsGnisHistoricalFeaturesTsv>;
    geonamesHistory?: ReturnType<typeof parseGeonamesHistoryTsv>;
    gnisVariants?: ReturnType<typeof parseGnisVariantsTsv>;
  } = {};

  if (loadAll || options.reviewedExamples) {
    layers.reviewedExamples = parseReviewedExamplesTsv(
      readUtf8(join(dirPath, "evidence", "v1", "reviewed-examples.tsv")),
    );
  }
  if (loadAll || options.countryStatus) {
    layers.countryStatus = parseCountryResearchStatusTsv(
      readUtf8(join(dirPath, "country-research-status.tsv")),
    );
  }
  if (loadAll || options.inseeCommunes) {
    layers.inseeCommunes = parseInseeCommuneMovementsTsv(
      readUtf8(join(dirPath, "evidence", "v1", "v_mvt_commune_2026.tsv")),
    );
  }
  if (loadAll || options.inseeCountries) {
    layers.inseeCountries = parseInseeCountriesTsv(
      readUtf8(join(dirPath, "evidence", "v1", "v_pays_et_territoire_depuis_1943.tsv")),
    );
  }
  if (loadAll || options.swissBfs) {
    layers.swissBfs = parseSwissBfsMutationsTsv(
      readUtf8(join(dirPath, "evidence", "v2", "ch-bfs-mutation-edges.tsv")),
    );
  }
  if (loadAll || options.jpHistoricCities) {
    layers.jpHistoricCities = parseJpHistoricCitiesTsv(
      readUtf8(join(dirPath, "evidence", "v2", "jp-geonlp-historic-city-names.tsv.gz")),
    );
  }
  if (loadAll || options.usGnisHistorical) {
    layers.usGnisHistorical = parseUsGnisHistoricalFeaturesTsv(
      readUtf8(join(dirPath, "evidence", "v2", "us-gnis-historical-features.tsv.gz")),
    );
  }
  if (loadAll || options.geonamesHistory) {
    layers.geonamesHistory = parseGeonamesHistoryTsv(
      readUtf8(join(dirPath, "geonames-history-candidates.tsv.gz")),
      readUtf8(join(dirPath, "geonames-history-targets.tsv.gz")),
    );
  }
  if (loadAll || options.gnisVariants) {
    layers.gnisVariants = parseGnisVariantsTsv(
      readUtf8(join(dirPath, "gnis-variant-attestations.tsv.gz")),
      readUtf8(join(dirPath, "gnis-variant-lookup-official.tsv.gz")),
    );
  }

  return Object.freeze(layers);
}
