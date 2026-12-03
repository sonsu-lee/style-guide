# style-guide

[English](README.md) | 한국어 | [日本語](README.ja.md)

Oxlint, ESLint, Stylelint에 공통으로 쓸 설정과 커스텀 린트 규칙을 모았습니다.

제가 JavaScript·TypeScript 프로젝트에서 쓰는 Oxlint, ESLint, Stylelint 설정과 커스텀 규칙을 npm 패키지로 배포합니다.

## 특징

- **빠릅니다.** 내장 규칙은 타입 정보가 필요한 규칙(tsgolint)까지 Oxlint가 실행합니다. ESLint는 Oxlint로 실행할 수 없는 규칙에만 씁니다.
- **함수 하나로 설정합니다.** `preset()`은 Oxlint의 루트 설정을 반환합니다. `extends`로는 상속되지 않는 `ignorePatterns`, `env`, `options.typeAware`도 포함합니다.
- **린트와 포매팅을 나눕니다.** 포매팅은 oxfmt로 하고, `.astro` 파일에는 Prettier를 씁니다.

## 시작하기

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

`oxlint.config.mts`와 `oxlint.config.ts`를 쓰려면 Node.js 22.18 이상이 필요합니다.

타입 정보를 쓰는 규칙은 기본으로 켜져 있으며 `oxlint-tsgolint`가 필요합니다. tsconfig는 TypeScript 7과 호환되어야 합니다. TypeScript 7은 `baseUrl`과 `moduleResolution: node`를 허용하지 않습니다. `baseUrl`을 없앨 때는 별칭이 계속 같은 경로를 가리키도록 `paths`에 지정한 상대 경로 앞에 기존 `baseUrl` 경로를 붙이세요. `moduleResolution`에는 `bundler`를 쓸 수 있지만 Node.js에서 직접 실행하는 프로젝트에는 `nodenext`가 필요할 수 있습니다.

`oxlint`와 `oxlint-tsgolint`는 함께 업데이트하세요. 필요한 tsgolint 최소 버전은 Oxlint 버전마다 다릅니다(1.90.0–1.93.0: 7.0.2005, 1.94.0: 7.0.2007, 1.95.0 이상: 7.0.2008). tsgolint가 너무 오래되면 실행이 중단되어 Oxlint가 결과를 출력하지 못할 수 있습니다. JavaScript 프로젝트에서는 `typescript: false`를 넘기세요.

프로젝트 루트에서 `pnpm exec oxlint`를 실행하세요.

### ESLint

