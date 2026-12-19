# style-guide

[English](README.md) | 한국어 | [日本語](README.ja.md)

TypeScript 프로젝트를 위한 엄격하고 스택별로 분리된 린트 프리셋과 커스텀 규칙 모음입니다. Oxlint를 주력으로 쓰고, 필요한 곳에만 ESLint와 Stylelint를 더합니다.

## 목차

- [개요](#개요)
- [하려고 하는 일](#하려고-하는-일)
- [Getting Started](#getting-started)
- [문서](#문서)

## 개요

이 레포지토리는 3개 린터 레이어를 5개 npm 패키지로 배포합니다. 프로젝트에 필요한 린터만 골라 설치하세요. 설정 패키지는 서로를 설치하지 않습니다.

| 패키지 | 역할 |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config/README.md) | 15개 스택·런타임 프로필을 지원하는 Oxlint 루트 프리셋 팩토리 (`@sonsu-lee/oxlint-plugin` 포함) |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin/README.md) | Oxlint JS 플러그인으로 실행되는 커스텀 AST 규칙 (ESLint 호환) |
| [`@sonsu-lee/eslint-config`](packages/eslint-config/README.md) | 타입 기반 커스텀 규칙과 Astro 컴포넌트용 ESLint flat config (`@sonsu-lee/eslint-plugin` 포함) |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin/README.md) | 타입 기반 커스텀 규칙 (`no-ignored-rejection`, `no-query-rest-destructuring`, `no-void-query-fn`) |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config/README.md) | CSS, CSS Modules, Tailwind CSS v4, Astro `<style>` 블록용 Stylelint 프리셋 |

### 그래서 이게 뭔데?

새 프로젝트를 시작할 때마다 린트 설정을 처음부터 맞추는 번거로움을 없애고, 어느 프로젝트에 붙여도 같은 수준으로 코드를 통제하는 **꽉 막힌 하네스(strict harness)**로 쓰기 위해 만든 모듈형 린트 패키지입니다. 사람과 AI 코딩 에이전트 모두에게 동일한 가드레일을 강제합니다.

- **포매터나 올인원 템플릿이 아닙니다.** 포매팅은 oxfmt(`.astro` 파일은 Prettier)에 맡기고, 린트 규칙은 실제 결함과 의도적으로 고정한 규칙에만 집중합니다.
- **모든 규칙을 한꺼번에 강제하지 않습니다.** TypeScript를 기본 축으로 두고, 런타임·프레임워크별 규칙(`node`, `server`, `react`, `nextjs`, `tanstackQuery`, `tanstackRouter`, `reactRouter`, `xstate`, `stylex`, `vitest`, `nestjs`, Astro)을 선택 옵션으로 분리해 프로젝트가 쓰는 스택만 활성화합니다.

## 하려고 하는 일

### 1. 반복적인 린트 세팅 제거

프로젝트마다 플러그인 목록, ignore 패턴, 환경 전역, 타입 체크 옵션을 복사해 맞추지 않습니다. `preset()` 한 번 호출로 Oxlint의 `extends`가 상속하지 않는 루트 전용 필드까지 포함한 완성된 설정을 받습니다.

### 2. 기본값부터 꽉 막힌 하네스

취향 논쟁보다 흔한 실패 모드—처리하지 않은 Promise, 모호한 불리언 분기, 묵인된 rejection, 상태 직접 변이, 이유 없는 `useEffect`—를 머지 전에 기계적으로 막는 것이 목적입니다.

- **오류(Error)**: 결함 또는 의도적으로 고정한 규칙입니다. 머지 전에 고쳐야 하며, 비활성화 주석은 [린트 예외](docs/reference/lint-exceptions.md)(영어)에 승인된 항목과 같은 줄 사유가 있을 때만 허용합니다.
- **경고(Warning)**: 문맥에 따라 판단할 검토 신호입니다. 고쳐도 더 명확해지지 않으면 그대로 둡니다. 경고만으로는 린트가 실패하지 않으며, 공통 명령에서 `--max-warnings 0`은 쓰지 않습니다.

### 3. TypeScript 스택별 분리

TypeScript와 타입 기반 린트가 기본으로 켜집니다(일반 JavaScript는 `typescript: false`). 런타임·프레임워크·테스트 규칙을 개별 프로필로 분리해 백엔드, 프런트엔드, 라이브러리, 테스트 각 영역이 표준 프레임워크 코드와 충돌하지 않으면서 필요한 검사를 받도록 합니다.

### 4. Oxlint 우선, ESLint는 빈틈만 보완

내장 규칙, `oxlint-tsgolint` 기반 타입 규칙, 커스텀 AST 규칙(`jsPlugins`)은 Oxlint가 전담합니다. ESLint는 Oxlint가 실행할 수 없는 영역—TypeScript 타입 체커가 필요한 커스텀 규칙과 `.astro` 컴포넌트—에만 최소한으로 얹습니다.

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

> `.ts`/`.mts` 설정에는 Node.js 22.18+와 TypeScript 7 호환 `tsconfig.json`이 필요합니다. `oxlint`와 `oxlint-tsgolint`는 항상 함께 업데이트하세요. 15개 전체 옵션과 이유는 [@sonsu-lee/oxlint-config](packages/oxlint-config/README.md)(영어)를 참고하세요.

### 선택 레이어

- **ESLint (타입 커스텀 규칙 & Astro)**: `pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config` — [설정 및 Astro 안내](packages/eslint-config/README.md)(영어)
- **Stylelint (CSS, CSS Modules, Tailwind v4 & Astro)**: `pnpm add -D stylelint @sonsu-lee/stylelint-config` — [설정 및 대상 안내](packages/stylelint-config/README.md)(영어)
- **AI 에이전트**: `@sonsu-lee/oxlint-config`에 셋업 스킬이 포함되어 있습니다 — [프롬프트](packages/oxlint-config/README.md#ai-agents)(영어)

## 문서

- [ARCHITECTURE.md](ARCHITECTURE.md)(영어) — 패키지 구조, 불변식, [규칙 정책](ARCHITECTURE.md#rule-policy)
- [docs/reference/lint-exceptions.md](docs/reference/lint-exceptions.md)(영어) — 승인된 오류 예외, 경고 문맥, 프로필 완화 목록
- [docs/reference/oxlint-constraints.md](docs/reference/oxlint-constraints.md)(영어) — Oxlint·tsgolint·ESLint·Astro 업스트림 제약·실험 기록
- [CONTRIBUTING.md](CONTRIBUTING.md)(영어) — 개발 환경, 규칙 추가 절차, 검증, 릴리스 방법

## 메인테이너와 기여

[@sonsu-lee](https://github.com/sonsu-lee)가 관리합니다. 질문과 제안은 [GitHub Issues](https://github.com/sonsu-lee/style-guide/issues)에 남겨주세요. 개인 설정이라 의도한 스타일을 바꾸는 PR은 받지 않을 수 있습니다.

## 라이선스

[MIT](LICENSE) © Sonsu Lee
