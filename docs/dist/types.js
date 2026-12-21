export const VALID_FEATURE_TYPES = [
    "mountain",
    "river",
    "island",
    "locality",
    "municipality",
    "other",
];
export class DatasetValidationError extends Error {
    issues;
    constructor(issues) {
        super(`Invalid locality dataset: ${issues.join("; ")}`);
        this.name = "DatasetValidationError";
        this.issues = Object.freeze([...issues]);
    }
}