타입 정보를 읽는 커스텀 규칙을 쓰려면 ESLint를 추가하세요. `@sonsu-lee/eslint-config` 0.2.0부터는 Astro 컴포넌트도 검사할 수 있습니다. 설정 방법은 [Astro](#astro)를 참고하세요. Oxlint의 내장 타입 기반 규칙에는 ESLint가 필요하지 않습니다. ESLint 파서가 TypeScript 7을 지원하지 않으므로 `typescript@6`을 설치하세요.

```sh
pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config
```

`eslint.config.mjs`를 만드세요.

```js
import { preset } from '@sonsu-lee/eslint-config';

export default preset();
```

`tsconfig.json`이 있는 디렉터리에서 `pnpm exec eslint src`를 실행하세요. 소스 디렉터리가 다르면 `src` 대신 tsconfig에 포함된 소스 경로를 지정하세요. 위에서 안내한 Oxlint도 함께 쓴다면 `pnpm exec oxlint && pnpm exec eslint src`를 실행하세요.

### Stylelint

```sh
pnpm add -D stylelint @sonsu-lee/stylelint-config
```

`stylelint.config.mjs`를 만드세요.

```js
export default { extends: ['@sonsu-lee/stylelint-config'] };
```

`pnpm exec stylelint '**/*.css'`를 실행하세요.

### Astro

`@sonsu-lee/oxlint-config` 0.2.0부터 Oxlint 프리셋은 `**/*.astro`를 검사하지 않습니다. Astro 컴포넌트를 검사하려면 `@sonsu-lee/eslint-config/astro`를 쓰세요.

아래 Astro 설정에는 `@sonsu-lee/eslint-config` 0.2.0 이상이 필요합니다. 프로젝트에서 `@sonsu-lee/oxlint-config`나 `@sonsu-lee/stylelint-config`도 쓴다면 쓰는 패키지를 0.2.0으로 올리세요.

Oxlint나 Stylelint 설정 패키지의 0.1.0을 이미 쓰고 있다면 `pnpm update --latest @sonsu-lee/oxlint-config @sonsu-lee/stylelint-config`를 실행하세요. 쓰지 않는 설정 패키지는 명령에서 빼세요.

먼저 위 ESLint 설정에 따라 `typescript@6`과 `@sonsu-lee/eslint-config`를 설치하세요. 그런 다음 ESLint 10과 Astro용 피어 의존성을 설치하세요.

```sh
pnpm add -D eslint@10 eslint-plugin-astro astro-eslint-parser @typescript-eslint/parser @sonsu-lee/eslint-config
```

`eslint.config.mjs`에서 `preset()` 뒤에 `astro()`를 추가하세요.

```js
import { preset } from '@sonsu-lee/eslint-config';
import { astro } from '@sonsu-lee/eslint-config/astro';

export default [...preset(), ...astro()];
```

프로젝트 루트에서 `pnpm exec eslint src`를 실행하세요.

타입 정보를 쓰는 규칙을 실행하려면 tsconfig에 `.astro` 파일이 포함되어야 합니다. Astro의 기본 `include`에는 이미 포함되어 있습니다. 프로젝트에 tsconfig가 없다면 `astro()`에 `{ typed: false }`를 넘기세요. `project` 등 `astro()`의 옵션은 [ESLint 패키지 README](packages/eslint-config/README.md#astro)를 참고하세요.

`@sonsu-lee/stylelint-config` 0.2.0 이상에서는 `pnpm exec stylelint '**/*.{css,astro}'`를 실행해 `<style>` 블록을 검사하세요.

### 패키지

린터는 필요한 것만 각각 설치하세요. 설정 패키지는 서로를 설치하지 않습니다. 전체 설정 방법과 옵션은 각 패키지의 README에 나와 있습니다.

| 패키지 | 설명 |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config) | Oxlint 프리셋을 만드는 factory 함수 |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin) | Oxlint가 JS 플러그인으로 실행하는 커스텀 규칙 |
| [`@sonsu-lee/eslint-config`](packages/eslint-config) | 타입 정보를 읽는 커스텀 규칙용 ESLint flat config. 0.2.0부터 Astro 컴포넌트도 지원 |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin) | `no-ignored-rejection` 등 타입 기반 규칙 |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config) | CSS, CSS Modules, Tailwind CSS v4용 Stylelint 설정. 0.2.0부터 Astro 컴포넌트도 지원 |

`@sonsu-lee/oxlint-config`는 `@sonsu-lee/oxlint-plugin`을, `@sonsu-lee/eslint-config`는 `@sonsu-lee/eslint-plugin`을 함께 설치합니다.

AI 에이전트: 설정 스킬은 `@sonsu-lee/oxlint-config` 패키지에 포함되어 있습니다. 프롬프트는 [패키지 README](packages/oxlint-config/README.md#ai-agents)에 있습니다.

패키지 구조는 [ARCHITECTURE.md](ARCHITECTURE.md)(영어)에, 설계를 이렇게 정한 이유는 [docs/decisions](docs/decisions)(영어)에 있습니다.

## 린트 결과 읽기

| 심각도 | 대응 |
| --- | --- |
| 오류 | 머지하기 전에 고칩니다. 비활성화 주석은 승인된 예외와 같은 줄의 이유가 있을 때만 씁니다. |
| 경고 | 코드를 검토하고, 고쳐도 더 명확해지지 않으면 그대로 둡니다. |

경고만 있으면 린트 명령은 성공합니다. 오류에는 결함뿐 아니라 고정한 규칙도 포함되며, 승인된 예외는 [린트 예외](docs/reference/lint-exceptions.md)에 있습니다. 판단 기준은 [ADR 0006](docs/decisions/0006-rule-severity-and-policy-rules.md)과 [ADR 0010](docs/decisions/0010-lint-severity-and-conventions.md)을 참고하세요.

## 문의

[GitHub Issues](https://github.com/sonsu-lee/style-guide/issues)에 이슈를 등록해 주세요.

## 메인테이너와 기여

[@sonsu-lee](https://github.com/sonsu-lee)가 관리합니다. 개인 설정이라 제안은 언제든 환영하지만, 의도한 스타일을 바꾸는 PR은 받지 않을 수 있습니다. 개발 환경과 작성 규칙은 [CONTRIBUTING.md](CONTRIBUTING.md)(영어)를 참고하세요.

## 라이선스

[MIT](LICENSE) © Sonsu Lee
