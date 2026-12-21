export type FeatureType =
  | "mountain"
  | "river"
  | "island"
  | "locality"
  | "municipality"
  | "other";

export const VALID_FEATURE_TYPES: readonly FeatureType[] = [
  "mountain",
  "river",
  "island",
  "locality",
  "municipality",
  "other",
];

export type LocalityQuery = Readonly<{
  verbatimLocality: string;
  countryCode?: string;
  countryText?: string;
  featureType?: FeatureType;
  eventDate?: string;
  limit?: number;
}>;

export type SourceRef = Readonly<{
  datasetId: string;
  recordId: string;
}>;

export type ModernReference = Readonly<{
  placeId: string;
  name: string;
  effectiveFrom: string;
  source: SourceRef;
}>;

export type MatchType = "canonical" | "alias" | "historical";

export type Candidate = Readonly<{
  placeId: string;
  name: string;
  countryCode: string;
  adminPath: readonly string[];
  featureType: FeatureType;
  matchedName: string;
  matchType: MatchType;
  reasonCodes: readonly string[];
  source: SourceRef;
  modernReferences: readonly ModernReference[];
}>;

export type SearchStatus =
  | "candidates"
  | "needs_review"
  | "no_match"
  | "invalid_input";

export type SearchResult = Readonly<{
  verbatimLocality: string;
  eventDate?: string;
  status: SearchStatus;
  warnings: readonly string[];
  candidates: readonly Candidate[];
  totalCandidates: number;
  dataVersion: string;
}>;

export type DatasetManifest = Readonly<{
  schemaVersion: string;
  datasetId: string;
  dataVersion: string;
  sourceDescription: string;
  redistributionTerms: string;
}>;

export type PlaceRecord = Readonly<{
  recordId: string;
  placeId: string;
  name: string;
  countryCode: string;
  adminPath: readonly string[];
  featureType: FeatureType;
}>;

export type NameRecord = Readonly<{
  recordId: string;
  placeId: string;
  name: string;
  nameType: MatchType;
  validFrom?: string;
  validToExclusive?: string;
}>;

export type SuccessorRelationRecord = Readonly<{
  recordId: string;
  fromPlaceId: string;
  toPlaceId: string;
  effectiveFrom: string;
}>;

export type CountryAliasRecord = Readonly<{
  recordId: string;
  countryCode: string;
  alias: string;
}>;

export type LocalityDataset = Readonly<{
  manifest: DatasetManifest;
  places: readonly PlaceRecord[];
  names: readonly NameRecord[];
  successorRelations: readonly SuccessorRelationRecord[];
  countryAliases: readonly CountryAliasRecord[];
}>;

export type LocalityEngine = Readonly<{
  search: (query: LocalityQuery) => SearchResult;
}>;

export class DatasetValidationError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Invalid locality dataset: ${issues.join("; ")}`);
    this.name = "DatasetValidationError";
    this.issues = Object.freeze([...issues]);
  }
}
