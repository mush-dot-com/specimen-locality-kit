import { evaluateHistoricalInterval, parseBoundaryStartDay, parseDateInterval, } from "./date.js";
import { compareCodePoint, normalizeCountryCode, normalizeSearchKey, } from "./normalize.js";
import { VALID_FEATURE_TYPES, } from "./types.js";
import { validateDataset } from "./validate.js";
const DEFAULT_LIMIT = 20;
const MIN_LIMIT = 1;
const MAX_LIMIT = 50;
const VALID_FEATURE_TYPE_SET = new Set(VALID_FEATURE_TYPES);
function isCautionHistoricalStatus(status) {
    return (status === "historical_period_partial_overlap" ||
        status === "historical_period_outside" ||
        status === "historical_date_unspecified");
}
function makeInvalidResult(verbatimLocality, eventDate, dataVersion, warnings) {
    const base = {
        verbatimLocality,
        ...(eventDate !== undefined ? { eventDate } : {}),
        status: "invalid_input",
        warnings: Object.freeze([...warnings]),
        candidates: Object.freeze([]),
        totalCandidates: 0,
        dataVersion,
    };
    return Object.freeze(base);
}
function makeNeedsReviewEmpty(verbatimLocality, eventDate, dataVersion, warnings) {
    const base = {
        verbatimLocality,
        ...(eventDate !== undefined ? { eventDate } : {}),
        status: "needs_review",
        warnings: Object.freeze([...warnings]),
        candidates: Object.freeze([]),
        totalCandidates: 0,
        dataVersion,
    };
    return Object.freeze(base);
}
export function createLocalityEngine(dataset) {
    const validated = validateDataset(dataset);
    const { datasetId, dataVersion } = validated.manifest;
    const placesById = new Map();
    const knownCountryCodes = new Set();
    for (const place of validated.places) {
        const normalizedCountry = normalizeCountryCode(place.countryCode);
        knownCountryCodes.add(normalizedCountry);
        placesById.set(place.placeId, Object.freeze({
            recordId: place.recordId,
            placeId: place.placeId,
            name: place.name,
            countryCode: normalizedCountry,
            adminPath: Object.freeze([...place.adminPath]),
            featureType: place.featureType,
        }));
    }
    const countryAliasIndex = new Map();
    for (const aliasRecord of validated.countryAliases) {
        const code = normalizeCountryCode(aliasRecord.countryCode);
        knownCountryCodes.add(code);
        const key = normalizeSearchKey(aliasRecord.alias);
        let codes = countryAliasIndex.get(key);
        if (!codes) {
            codes = new Set();
            countryAliasIndex.set(key, codes);
        }
        codes.add(code);
    }
    const nameIndex = new Map();
    for (const nameRecord of validated.names) {
        const key = normalizeSearchKey(nameRecord.name);
        const indexed = Object.freeze({
            recordId: nameRecord.recordId,
            placeId: nameRecord.placeId,
            name: nameRecord.name,
            nameType: nameRecord.nameType,
            validFromDay: nameRecord.validFrom !== undefined ? parseBoundaryStartDay(nameRecord.validFrom) : null,
            validToExclusiveDay: nameRecord.validToExclusive !== undefined
                ? parseBoundaryStartDay(nameRecord.validToExclusive)
                : null,
        });
        let list = nameIndex.get(key);
        if (!list) {
            list = [];
            nameIndex.set(key, list);
        }
        list.push(indexed);
    }
    // Sort successor relations deterministically per fromPlaceId
    const successorsByFromId = new Map();
    const rawSuccessorsByFromId = new Map();
    for (const rel of validated.successorRelations) {
        const target = placesById.get(rel.toPlaceId);
        const entry = {
            placeId: target.placeId,
            name: target.name,
            effectiveFrom: rel.effectiveFrom,
            source: Object.freeze({ datasetId, recordId: rel.recordId }),
        };
        let list = rawSuccessorsByFromId.get(rel.fromPlaceId);
        if (!list) {
            list = [];
            rawSuccessorsByFromId.set(rel.fromPlaceId, list);
        }
        list.push(entry);
    }
    for (const [fromPlaceId, list] of rawSuccessorsByFromId.entries()) {
        list.sort((a, b) => {
            const dateCmp = compareCodePoint(a.effectiveFrom, b.effectiveFrom);
            if (dateCmp !== 0)
                return dateCmp;
            const idCmp = compareCodePoint(a.placeId, b.placeId);
            if (idCmp !== 0)
                return idCmp;
            return compareCodePoint(a.source.recordId, b.source.recordId);
        });
        successorsByFromId.set(fromPlaceId, Object.freeze(list.map((item) => Object.freeze(item))));
    }
    const emptyModernRefs = Object.freeze([]);
    function evaluateMatch(entry, place, queryInterval) {
        if (entry.nameType === "canonical") {
            return {
                place,
                entry,
                tier: 1,
                reasonCodes: Object.freeze(["exact_canonical_match"]),
                historicalStatus: null,
            };
        }
        if (entry.nameType === "alias") {
            return {
                place,
                entry,
                tier: 2,
                reasonCodes: Object.freeze(["exact_alias_match"]),
                historicalStatus: null,
            };
        }
        const histStatus = evaluateHistoricalInterval(queryInterval, entry.validFromDay, entry.validToExclusiveDay);
        const tier = histStatus === "historical_period_match" ? 0 : 3;
        return {
            place,
            entry,
            tier,
            reasonCodes: Object.freeze(["exact_historical_match", histStatus]),
            historicalStatus: histStatus,
        };
    }
    function search(query) {
        const rawLocality = query?.verbatimLocality;
        const rawEventDate = query?.eventDate;
        const verbatimLocality = typeof rawLocality === "string" ? rawLocality : "";
        const preservedEventDate = typeof rawEventDate === "string" ? rawEventDate : undefined;
        const inputWarnings = [];
        if (typeof rawLocality !== "string" || rawLocality.trim().length === 0) {
            inputWarnings.push("invalid_verbatim_locality");
        }
        if (query?.countryCode !== undefined && typeof query.countryCode !== "string") {
            inputWarnings.push("invalid_country_code");
        }
        if (query?.countryText !== undefined && typeof query.countryText !== "string") {
            inputWarnings.push("invalid_country_text");
        }
        let featureTypeFilter;
        if (query?.featureType !== undefined) {
            if (typeof query.featureType !== "string" ||
                !VALID_FEATURE_TYPE_SET.has(query.featureType)) {
                inputWarnings.push("invalid_feature_type");
            }
            else {
                featureTypeFilter = query.featureType;
            }
        }
        let queryInterval = null;
        if (rawEventDate !== undefined) {
            if (typeof rawEventDate !== "string") {
                inputWarnings.push("invalid_event_date");
            }
            else {
                const parsed = parseDateInterval(rawEventDate);
                if (parsed === null) {
                    inputWarnings.push("invalid_event_date");
                }
                else {
                    queryInterval = parsed;
                }
            }
        }
        let limit = DEFAULT_LIMIT;
        if (query?.limit !== undefined) {
            if (typeof query.limit !== "number" ||
                !Number.isInteger(query.limit) ||
                query.limit < MIN_LIMIT ||
                query.limit > MAX_LIMIT) {
                inputWarnings.push("invalid_limit");
            }
            else {
                limit = query.limit;
            }
        }
        if (inputWarnings.length > 0) {
            return makeInvalidResult(verbatimLocality, preservedEventDate, dataVersion, inputWarnings);
        }
        // Resolve explicit country filters (never silently ignore unknown/ambiguous country)
        let resolvedCodeFromCode = null;
        if (query.countryCode !== undefined && query.countryCode.trim().length > 0) {
            const normalized = normalizeCountryCode(query.countryCode);
            if (!knownCountryCodes.has(normalized)) {
                return makeNeedsReviewEmpty(verbatimLocality, preservedEventDate, dataVersion, [
                    "unknown_country",
                ]);
            }
            resolvedCodeFromCode = normalized;
        }
        let resolvedCodeFromText = null;
        if (query.countryText !== undefined && query.countryText.trim().length > 0) {
            const key = normalizeSearchKey(query.countryText);
            const matchedCodes = countryAliasIndex.get(key);
            if (!matchedCodes || matchedCodes.size === 0) {
                return makeNeedsReviewEmpty(verbatimLocality, preservedEventDate, dataVersion, [
                    "unknown_country",
                ]);
            }
            if (matchedCodes.size > 1) {
                return makeNeedsReviewEmpty(verbatimLocality, preservedEventDate, dataVersion, [
                    "ambiguous_country",
                ]);
            }
            resolvedCodeFromText = matchedCodes.values().next().value ?? null;
        }
        if (resolvedCodeFromCode !== null &&
            resolvedCodeFromText !== null &&
            resolvedCodeFromCode !== resolvedCodeFromText) {
            return makeNeedsReviewEmpty(verbatimLocality, preservedEventDate, dataVersion, [
                "country_conflict",
            ]);
        }
        const countryFilter = resolvedCodeFromCode ?? resolvedCodeFromText;
        // Exact match on normalized key
        const searchKey = normalizeSearchKey(verbatimLocality);
        const matchingNames = nameIndex.get(searchKey);
        if (!matchingNames || matchingNames.length === 0) {
            return Object.freeze({
                verbatimLocality,
                ...(preservedEventDate !== undefined ? { eventDate: preservedEventDate } : {}),
                status: "no_match",
                warnings: Object.freeze([]),
                candidates: Object.freeze([]),
                totalCandidates: 0,
                dataVersion,
            });
        }
        // Group matches by placeId, selecting best representative by (tier, recordId)
        const bestByPlaceId = new Map();
        for (const entry of matchingNames) {
            const place = placesById.get(entry.placeId);
            if (countryFilter !== null && place.countryCode !== countryFilter) {
                continue;
            }
            if (featureTypeFilter !== undefined && place.featureType !== featureTypeFilter) {
                continue;
            }
            const evaluation = evaluateMatch(entry, place, queryInterval);
            const existing = bestByPlaceId.get(place.placeId);
            if (!existing) {
                bestByPlaceId.set(place.placeId, evaluation);
                continue;
            }
            if (evaluation.tier < existing.tier ||
                (evaluation.tier === existing.tier &&
                    compareCodePoint(evaluation.entry.recordId, existing.entry.recordId) < 0)) {
                bestByPlaceId.set(place.placeId, evaluation);
            }
        }
        if (bestByPlaceId.size === 0) {
            return Object.freeze({
                verbatimLocality,
                ...(preservedEventDate !== undefined ? { eventDate: preservedEventDate } : {}),
                status: "no_match",
                warnings: Object.freeze([]),
                candidates: Object.freeze([]),
                totalCandidates: 0,
                dataVersion,
            });
        }
        const sortedEvaluations = [...bestByPlaceId.values()].sort((a, b) => {
            if (a.tier !== b.tier) {
                return a.tier - b.tier;
            }
            return compareCodePoint(a.place.placeId, b.place.placeId);
        });
        const totalCandidates = sortedEvaluations.length;
        const warningsSet = new Set();
        const warnings = [];
        const addWarning = (code) => {
            if (!warningsSet.has(code)) {
                warningsSet.add(code);
                warnings.push(code);
            }
        };
        if (totalCandidates > 1) {
            addWarning("multiple_candidates");
        }
        let hasHistoricalCaution = false;
        for (const item of sortedEvaluations) {
            if (isCautionHistoricalStatus(item.historicalStatus)) {
                hasHistoricalCaution = true;
                addWarning(item.historicalStatus);
            }
        }
        if (totalCandidates > limit) {
            addWarning("results_truncated");
        }
        const status = totalCandidates > 1 || hasHistoricalCaution ? "needs_review" : "candidates";
        const candidates = sortedEvaluations.slice(0, limit).map((item) => Object.freeze({
            placeId: item.place.placeId,
            name: item.place.name,
            countryCode: item.place.countryCode,
            adminPath: item.place.adminPath,
            featureType: item.place.featureType,
            matchedName: item.entry.name,
            matchType: item.entry.nameType,
            reasonCodes: item.reasonCodes,
            source: Object.freeze({ datasetId, recordId: item.entry.recordId }),
            modernReferences: successorsByFromId.get(item.place.placeId) ?? emptyModernRefs,
        }));
        return Object.freeze({
            verbatimLocality,
            ...(preservedEventDate !== undefined ? { eventDate: preservedEventDate } : {}),
            status,
            warnings: Object.freeze(warnings),
            candidates: Object.freeze(candidates),
            totalCandidates,
            dataVersion,
        });
    }
    return Object.freeze({ search });
}
