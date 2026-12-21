# DATA-SOURCES.md

## 1. v0.1 同梱データの範囲

同梱の [`fixtures/synthetic-dataset.json`](./fixtures/synthetic-dataset.json) は、すべて **架空データ（`synthetic`）** です。

- `datasetId`: `synthetic-specimen-locality-v0.1`
- `dataVersion`: `0.1.0-synthetic.1`
- `schemaVersion`: `0.1.0`
- 出典区分: `synthetic`（仕様確認・受け入れテスト・ローカルデモ専用）
- 含まれるレコード:
  - 架空の地名レコード（山・河川・島・自治体・地域）15 件
  - 架空の正規名・別名・履歴名レコード 18 件
  - 架空の後継自治体関係 3 件
  - テスト用の国名別名（曖昧な架空別名 `Unionia` を含む）11 件

### 含まれないもの

- 実在の採集記録・標本台帳
- 緯度・経度などの座標データ（代表座標を含む）
- 実ラベル写真・OCR データ
- 実ユーザー情報・顧客情報
- 外部地名マスタの複製データ

> テストやデモに現れる名称（`Mount Aoba`, `Takahara Town`, `Ran Tum` など）は仕様確認用の架空データであり、実在の地名マスタや採集記録ではありません。

## 2. 実データ採用時のチェックリスト

将来、実在の地名データや自治体合併データを導入する際は、**コードのライセンスとは別に**、データセットごとに以下を確認・記録してください。

- [ ] **出典（Provenance）**: 一次情報源・配布元 URL・提供機関を特定し、`manifest.sourceDescription` に記載した
- [ ] **版（Version）**: 取得日・リビジョン・ハッシュを固定し、`manifest.dataVersion` に明記した
- [ ] **帰属表示（Attribution）**: ライセンスが求めるクレジット表記・改変明示・リンク要件を満たしている
- [ ] **再配布条件（Redistribution）**: アプリ同梱・公開デモ・リポジトリ収録が許可されているか確認し、`manifest.redistributionTerms` に記録した
- [ ] **座標・機微情報の扱い**: 希少種・保護区の採集地点や個人・取引先情報が混入していないことを確認した
- [ ] **ID 安定性**: 地名や表示順から生成せず、不変・名前空間付きの `placeId` と、出典追跡可能な `recordId` を割り当てた
- [ ] **履歴期間と後継関係**: 履歴名の `validFrom` / `validToExclusive`（半開区間）と、後継関係の `effectiveFrom`・出典が一次資料と整合し、地理的同一性を誤って宣言していない

## 3. 統合済みデータパック：`data/world-history-v3/`（`01-Specimen-Locality-World-History-v3.zip`）

[specimen-world-history-data](https://github.com/mush-dot-com/specimen-world-history-data/tree/v0.2.0/data) を依存パッケージとして読み込みます。

| レイヤー / ファイル | 内容・件数（実測 / `counts.json`） | 出典・ライセンス・加工記録 |
|---|---|---|
| `evidence/v1/reviewed-examples.tsv` | 一次・公的資料に基づく検証例 22 行 | 各行の `source_url` 参照 |
| `country-research-status.tsv` | 国・地域別の世界候補有無・公的変更表有無の棚卸し表 | 同パック集計表 |
| `geonames-history-candidates.tsv.gz` + `geonames-history-targets.tsv.gz` | 履歴フラグ 42,474 / 革命期タグ 3,127 / 日付付き未確認異名 4,650（候補ID 29,120 件、未結合 0） | [GeoNames](https://www.geonames.org/export/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。旧名選別・索引結合・座標除去を実施。現在国コードは当時の所属を意味しない |
| `gnis-variant-attestations.tsv.gz` + `gnis-variant-lookup-official.tsv.gz` | 米国 GNIS 別名出典付き 268,031 行 / 地物ID 165,123 件（公式名未照合 1 件） | [USGS GNIS](https://www.usgs.gov/us-board-on-geographic-names/download-gnis-data)（[USGS 帰属説明](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits)）。刊行日・登録日は改名日ではない |
| `evidence/v1/v_mvt_commune_2026.tsv` + `v_pays_et_territoire_depuis_1943.tsv` | 仏 INSEE 自治体変更 13,734 行 / 外国・地域 COG 期間 468 行 | [INSEE COG 2026](https://www.insee.fr/fr/information/8740222)（[Licence Ouverte 2.0](https://www.insee.fr/fr/information/2008466)）。COG 期間は法的改名日ではない |
| `evidence/v2/ch-bfs-mutation-edges.tsv` | スイス BFS 自治体変更 1960–2025（3,728 行・多対多辺保持） | [BFS / opendata.swiss](https://opendata.swiss/en/dataset/historisiertes-gemeindeverzeichnis-der-schweiz)（[open 利用条件](https://opendata.swiss/terms-of-use#terms_open)） |
| `evidence/v2/jp-geonlp-historic-city-names.tsv.gz` | 日本の歴史市区町村索引 16,756 行 | [GeoNLP / CODH / NII](https://geonlp.ex.nii.ac.jp/dictionary/geoshape-city/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)） |
| `evidence/v2/us-gnis-historical-features.tsv.gz` | 米国 GNIS 歴史地物 26,299 行 | [USGS GNIS](https://www.usgs.gov/us-board-on-geographic-names/download-gnis-data)（DB 日付は消失日ではない・現代名捏造なし） |

※同パック内 `evidence/v2/` の `jp-geonlp-premodern-names.tsv.gz`（古地名辞書）、`jp-heibonsha-name-entries.tsv.gz`（地名項目）、`jp-tochigi-gunma-*.tsv`（栃木・群馬変遷）はファイルとして同梱保存していますが、既定の近現代ローダーでは別管理とし、必要時のみ追加読込する設計にしています。上流 SHA-256 指紋は [`data/world-history-v3/input-provenance.json`](https://github.com/mush-dot-com/specimen-world-history-data/blob/v0.2.0/data/input-provenance.json) を参照してください。

