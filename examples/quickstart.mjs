import { createWorldHistoryEngine } from "specimen-locality-kit";
import { loadWorldHistoryBundleFromDir } from "specimen-locality-kit/node";

const layers = loadWorldHistoryBundleFromDir(undefined, { reviewedExamples: true, countryStatus: true });
const engine = createWorldHistoryEngine(layers);
const result = engine.search({ verbatimLocality: "上九一色村", countryCode: "JP" });
console.log(result.status, result.candidates[0].currentReferences.join(", "));
