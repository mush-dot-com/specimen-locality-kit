# specimen-locality-kit

Research historical localities on specimen labels without losing the original wording. Review dates, evidence and possible modern names offline.

[Interactive demo](https://mush-dot-com.github.io/specimen-locality-kit/) · [Download v0.2.0](https://github.com/mush-dot-com/specimen-locality-kit/releases/tag/v0.2.0) · [Related project](https://github.com/mush-dot-com/specimen-world-history-data)

## Install from GitHub · Node.js 20+

```sh
npm install https://github.com/mush-dot-com/specimen-locality-kit/releases/download/v0.2.0/specimen-locality-kit-0.2.0.tgz
```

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

