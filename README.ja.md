# style-guide

[English](README.md) | [한국어](README.ko.md) | 日本語

共有の lint・フォーマッター設定と、自作の lint ルールをまとめたリポジトリです。

自分の JavaScript・TypeScript プロジェクトで使っている Oxlint プリセットと自作ルールを、パッケージとして公開しています。

## 特徴

- **標準で速い。** 型情報を使うルール（tsgolint）を含め、組み込みルールは Oxlint で実行します。ESLint は Oxlint で実行できないルールにだけ使います。
- **関数ひとつで設定できる。** `preset()` は Oxlint の設定一式を返します。Oxlint の `extends` では引き継がれない ignore パターンや設定も含みます。
- **フォーマットは扱わない。** フォーマットは oxfmt に任せるので、lint プリセットとフォーマッターがぶつかりません。

## はじめに

```sh
pnpm add -D oxlint oxlint-tsgolint @sonsu-lee/oxlint-config
```

```ts
// oxlint.config.ts
import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(preset({ node: true }, { rules: { 'no-console': 'off' } }));
```

TypeScript と型情報を使うルールが標準で有効になり、これらのルールには `oxlint-tsgolint` が必要です。`oxlint` と `oxlint-tsgolint` は一緒に更新してください。各 Oxlint リリースの peer 範囲が最低バージョンを定めています（1.90.0–1.93.0: 7.0.2005、1.94.0: 7.0.2007、1.95.0 以降: 7.0.2008）。古い tsgolint は panic し、Oxlint はレポートを出力しません。JavaScript のプロジェクトでは `typescript: false` を渡してください。

| パッケージ | 説明 |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config) | Oxlint プリセットの factory |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin) | Oxlint が JS プラグインとして実行する自作ルール |
| [`@sonsu-lee/eslint-config`](packages/eslint-config) | 型情報を使う自作ルール向けの ESLint flat config |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin) | `no-ignored-rejection` などの型情報を使うルール |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config) | CSS、CSS Modules、Tailwind CSS v4、Astro コンポーネント向けの Stylelint 設定 |

ESLint が必要なのは、型情報を使う自作ルールを利用するときだけです。Oxlint は組み込みの型付きルールを単独で実行できます。リンターごとにインストールが必要で、設定パッケージ同士が互いを引き込むことはありません。

```sh
# CSS、CSS Modules、Tailwind CSS v4
pnpm add -D stylelint @sonsu-lee/stylelint-config

# Oxlint の上に重ねる、型情報を使う自作ルール
pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config
```

`@sonsu-lee/oxlint-config` は `@sonsu-lee/oxlint-plugin` を、`@sonsu-lee/eslint-config` は `@sonsu-lee/eslint-plugin` を併せてインストールします。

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
