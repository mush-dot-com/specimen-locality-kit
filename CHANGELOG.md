# Changelog

## 0.2.1

- Include the linked quickstart example in the package and test README links.

## 0.2.0 (2026-12-21)
- Added `temporalMatch` (`within` / `outside` / `overlaps` / `unknown`) and `evidenceDateKind` (`valid_period` / `effective_date` / `publication_date` / `db_record_date` / `cog_period` / `unknown`) to `WorldHistoryCandidate`.
- Reused `src/date.ts` half-open interval evaluation strictly when `evidenceDateKind === "valid_period"`; publication/DB/COG dates remain `unknown`.
- Exposed `loadedLayers` and `getLoadedLayers()`, emitting `layer_not_loaded` when no history layers are loaded.
- Added deterministic final tie-breaker sorting before applying `limit`.
- Added `files` allowlist, `engines`, bilingual README, and CI workflow.

## 0.1.0 (2026-12-21)
- Initial release with synthetic acceptance suite (L01–L11) and World History v3 loader integration.
