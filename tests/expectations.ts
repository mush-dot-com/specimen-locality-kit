import type { LocalityQuery, SearchStatus } from "../src/types.js";

export type ExpectedCandidateSummary = Readonly<{
  placeId: string;
  name: string;
  countryCode: string;
  matchType: "canonical" | "alias" | "historical";
  reasonCodes: readonly string[];
  sourceRecordId: string;
  modernReferencePlaceIds?: readonly string[];
}>;

export type ExpectationCase = Readonly<{
  id: string;
  query: LocalityQuery;
  expected: Readonly<{
    verbatimLocality: string;
    eventDate?: string;
    status: SearchStatus;
    warnings: readonly string[];
    totalCandidates: number;
    dataVersion: string;
    candidates: readonly ExpectedCandidateSummary[];
  }>;
}>;

export const SYNTHETIC_DATA_VERSION = "0.1.0-synthetic.1";
export const SYNTHETIC_DATASET_ID = "synthetic-specimen-locality-v0.1";

export const PARITY_CASES: readonly ExpectationCase[] = [
  {
    id: "L01-no-country",
    query: { verbatimLocality: "Mount Aoba" },
    expected: {
      verbatimLocality: "Mount Aoba",
      status: "needs_review",
      warnings: ["multiple_candidates"],
      totalCandidates: 2,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:mt-aoba-fr",
          name: "Mount Aoba",
          countryCode: "FR",
          matchType: "canonical",
          reasonCodes: ["exact_canonical_match"],
          sourceRecordId: "rec-name-002",
        },
        {
          placeId: "syn:place:mt-aoba-jp",
          name: "Mount Aoba",
          countryCode: "JP",
          matchType: "canonical",
          reasonCodes: ["exact_canonical_match"],
          sourceRecordId: "rec-name-001",
        },
      ],
    },
  },
  {
    id: "L01-with-lowercase-country",
    query: { verbatimLocality: "Mount Aoba", countryCode: "jp" },
    expected: {
      verbatimLocality: "Mount Aoba",
      status: "candidates",
      warnings: [],
      totalCandidates: 1,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:mt-aoba-jp",
          name: "Mount Aoba",
          countryCode: "JP",
          matchType: "canonical",
          reasonCodes: ["exact_canonical_match"],
          sourceRecordId: "rec-name-001",
        },
      ],
    },
  },
  {
    id: "L02-no-feature-type",
    query: { verbatimLocality: "Kiri", countryCode: "JP" },
    expected: {
      verbatimLocality: "Kiri",
      status: "needs_review",
      warnings: ["multiple_candidates"],
      totalCandidates: 2,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:kiri-mountain-jp",
          name: "Kiri",
          countryCode: "JP",
          matchType: "canonical",
          reasonCodes: ["exact_canonical_match"],
          sourceRecordId: "rec-name-004",
        },
        {
          placeId: "syn:place:kiri-river-jp",
          name: "Kiri",
          countryCode: "JP",
          matchType: "canonical",
          reasonCodes: ["exact_canonical_match"],
          sourceRecordId: "rec-name-003",
        },
      ],
    },
  },
  {
    id: "L02-river-only",
    query: { verbatimLocality: "Kiri", countryCode: "JP", featureType: "river" },
    expected: {
      verbatimLocality: "Kiri",
      status: "candidates",
      warnings: [],
      totalCandidates: 1,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:kiri-river-jp",
          name: "Kiri",
          countryCode: "JP",
          matchType: "canonical",
          reasonCodes: ["exact_canonical_match"],
          sourceRecordId: "rec-name-003",
        },
      ],
    },
  },
  {
    id: "L02-mountain-only",
    query: { verbatimLocality: "Kiri", countryCode: "JP", featureType: "mountain" },
    expected: {
      verbatimLocality: "Kiri",
      status: "candidates",
      warnings: [],
      totalCandidates: 1,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:kiri-mountain-jp",
          name: "Kiri",
          countryCode: "JP",
          matchType: "canonical",
          reasonCodes: ["exact_canonical_match"],
          sourceRecordId: "rec-name-004",
        },
      ],
    },
  },
  {
    id: "L03-country-conflict",
    query: { verbatimLocality: "Mount Aoba", countryCode: "JP", countryText: "France" },
    expected: {
      verbatimLocality: "Mount Aoba",
      status: "needs_review",
      warnings: ["country_conflict"],
      totalCandidates: 0,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [],
    },
  },
  {
    id: "L04-historical-before-merger",
    query: { verbatimLocality: "Takahara Town", countryCode: "JP", eventDate: "1998" },
    expected: {
      verbatimLocality: "Takahara Town",
      eventDate: "1998",
      status: "candidates",
      warnings: [],
      totalCandidates: 1,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:muni-takahara-old",
          name: "Takahara Town",
          countryCode: "JP",
          matchType: "historical",
          reasonCodes: ["exact_historical_match", "historical_period_match"],
          sourceRecordId: "rec-name-005",
          modernReferencePlaceIds: ["syn:place:muni-shin-takahara"],
        },
      ],
    },
  },
  {
    id: "L04-historical-multiple-successors",
    query: { verbatimLocality: "Futamata Village", countryCode: "JP", eventDate: "1990" },
    expected: {
      verbatimLocality: "Futamata Village",
      eventDate: "1990",
      status: "candidates",
      warnings: [],
      totalCandidates: 1,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:muni-futamata-old",
          name: "Futamata Village",
          countryCode: "JP",
          matchType: "historical",
          reasonCodes: ["exact_historical_match", "historical_period_match"],
          sourceRecordId: "rec-name-008",
          modernReferencePlaceIds: [
            "syn:place:muni-kita-city",
            "syn:place:muni-minami-city",
          ],
        },
      ],
    },
  },
  {
    id: "L05-merger-day-outside",
    query: { verbatimLocality: "Takahara Town", countryCode: "JP", eventDate: "2005-03-01" },
    expected: {
      verbatimLocality: "Takahara Town",
      eventDate: "2005-03-01",
      status: "needs_review",
      warnings: ["historical_period_outside"],
      totalCandidates: 1,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:muni-takahara-old",
          name: "Takahara Town",
          countryCode: "JP",
          matchType: "historical",
          reasonCodes: ["exact_historical_match", "historical_period_outside"],
          sourceRecordId: "rec-name-005",
          modernReferencePlaceIds: ["syn:place:muni-shin-takahara"],
        },
      ],
    },
  },
  {
    id: "L05-merger-year-partial",
    query: { verbatimLocality: "Takahara Town", countryCode: "JP", eventDate: "2005" },
    expected: {
      verbatimLocality: "Takahara Town",
      eventDate: "2005",
      status: "needs_review",
      warnings: ["historical_period_partial_overlap"],
      totalCandidates: 1,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:muni-takahara-old",
          name: "Takahara Town",
          countryCode: "JP",
          matchType: "historical",
          reasonCodes: ["exact_historical_match", "historical_period_partial_overlap"],
          sourceRecordId: "rec-name-005",
          modernReferencePlaceIds: ["syn:place:muni-shin-takahara"],
        },
      ],
    },
  },
  {
    id: "L05-historical-date-unspecified",
    query: { verbatimLocality: "高原町", countryCode: "JP" },
    expected: {
      verbatimLocality: "高原町",
      status: "needs_review",
      warnings: ["historical_date_unspecified"],
      totalCandidates: 1,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:muni-takahara-old",
          name: "Takahara Town",
          countryCode: "JP",
          matchType: "historical",
          reasonCodes: ["exact_historical_match", "historical_date_unspecified"],
          sourceRecordId: "rec-name-006",
          modernReferencePlaceIds: ["syn:place:muni-shin-takahara"],
        },
      ],
    },
  },
  {
    id: "L06-month-precision-multiple",
    query: { verbatimLocality: "Ran Tum", countryText: "Veridia", eventDate: "2023-08" },
    expected: {
      verbatimLocality: "Ran Tum",
      eventDate: "2023-08",
      status: "needs_review",
      warnings: ["multiple_candidates"],
      totalCandidates: 2,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:rantum-city",
          name: "Ran Tum",
          countryCode: "VR",
          matchType: "canonical",
          reasonCodes: ["exact_canonical_match"],
          sourceRecordId: "rec-name-011",
        },
        {
          placeId: "syn:place:rantum-province",
          name: "Ran Tum",
          countryCode: "VR",
          matchType: "canonical",
          reasonCodes: ["exact_canonical_match"],
          sourceRecordId: "rec-name-012",
        },
      ],
    },
  },
  {
    id: "L07-dedupe-same-id-keep-distinct",
    query: { verbatimLocality: "Midori-jima", countryCode: "JP" },
    expected: {
      verbatimLocality: "Midori-jima",
      status: "needs_review",
      warnings: ["multiple_candidates"],
      totalCandidates: 2,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:island-midori-b",
          name: "Midori-jima",
          countryCode: "JP",
          matchType: "canonical",
          reasonCodes: ["exact_canonical_match"],
          sourceRecordId: "rec-name-019",
        },
        {
          placeId: "syn:place:island-midori-a",
          name: "Midori Island",
          countryCode: "JP",
          matchType: "alias",
          reasonCodes: ["exact_alias_match"],
          sourceRecordId: "rec-name-017",
        },
      ],
    },
  },
  {
    id: "L08-limit-truncation",
    query: { verbatimLocality: "Mount Aoba", limit: 1 },
    expected: {
      verbatimLocality: "Mount Aoba",
      status: "needs_review",
      warnings: ["multiple_candidates", "results_truncated"],
      totalCandidates: 2,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:mt-aoba-fr",
          name: "Mount Aoba",
          countryCode: "FR",
          matchType: "canonical",
          reasonCodes: ["exact_canonical_match"],
          sourceRecordId: "rec-name-002",
        },
      ],
    },
  },
  {
    id: "L09-fullwidth-newline-verbatim",
    query: { verbatimLocality: "  Ｍｏｕｎｔ\n　Ａｏｂａ  ", countryCode: "JP" },
    expected: {
      verbatimLocality: "  Ｍｏｕｎｔ\n　Ａｏｂａ  ",
      status: "candidates",
      warnings: [],
      totalCandidates: 1,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [
        {
          placeId: "syn:place:mt-aoba-jp",
          name: "Mount Aoba",
          countryCode: "JP",
          matchType: "canonical",
          reasonCodes: ["exact_canonical_match"],
          sourceRecordId: "rec-name-001",
        },
      ],
    },
  },
  {
    id: "L09-no-match",
    query: { verbatimLocality: "No Such Locality" },
    expected: {
      verbatimLocality: "No Such Locality",
      status: "no_match",
      warnings: [],
      totalCandidates: 0,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [],
    },
  },
  {
    id: "L09-invalid-date",
    query: { verbatimLocality: "Mount Aoba", eventDate: "2023-02-29" },
    expected: {
      verbatimLocality: "Mount Aoba",
      eventDate: "2023-02-29",
      status: "invalid_input",
      warnings: ["invalid_event_date"],
      totalCandidates: 0,
      dataVersion: SYNTHETIC_DATA_VERSION,
      candidates: [],
    },
  },
];
