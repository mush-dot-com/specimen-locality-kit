# specimen-locality-kit

Research historical localities on specimen labels without losing the original wording. Review dates, evidence and possible modern names offline.

**[Try it in your browser](https://mush-dot-com.github.io/specimen-locality-kit/)** · [All 7 tools / 用途別一覧](#biolabeler-tools) · [Download v0.2.0](https://github.com/mush-dot-com/specimen-locality-kit/releases/tag/v0.2.0) · [Related project](https://github.com/mush-dot-com/specimen-world-history-data)

Select World History and search for 上九一色村. Compare the two reference areas before choosing a match.<br>
実出典モードで「上九一色村」を検索。合併・分割後の候補を比較できます。

## Install from GitHub · Node.js 20+

[Open the runnable example / 実行用サンプル](examples/quickstart.mjs)

```sh
npm install https://github.com/mush-dot-com/specimen-locality-kit/releases/download/v0.2.0/specimen-locality-kit-0.2.0.tgz
```

Save as `example.mjs` and run `node example.mjs` after installing in an empty project.<br>
インストール後、次のコードを `example.mjs` に保存し、`node example.mjs` を実行します。

```js
import { createWorldHistoryEngine } from "specimen-locality-kit";
import { loadWorldHistoryBundleFromDir } from "specimen-locality-kit/node";

const layers = loadWorldHistoryBundleFromDir(undefined, { reviewedExamples: true, countryStatus: true });
const engine = createWorldHistoryEngine(layers);
const result = engine.search({ verbatimLocality: "上九一色村", countryCode: "JP" });
console.log(result.status, result.candidates[0].currentReferences.join(", "));
```

Expected output / 実行結果

```text
needs_review 甲府市, 富士河口湖町
```

### Development / 開発用

From a source checkout run `npm ci`, `npm run typecheck` and `npm test`. Keep sensitive collecting sites out of public issues.

[MIT for original code](LICENSE) · [Data sources and terms](DATA-SOURCES.md) · [Notices](THIRD-PARTY-LICENSES.md)

**JA** — 標本ラベルの地名・旧地名を原文保持のままオフラインで検索し、根拠・年代判定・現代名の参考欄を分離して返す TypeScript ライブラリ。  
**EN** — Offline, deterministic locality & historical place-name search library preserving verbatim text and separating evidence kind, temporal match, and modern references without coordinates.

## 2つの検索エンジン / Two Search Engines
- **通常検索（`createLocalityEngine`）**: 厳格検証済みデータセットに対する完全一致・半開区間履歴判定（L01–L11）。
- **旧名検索（`createWorldHistoryEngine`）**: 出典別名前空間（GeoNames / GNIS / INSEE / Swiss BFS / JP GeoNLP / 一次検証例）を分離したまま `temporalMatch` と `evidenceDateKind` 付きで検索。

## 制限 / Limitations
- 刊行日・DB 登録日・COG 期間は `valid_period` として扱わず、`temporalMatch: "unknown"` とします。
- 候補1件でも自動確定しません。長文メモの自動分割や OCR 類似検索は未対応です。

## コマンド / Commands (PowerShell)
```powershell
npm ci
npm run typecheck
npm run build
npm test
npm pack --dry-run --json
npm run demo   # http://127.0.0.1:4173/demo/
```

## 変更履歴・ライセンス
- [CHANGELOG.md](./CHANGELOG.md) / [THIRD-PARTY-LICENSES.md](./THIRD-PARTY-LICENSES.md) / [DATA-SOURCES.md](./DATA-SOURCES.md)

## BioLabeler tools

Choose by task. Each demo works with sample data. Please keep real collecting sites out of public issues.

| Task / 用途 | Source / コード | Try / 体験 |
|---|---|---|
| Check browser GPS readings · GPS測位の品質判定 | [field-gps-quality](https://github.com/mush-dot-com/field-gps-quality) | [Demo](https://mush-dot-com.github.io/field-gps-quality/demo/) |
| Format a field label · 採集ラベルの作成 | [specimen-field-label-kit](https://github.com/mush-dot-com/specimen-field-label-kit) | [Demo](https://mush-dot-com.github.io/specimen-field-label-kit/) |
| Expand label abbreviations · 地名略語の展開 | [specimen-locality-expander](https://github.com/mush-dot-com/specimen-locality-expander) | [Demo](https://mush-dot-com.github.io/specimen-locality-expander/) |
| Look up regional rules · 国別ルールの確認 | [specimen-locale-rules-data](https://github.com/mush-dot-com/specimen-locale-rules-data) | [Demo](https://mush-dot-com.github.io/specimen-locale-rules-data/) |
| Trace a historical locality · 旧地名の照合 | **specimen-locality-kit** | [Demo](https://mush-dot-com.github.io/specimen-locality-kit/) |
| Inspect historical evidence · 旧地名の根拠資料 | [specimen-world-history-data](https://github.com/mush-dot-com/specimen-world-history-data) | [Demo](https://mush-dot-com.github.io/specimen-world-history-data/) |
| Check natural feature coverage · 山・川などの収録範囲 | [specimen-natural-places-data](https://github.com/mush-dot-com/specimen-natural-places-data) | [Demo](https://mush-dot-com.github.io/specimen-natural-places-data/) |
