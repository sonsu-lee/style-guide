# style-guide

[English](README.md) | [한국어](README.ko.md) | 日本語

TypeScript プロジェクト向けの厳格な lint プリセットと自作ルール集です。技術スタックごとに構成を分けており、Oxlint を軸に必要な箇所だけ ESLint と Stylelint を組み合わせます。

## 目次

- [概要](#概要)
- [目指していること](#目指していること)
- [Getting Started](#getting-started)
- [ドキュメント](#ドキュメント)

## 概要

このリポジトリでは、3 つのリンター層を 5 つの npm パッケージとして公開しています。設定パッケージ同士に依存関係はないため、プロジェクトで使うリンターだけをインストールすれば十分です。

| パッケージ | 役割 |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config/README.md) | 15 種類のスタック・ランタイムプロファイルを備えた Oxlint ルート設定プリセット（`@sonsu-lee/oxlint-plugin` を同梱） |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin/README.md) | Oxlint の JS プラグインとして動く自作 AST ルール（ESLint でも利用可能） |
| [`@sonsu-lee/eslint-config`](packages/eslint-config/README.md) | 型情報を使う自作ルールと Astro コンポーネント向けの ESLint flat config（`@sonsu-lee/eslint-plugin` を同梱） |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin/README.md) | 型情報を使う自作ルール（`no-ignored-rejection`、`no-query-rest-destructuring`、`no-void-query-fn`） |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config/README.md) | CSS、CSS Modules、Tailwind CSS v4、Astro の `<style>` ブロック向け Stylelint プリセット |

### これは何のためのツール？

新しいプロジェクトを始めるたびに lint 設定を一から組み直すのは手間がかかり、リポジトリごとにルールも少しずつずれていきます。このリポジトリは個人用の lint 設定をモジュール化し、どのプロジェクトでも同じ基準を保つための **厳格なハーネス**（strict harness）としてまとめたものです。人間だけでなく、AI コーディングエージェントにも同じガードレールを適用します。

- **フォーマッターやスターターテンプレートではありません。** フォーマットは `oxfmt`（`.astro` ファイルは Prettier）に任せ、lint は実際の不具合や意図的に決めた規約に絞っています。
- **すべてを詰め込んだ一枚岩のルールセットではありません。** TypeScript を基本に据えつつ、スタック固有のルール（`node`、`server`、`react`、`nextjs`、`tanstackQuery`、`tanstackRouter`、`reactRouter`、`xstate`、`stylex`、`vitest`、`nestjs`、Astro）をオプトインのプロファイルに分けています。実際に使うスタックだけを有効にできます。

## 目指していること

### 1. 毎回の初期設定を省く

プラグイン一覧、ignore パターン、環境グローバル、型チェック設定をリポジトリごとに書き直す必要はありません。`preset()` を一度呼ぶだけで、Oxlint の `extends` では引き継がれないルート専用フィールドも含めた設定がそのまま手に入ります。

### 2. デフォルトで厳格なハーネスを保つ

スタイルの好みよりも、よくある不具合をマージ前に自動で防ぐことを重視しています。未処理の Promise、曖昧な真偽値チェック、握りつぶされた rejection、意図しない状態の変更、理由のない `useEffect` といったパターンをルールで検出します。

- **エラー（Error）**: 不具合、または意図的に固定した規約です。マージ前に修正してください。無効化コメントは [lint 例外](docs/reference/lint-exceptions.md)（英語）で承認された項目に限り、同じ行に理由を書いた場合のみ許可します。
- **警告（Warning）**: 文脈に応じて判断するためのレビューシグナルです。書き換えても分かりやすくならない場合は、そのまま残して構いません。警告だけで lint が失敗することはなく、共通コマンドでも `--max-warnings 0` は使いません。

### 3. TypeScript のスタックごとに分ける

TypeScript と型情報を使う lint はデフォルトで有効です（JavaScript のみのプロジェクトでは `typescript: false` を指定します）。ランタイム・フレームワーク・テストのルールを別プロファイルに分けているため、バックエンド・フロントエンド・ライブラリ・テストそれぞれの標準的な書き方と衝突させずに必要なチェックだけを入れられます。

### 4. Oxlint を優先し、ESLint は足りない部分だけ

組み込みルール、`oxlint-tsgolint` による型チェックルール、`jsPlugins` の自作 AST ルールはすべて Oxlint で高速に実行します。ESLint は Oxlint で扱えない範囲、つまり TypeScript 型チェッカーが必要な自作ルールと `.astro` コンポーネントだけに絞って追加します。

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

> `.ts`/`.mts` 形式の設定ファイルには Node.js 22.18 以上と TypeScript 7 互換の `tsconfig.json` が必要です。`oxlint` と `oxlint-tsgolint` は常に一緒に更新してください。全 15 オプションの一覧と採用理由は [@sonsu-lee/oxlint-config](packages/oxlint-config/README.md)（英語）で確認できます。

### 追加レイヤー（任意）

- **ESLint（型ベースの自作ルール・Astro）**: `pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config`（[設定と Astro ガイド](packages/eslint-config/README.md)・英語）
- **Stylelint（CSS・CSS Modules・Tailwind v4・Astro）**: `pnpm add -D stylelint @sonsu-lee/stylelint-config`（[設定と対象](packages/stylelint-config/README.md)・英語）
- **AI エージェント**: `@sonsu-lee/oxlint-config` にセットアップスキルが同梱されています（[プロンプト](packages/oxlint-config/README.md#ai-agents)・英語）

## ドキュメント

- [ARCHITECTURE.md](ARCHITECTURE.md)（英語）: パッケージ構成、不変条件、[ルール方針](ARCHITECTURE.md#rule-policy)
- [docs/reference/lint-exceptions.md](docs/reference/lint-exceptions.md)（英語）: 承認されたエラー例外、警告の文脈、プロファイル緩和一覧
- [docs/reference/oxlint-constraints.md](docs/reference/oxlint-constraints.md)（英語）: Oxlint・tsgolint・ESLint・Astro の挙動メモ
- [CONTRIBUTING.md](CONTRIBUTING.md)（英語）: 開発環境、ルール追加手順、検証、リリース手順

## メンテナーとコントリビューション

[@sonsu-lee](https://github.com/sonsu-lee) がメンテナンスしています。質問や不具合の報告は [GitHub Issues](https://github.com/sonsu-lee/style-guide/issues) へどうぞ。個人用の設定のため、意図したスタイルを変更する PR はお断りする場合があります。

## ライセンス

[MIT](LICENSE) © Sonsu Lee
