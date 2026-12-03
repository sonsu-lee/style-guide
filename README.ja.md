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
// oxlint.config.mts
import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(preset({ node: true }, { rules: { 'no-ternary': 'off' } }));
```

`oxlint.config.mts` と `oxlint.config.ts` を使うには Node.js 22.18 以上が必要です。

型情報を使うルールは既定で有効で、`oxlint-tsgolint` が必要です。tsconfig は TypeScript 7 と互換性がある設定にしてください。TypeScript 7 では `baseUrl` と `moduleResolution: node` は使えません。`baseUrl` を削除するときは、エイリアスの参照先が変わらないように、`paths` で指定した相対パスの先頭に従来の `baseUrl` のパスを付けます。`moduleResolution` には `bundler` を指定できますが、Node.js で直接実行するプロジェクトでは `nodenext` が必要な場合があります。

`oxlint` と `oxlint-tsgolint` は一緒に更新してください。必要な tsgolint の最低バージョンは Oxlint のリリースごとに異なります（1.90.0–1.93.0: 7.0.2005、1.94.0: 7.0.2007、1.95.0 以降: 7.0.2008）。古い tsgolint では処理が止まり、Oxlint がレポートを出力できないことがあります。JavaScript のプロジェクトでは `typescript: false` を渡してください。

プロジェクトのルートで `pnpm exec oxlint` を実行します。

### ESLint

型情報を使う自作ルールには ESLint を使います。`@sonsu-lee/eslint-config` 0.2.0 以降では、Astro コンポーネントも lint できます。設定方法は [Astro](#astro) を参照してください。Oxlint 組み込みのルールは、型情報を使うものも ESLint なしで実行できます。ESLint のパーサーは TypeScript 7 に対応していないので、`typescript@6` をインストールします。

```sh
pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config
```

`eslint.config.mjs` を作成します。

```js
import { preset } from '@sonsu-lee/eslint-config';

export default preset();
```

`tsconfig.json` のあるディレクトリで `pnpm exec eslint src` を実行します。ソースが別の場所にある場合は、`src` の代わりに tsconfig に含まれるソースのパスを指定します。上の手順で導入した Oxlint も使う場合は、`pnpm exec oxlint && pnpm exec eslint src` を実行します。

### Stylelint

```sh
pnpm add -D stylelint @sonsu-lee/stylelint-config
```

`stylelint.config.mjs` を作成します。

```js
export default { extends: ['@sonsu-lee/stylelint-config'] };
```

`pnpm exec stylelint '**/*.css'` を実行します。

### Astro

`@sonsu-lee/oxlint-config` 0.2.0 以降、Oxlint プリセットは `**/*.astro` を対象外にします。Astro コンポーネントの lint には `@sonsu-lee/eslint-config/astro` を使います。

以下の Astro 設定には `@sonsu-lee/eslint-config` 0.2.0 以上が必要です。`@sonsu-lee/oxlint-config` や `@sonsu-lee/stylelint-config` も使っている場合は、使っている設定パッケージも 0.2.0 に更新してください。

Oxlint または Stylelint の設定パッケージを 0.1.0 で使っている場合は、`pnpm update --latest @sonsu-lee/oxlint-config @sonsu-lee/stylelint-config` を実行してください。使っていない設定パッケージはコマンドから外します。

まず、上の ESLint の手順に従って `typescript@6` と `@sonsu-lee/eslint-config` をインストールします。次に、ESLint 10 と Astro 用のピア依存関係をインストールします。

```sh
pnpm add -D eslint@10 eslint-plugin-astro astro-eslint-parser @typescript-eslint/parser @sonsu-lee/eslint-config
```

`eslint.config.mjs` で `preset()` の後に `astro()` を追加します。

```js
import { preset } from '@sonsu-lee/eslint-config';
import { astro } from '@sonsu-lee/eslint-config/astro';

export default [...preset(), ...astro()];
```

プロジェクトのルートで `pnpm exec eslint src` を実行します。

型情報を使うルールを実行するには、tsconfig の対象に `.astro` ファイルを含めます。Astro の既定の `include` にはすでに含まれています。プロジェクトに tsconfig がない場合は、`astro()` に `{ typed: false }` を渡してください。`project` などの `astro()` のオプションは、[ESLint パッケージの README](packages/eslint-config/README.md#astro) を参照してください。

`@sonsu-lee/stylelint-config` 0.2.0 以降では、`pnpm exec stylelint '**/*.{css,astro}'` を実行して `<style>` ブロックを検査します。

### パッケージ

使うリンターはそれぞれインストールしてください。設定パッケージを入れても、ほかの設定パッケージはインストールされません。詳しいセットアップ手順とオプションは、各パッケージの README を参照してください。

| パッケージ | 説明 |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config) | Oxlint プリセットの factory |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin) | Oxlint が JS プラグインとして実行する自作ルール |
| [`@sonsu-lee/eslint-config`](packages/eslint-config) | 型情報を使う自作ルール向けの ESLint flat config。0.2.0 以降は Astro コンポーネントにも対応 |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin) | `no-ignored-rejection` などの型情報を使うルール |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config) | CSS、CSS Modules、Tailwind CSS v4 向けの Stylelint 設定。0.2.0 以降は Astro コンポーネントにも対応 |

`@sonsu-lee/oxlint-config` は `@sonsu-lee/oxlint-plugin` を、`@sonsu-lee/eslint-config` は `@sonsu-lee/eslint-plugin` を併せてインストールします。

AI エージェント: セットアップスキルは `@sonsu-lee/oxlint-config` パッケージに同梱されています。プロンプトは[パッケージの README](packages/oxlint-config/README.md#ai-agents)にあります。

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
