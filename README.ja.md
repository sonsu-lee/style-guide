# style-guide

[English](README.md) | [한국어](README.ko.md) | 日本語

TypeScript プロジェクト向けの、厳格かつスタック別に分離された lint プリセットと自作ルール集です。Oxlint を主軸とし、必要な箇所だけ ESLint と Stylelint を組み合わせます。

## 目次

- [概要](#概要)
- [目指していること](#目指していること)
- [Getting Started](#getting-started)
- [ドキュメント](#ドキュメント)

## 概要

このリポジトリは 3 つのリンター層を 5 つの npm パッケージとして公開しています。プロジェクトに必要なリンターだけをインストールしてください。設定パッケージ同士は自動インストールされません。

| パッケージ | 役割 |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config/README.md) | 15 個のスタック・ランタイムプロファイルを備えた Oxlint ルートプリセット factory（`@sonsu-lee/oxlint-plugin` を同梱） |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin/README.md) | Oxlint の JS プラグインとして動作する自作 AST ルール（ESLint 互換） |
| [`@sonsu-lee/eslint-config`](packages/eslint-config/README.md) | 型情報を使う自作ルールと Astro コンポーネント向けの ESLint flat config（`@sonsu-lee/eslint-plugin` を同梱） |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin/README.md) | 型情報を使う自作ルール（`no-ignored-rejection`、`no-query-rest-destructuring`、`no-void-query-fn`） |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config/README.md) | CSS、CSS Modules、Tailwind CSS v4、Astro の `<style>` ブロック向け Stylelint プリセット |

### これは何ですか？

新しいプロジェクトを始めるたびに lint 設定を一から組み直す手間をなくし、どのプロジェクトでも同じ水準の制約を効かせる **厳格なハーネス（strict harness）** として使えるモジュール型 lint パッケージです。人間にも AI コーディングエージェントにも同じガードレールを適用します。

- **フォーマッターやオールインワンのテンプレートではありません。** フォーマットは oxfmt（`.astro` ファイルは Prettier）に任せ、lint は実際の欠陥と意図的に固定した規約に集中します。
- **一枚岩のルールセットではありません。** TypeScript を軸にしつつ、スタック固有のルール（`node`、`server`、`react`、`nextjs`、`tanstackQuery`、`tanstackRouter`、`reactRouter`、`xstate`、`stylex`、`vitest`、`nestjs`、Astro）をオプトインのプロファイルに分離しているため、使う技術スタックの分だけ有効にできます。

## 目指していること

### 1. 毎回の初期設定をなくす

プラグイン構成、ignore パターン、環境グローバル、型チェック設定をリポジトリごとに書き直す必要はありません。`preset()` を一度呼ぶだけで、Oxlint の `extends` では引き継がれないルート専用フィールドも含めた完全な設定を返します。

### 2. 既定で厳格なハーネス

好みの議論ではなく、未処理の Promise、曖昧な真偽値判定、握りつぶされた rejection、状態の直接変更、理由のない `useEffect` といった典型的な失敗パターンをマージ前に機械的に防ぐことが目的です。

- **エラー（Error）**: 欠陥または意図的に固定した規約です。マージ前に修正してください。無効化コメントは [lint 例外](docs/reference/lint-exceptions.md)（英語）に承認された項目と、同じ行の理由がある場合のみ許可します。
- **警告（Warning）**: 文脈に応じて判断するレビューシグナルです。書き換えても分かりやすくならない場合はそのまま残せます。警告だけでは lint は失敗せず、共通コマンドで `--max-warnings 0` は使いません。

### 3. TypeScript スタックごとの分離

TypeScript と型情報を使う lint は既定で有効です（JavaScript のみのプロジェクトは `typescript: false`）。ランタイム・フレームワーク・テストのルールを別プロファイルに分けることで、標準的なフレームワークコードと衝突させずに必要なチェックだけを有効化できます。

### 4. Oxlint 優先、ESLint は不足分だけ

組み込みルール、`oxlint-tsgolint` による型チェックルール、自作 AST ルール（`jsPlugins`）は Oxlint が担当します。ESLint は Oxlint では扱えない領域（TypeScript 型チェッカーが必要な自作ルールと `.astro` コンポーネント）にだけ最小限で追加します。

## Getting Started

### Oxlint

```sh
pnpm add -D oxlint oxlint-tsgolint @sonsu-lee/oxlint-config
```

```ts
// oxlint.config.mts
import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(preset({ node: true, vitest: true }));
```

```sh
pnpm exec oxlint
```

> `.ts`/`.mts` 設定には Node.js 22.18 以上と TypeScript 7 互換の `tsconfig.json` が必要です。`oxlint` と `oxlint-tsgolint` は常に一緒に更新してください。15 個のオプション一覧と理由は [@sonsu-lee/oxlint-config](packages/oxlint-config/README.md)（英語）を参照してください。

### 追加レイヤー（任意）

- **ESLint（型ベースの自作ルール・Astro）**: `pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config` — [設定と Astro ガイド](packages/eslint-config/README.md)（英語）
- **Stylelint（CSS・CSS Modules・Tailwind v4・Astro）**: `pnpm add -D stylelint @sonsu-lee/stylelint-config` — [設定と対象](packages/stylelint-config/README.md)（英語）
- **AI エージェント**: `@sonsu-lee/oxlint-config` にセットアップスキルが同梱されています — [プロンプト](packages/oxlint-config/README.md#ai-agents)（英語）

## ドキュメント

- [ARCHITECTURE.md](ARCHITECTURE.md)（英語） — パッケージ構成、不変条件、[ルール方針](ARCHITECTURE.md#rule-policy)
- [docs/reference/lint-exceptions.md](docs/reference/lint-exceptions.md)（英語） — 承認されたエラー例外、警告の文脈、プロファイル緩和一覧
- [docs/reference/oxlint-constraints.md](docs/reference/oxlint-constraints.md)（英語） — Oxlint・tsgolint・ESLint・Astro の挙動メモ
- [CONTRIBUTING.md](CONTRIBUTING.md)（英語） — 開発環境、ルール追加手順、検証、リリース手順

## メンテナーとコントリビューション

[@sonsu-lee](https://github.com/sonsu-lee) がメンテナンスしています。質問や要望は [GitHub Issues](https://github.com/sonsu-lee/style-guide/issues) までどうぞ。個人用の設定のため、意図したスタイルを変える PR はお断りすることがあります。

## ライセンス

[MIT](LICENSE) © Sonsu Lee
