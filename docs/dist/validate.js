import { parseBoundaryStartDay } from "./date.js";
import { normalizeCountryCode, normalizeSearchKey } from "./normalize.js";
import { DatasetValidationError, VALID_FEATURE_TYPES, } from "./types.js";
const VALID_FEATURE_TYPE_SET = new Set(VALID_FEATURE_TYPES);
const VALID_MATCH_TYPES = new Set(["canonical", "alias", "historical"]);
function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}
function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}
export function validateDataset(input) {
    const issues = [];
    if (!isRecord(input)) {
        throw new DatasetValidationError(["dataset must be an object"]);
    }
    // 1. Validate manifest
    if (!isRecord(input.manifest)) {
        issues.push("manifest must be an object");
    }
    else {
        const manifestFields = [
            "schemaVersion",
            "datasetId",
            "dataVersion",
            "sourceDescription",
            "redistributionTerms",
        ];
        for (const field of manifestFields) {
            if (!isNonEmptyString(input.manifest[field])) {
                issues.push(`manifest.${field} must be a non-empty string`);
            }
        }
    }
    const placesRaw = input.places;
    const namesRaw = input.names;
    const successorsRaw = input.successorRelations;
    const countryAliasesRaw = input.countryAliases;
    if (!Array.isArray(placesRaw))
        issues.push("places must be an array");
    if (!Array.isArray(namesRaw))
        issues.push("names must be an array");
    if (!Array.isArray(successorsRaw))
        issues.push("successorRelations must be an array");
    if (!Array.isArray(countryAliasesRaw))
        issues.push("countryAliases must be an array");
    if (issues.length > 0) {
        throw new DatasetValidationError(issues);
    }
    const recordIds = new Set();
    const registerRecordId = (recordId, context) => {
        if (!isNonEmptyString(recordId)) {
            issues.push(`${context}.recordId must be a non-empty string`);
            return;
        }
        if (recordIds.has(recordId)) {
            issues.push(`duplicate recordId "${recordId}" at ${context}`);
            return;
        }
        recordIds.add(recordId);
    };
    // 2. Validate places
    const placeIds = new Set();
    placesRaw.forEach((entry, idx) => {
        const ctx = `places[${idx}]`;
        if (!isRecord(entry)) {
            issues.push(`${ctx} must be an object`);
            return;
        }
        registerRecordId(entry.recordId, ctx);
        if (!isNonEmptyString(entry.placeId)) {
            issues.push(`${ctx}.placeId must be a non-empty string`);
        }
        else if (placeIds.has(entry.placeId)) {
            issues.push(`duplicate placeId "${entry.placeId}" at ${ctx}`);
        }
        else {
            placeIds.add(entry.placeId);
        }
        if (!isNonEmptyString(entry.name)) {
            issues.push(`${ctx}.name must be a non-empty string`);
        }
        if (!isNonEmptyString(entry.countryCode) || normalizeCountryCode(entry.countryCode).length === 0) {
            issues.push(`${ctx}.countryCode must be a non-empty string`);
        }
        if (!Array.isArray(entry.adminPath) ||
            entry.adminPath.some((segment) => !isNonEmptyString(segment))) {
            issues.push(`${ctx}.adminPath must be an array of non-empty strings`);
        }
        if (typeof entry.featureType !== "string" ||
            !VALID_FEATURE_TYPE_SET.has(entry.featureType)) {
            issues.push(`${ctx}.featureType is invalid: ${String(entry.featureType)}`);
        }
    });
    // 3. Validate names
    namesRaw.forEach((entry, idx) => {
        const ctx = `names[${idx}]`;
        if (!isRecord(entry)) {
            issues.push(`${ctx} must be an object`);
            return;
        }
        registerRecordId(entry.recordId, ctx);
        if (!isNonEmptyString(entry.placeId)) {
            issues.push(`${ctx}.placeId must be a non-empty string`);
        }
        else if (!placeIds.has(entry.placeId)) {
            issues.push(`dangling placeId "${entry.placeId}" at ${ctx}`);
        }
        if (!isNonEmptyString(entry.name) || normalizeSearchKey(entry.name).length === 0) {
            issues.push(`${ctx}.name must be a non-empty string`);
        }
        if (typeof entry.nameType !== "string" ||
            !VALID_MATCH_TYPES.has(entry.nameType)) {
            issues.push(`${ctx}.nameType is invalid: ${String(entry.nameType)}`);
        }
        let validFromDay = null;
        let validToDay = null;
        if (entry.validFrom !== undefined) {
            if (typeof entry.validFrom !== "string") {
                issues.push(`${ctx}.validFrom must be a string`);
            }
            else {
                validFromDay = parseBoundaryStartDay(entry.validFrom);
                if (validFromDay === null) {
                    issues.push(`${ctx}.validFrom is not a valid date: "${entry.validFrom}"`);
                }
            }
        }
        if (entry.validToExclusive !== undefined) {
            if (typeof entry.validToExclusive !== "string") {
                issues.push(`${ctx}.validToExclusive must be a string`);
            }
            else {
                validToDay = parseBoundaryStartDay(entry.validToExclusive);
                if (validToDay === null) {
                    issues.push(`${ctx}.validToExclusive is not a valid date: "${entry.validToExclusive}"`);
                }
            }
        }
        if (validFromDay !== null && validToDay !== null && validFromDay >= validToDay) {
            issues.push(`${ctx} has invalid reversed or empty interval: validFrom "${entry.validFrom}" >= validToExclusive "${entry.validToExclusive}"`);
        }
    });
    // 4. Validate successorRelations
    successorsRaw.forEach((entry, idx) => {
        const ctx = `successorRelations[${idx}]`;
        if (!isRecord(entry)) {
            issues.push(`${ctx} must be an object`);
            return;
        }
        registerRecordId(entry.recordId, ctx);
        if (!isNonEmptyString(entry.fromPlaceId)) {
            issues.push(`${ctx}.fromPlaceId must be a non-empty string`);
        }
        else if (!placeIds.has(entry.fromPlaceId)) {
            issues.push(`dangling fromPlaceId "${entry.fromPlaceId}" at ${ctx}`);
        }
        if (!isNonEmptyString(entry.toPlaceId)) {
            issues.push(`${ctx}.toPlaceId must be a non-empty string`);
        }
        else if (!placeIds.has(entry.toPlaceId)) {
            issues.push(`dangling toPlaceId "${entry.toPlaceId}" at ${ctx}`);
        }
        if (isNonEmptyString(entry.fromPlaceId) &&
            isNonEmptyString(entry.toPlaceId) &&
            entry.fromPlaceId === entry.toPlaceId) {
            issues.push(`${ctx} cannot reference the same placeId as both from and to`);
        }
        if (typeof entry.effectiveFrom !== "string") {
            issues.push(`${ctx}.effectiveFrom must be a string`);
        }
        else if (parseBoundaryStartDay(entry.effectiveFrom) === null) {
            issues.push(`${ctx}.effectiveFrom is not a valid date: "${entry.effectiveFrom}"`);
        }
    });
    // 5. Validate countryAliases
    countryAliasesRaw.forEach((entry, idx) => {
        const ctx = `countryAliases[${idx}]`;
        if (!isRecord(entry)) {
            issues.push(`${ctx} must be an object`);
            return;
        }
        registerRecordId(entry.recordId, ctx);
        if (!isNonEmptyString(entry.countryCode) || normalizeCountryCode(entry.countryCode).length === 0) {
            issues.push(`${ctx}.countryCode must be a non-empty string`);
        }
        if (!isNonEmptyString(entry.alias) || normalizeSearchKey(entry.alias).length === 0) {
            issues.push(`${ctx}.alias must be a non-empty string`);
        }
    });
    if (issues.length > 0) {
        throw new DatasetValidationError(issues);
    }
    return input;
}
