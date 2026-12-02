# style-guide

[English](README.md) | [한국어](README.ko.md) | 日本語

Oxlint、ESLint、Stylelint の共通設定と、自作の lint ルールをまとめています。

自分の JavaScript・TypeScript プロジェクトで使っている Oxlint、ESLint、Stylelint の設定と自作ルールを、npm パッケージとして公開しています。

## 特徴

- **標準で速い。** 型情報を使うルール（tsgolint）を含め、組み込みルールは Oxlint で実行します。ESLint は Oxlint で実行できないルールにだけ使います。
- **関数ひとつで設定できる。** `preset()` は Oxlint のルート設定を返します。`extends` では引き継がれない `ignorePatterns`、`env`、`options.typeAware` も含まれます。
- **lint とフォーマットを分ける。** フォーマットには oxfmt を使い、`.astro` ファイルだけは Prettier を使います。

## はじめに

### Oxlint

```sh
pnpm add -D oxlint oxlint-tsgolint @sonsu-lee/oxlint-config
```

```ts
// oxlint.config.ts
import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(preset({ node: true }, { rules: { 'no-ternary': 'off' } }));
```

`oxlint.config.ts` を使うには Node.js 22.18 以上が必要です。Node.js 20.6 以上では `oxlint.config.mjs` が使えます。プロジェクトで `"type": "module"` を設定していれば `oxlint.config.js` も使えます。

型情報を使うルールは既定で有効で、`oxlint-tsgolint` が必要です。tsconfig は TypeScript 7 と互換性がある設定にしてください。TypeScript 7 では `baseUrl` と `moduleResolution: node` は使えません。`baseUrl` は削除し、`moduleResolution` に `node` を指定している場合は `bundler` に変更してください。

`oxlint` と `oxlint-tsgolint` は一緒に更新してください。必要な tsgolint の最低バージョンは Oxlint のリリースごとに異なります（1.90.0–1.93.0: 7.0.2005、1.94.0: 7.0.2007、1.95.0 以降: 7.0.2008）。古い tsgolint では処理が止まり、Oxlint がレポートを出力できないことがあります。JavaScript のプロジェクトでは `typescript: false` を渡してください。

プロジェクトのルートで `pnpm exec oxlint` を実行します。

### ESLint

型情報を使う自作ルールや Astro コンポーネントの lint には ESLint を使います。Oxlint 組み込みのルールは、型情報を使うものも ESLint なしで実行できます。ESLint のパーサーは TypeScript 7 に対応していないので、`typescript@6` をインストールします。

```sh
pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config
```

`eslint.config.mjs` を作成します。

```js
import { preset } from '@sonsu-lee/eslint-config';

export default preset();
```

`tsconfig.json` のあるディレクトリで `pnpm exec oxlint && pnpm exec eslint src` を実行します。ソースが別の場所にある場合は、`src` の代わりに tsconfig に含まれるソースのパスを指定します。

### Stylelint

```sh
pnpm add -D stylelint @sonsu-lee/stylelint-config
```

`stylelint.config.mjs` を作成します。

```js
export default { extends: ['@sonsu-lee/stylelint-config'] };
```

`pnpm exec stylelint '**/*.{css,astro}'` を実行します。

### Astro

Oxlint プリセットは `**/*.astro` を対象外にしています。Astro コンポーネントを lint するには、[ESLint パッケージの README](packages/eslint-config/README.md#astro) に沿って `@sonsu-lee/eslint-config/astro` を設定し、必要なピア依存関係をインストールしてください。`<style>` ブロックは Stylelint で検査します。

### パッケージ

使うリンターはそれぞれインストールしてください。設定パッケージを入れても、ほかの設定パッケージはインストールされません。詳しいセットアップ手順とオプションは、各パッケージの README を参照してください。

| パッケージ | 説明 |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config) | Oxlint プリセットの factory |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin) | Oxlint が JS プラグインとして実行する自作ルール |
| [`@sonsu-lee/eslint-config`](packages/eslint-config) | 型情報を使う自作ルールと Astro コンポーネント向けの ESLint flat config |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin) | `no-ignored-rejection` などの型情報を使うルール |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config) | CSS、CSS Modules、Tailwind CSS v4、Astro コンポーネント向けの Stylelint 設定 |

`@sonsu-lee/oxlint-config` は `@sonsu-lee/oxlint-plugin` を、`@sonsu-lee/eslint-config` は `@sonsu-lee/eslint-plugin` を併せてインストールします。

AI エージェント: `skills/` に lint のセットアップ手順が追加されたら、その手順に従ってください（別の変更で追加予定）。

パッケージの構成は [ARCHITECTURE.md](ARCHITECTURE.md)、設計判断の理由は [docs/decisions](docs/decisions) にあります（英語）。

## 診断結果の読み方

| 重要度 | 対応 |
| --- | --- |
| エラー | マージする前に修正します。無効化コメントは、承認された例外と理由を同じ行に書く場合だけ使います。 |
| 警告 | コードを確認し、書き換えても分かりやすくならない場合はそのままにします。 |

警告だけなら、lint コマンドは正常終了します。エラーには欠陥だけでなく固定した規約も含まれ、承認された例外は [lint 例外](docs/reference/lint-exceptions.md) にあります。判断基準は [ADR 0006](docs/decisions/0006-rule-severity-and-policy-rules.md) と [ADR 0010](docs/decisions/0010-lint-severity-and-conventions.md) を参照してください。

## サポート

[GitHub Issues](https://github.com/sonsu-lee/style-guide/issues) で issue を作成してください。

## メンテナーとコントリビューション

[@sonsu-lee](https://github.com/sonsu-lee) がメンテナンスしています。個人用の設定のため、提案は歓迎しますが、意図したスタイルを変える PR はお断りすることがあります。開発環境と規約は [CONTRIBUTING.md](CONTRIBUTING.md) を参照してください（英語）。

## ライセンス

[MIT](LICENSE) © Sonsu Lee
