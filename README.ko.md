# style-guide

[English](README.md) | 한국어 | [日本語](README.ja.md)

TypeScript 프로젝트를 위한 엄격한 스택별 린트 프리셋과 커스텀 규칙 모음입니다. Oxlint를 중심으로 쓰고, 필요한 경우에만 ESLint와 Stylelint를 더합니다.

## 목차

- [개요](#개요)
- [하려고 하는 일](#하려고-하는-일)
- [Getting Started](#getting-started)
- [문서](#문서)

## 개요

이 레포지토리에서는 3개 린터 레이어를 5개 npm 패키지로 나누어 배포합니다. 각 설정 패키지는 서로 의존하지 않으므로, 프로젝트에 필요한 린터만 골라 설치하면 됩니다.

| 패키지 | 역할 |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config/README.md) | 16개 스택·런타임 프로필을 지원하는 Oxlint 루트 프리셋 팩토리 (`@sonsu-lee/oxlint-plugin` 포함) |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin/README.md) | Oxlint JS 플러그인으로 동작하는 커스텀 AST 규칙 (ESLint 호환) |
| [`@sonsu-lee/eslint-config`](packages/eslint-config/README.md) | 타입 기반 커스텀 규칙과 Astro 컴포넌트용 ESLint flat config (`@sonsu-lee/eslint-plugin` 포함) |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin/README.md) | 타입 기반 커스텀 규칙 (`no-ignored-rejection`, `no-query-rest-destructuring`, `no-void-query-fn`) |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config/README.md) | CSS, CSS Modules, Tailwind CSS v4, Astro `<style>` 블록용 Stylelint 프리셋 |

### 그래서 이게 뭔가요?

새 프로젝트를 시작할 때마다 린트 설정을 처음부터 다시 맞추는 일은 번거롭고, 저장소마다 규칙이 조금씩 어긋나기 쉽습니다. 이 레포지토리는 개인적으로 쓰는 린트 구성을 모듈형 패키지로 묶어, 어느 프로젝트에 붙여도 같은 수준의 기준을 유지하는 **엄격한 하네스**(strict harness)로 쓰기 위해 만들었습니다. 사람뿐 아니라 AI 코딩 에이전트에게도 동일한 가드레일을 적용합니다.

- **포매터나 올인원 템플릿이 아닙니다.** 코드 포매팅은 `oxfmt`에 맡기고, 린트 규칙은 실제 결함과 의도적으로 정한 규칙에만 집중합니다.
- **하나의 거대한 규칙 묶음이 아닙니다.** TypeScript를 기본으로 두고, 런타임과 프레임워크별 규칙(`node`, `server`, `react`, `nextjs`, `tanstackQuery`, `tanstackRouter`, `reactRouter`, `xstate`, `stylex`, `panda`, `cdk`, `vitest`, `nestjs`, Astro)은 선택 옵션으로 분리했습니다. 실제로 쓰는 스택만 골라 켤 수 있습니다.

## 하려고 하는 일

### 1. 반복되는 초기 세팅 줄이기

프로젝트마다 플러그인 목록, ignore 패턴, 전역 환경, 타입 체크 옵션을 복사해 맞출 필요가 없습니다. `preset()`을 한 번만 호출하면 Oxlint의 `extends`가 상속하지 않는 루트 전용 필드까지 모두 포함된 완성된 설정을 돌려줍니다.

### 2. 기본값부터 엄격한 하네스 유지하기

스타일 취향보다 자주 발생하는 실수를 머지 전에 자동으로 걸러내는 데 초점을 둡니다. 처리하지 않은 Promise, 모호한 불리언 조건, 조용히 무시되는 rejection, 의도치 않은 상태 변경, 이유 없이 작성된 `useEffect` 같은 패턴을 규칙으로 막습니다.

- **오류(Error)**: 명백한 결함이거나 의도적으로 고정한 규칙입니다. 머지 전에 반드시 수정해야 하며, 비활성화 주석은 [린트 예외](docs/reference/lint-exceptions.md)(영어)에 승인된 항목에 한해 같은 줄에 사유를 적었을 때만 허용합니다.
- **경고(Warning)**: 문맥을 보고 판단할 검토 신호입니다. 고쳐도 코드가 더 명확해지지 않는다면 그대로 두어도 됩니다. 경고만으로는 린트가 실패하지 않으며, 공용 스크립트에도 `--max-warnings 0`을 넣지 않습니다.

### 3. TypeScript 스택별로 깔끔하게 분리하기

TypeScript와 타입 기반 린트는 기본으로 켜져 있습니다(일반 JavaScript 프로젝트는 `typescript: false`로 끌 수 있습니다). 런타임, 프레임워크, 테스트 규칙을 각각의 프로필로 나누어 백엔드·프런트엔드·라이브러리·테스트 환경이 표준 프레임워크 관용구와 부딪히지 않으면서 필요한 검사만 받도록 구성했습니다.

### 4. Oxlint를 우선 쓰고, ESLint는 빈틈만 채우기

내장 규칙과 `oxlint-tsgolint` 기반 타입 규칙, 그리고 `jsPlugins` 커스텀 AST 규칙은 모두 Oxlint에서 빠르게 실행합니다. ESLint는 Oxlint가 직접 처리할 수 없는 영역인 TypeScript 타입 체커 기반 커스텀 규칙과 `.astro` 컴포넌트에만 최소한으로 얹습니다.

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

> `.ts`/`.mts` 설정 파일을 쓰려면 Node.js 22.18 이상과 TypeScript 7 호환 `tsconfig.json`이 필요합니다. `oxlint`와 `oxlint-tsgolint`는 항상 함께 업데이트하세요. 17개 전체 옵션과 선택 기준은 [@sonsu-lee/oxlint-config](packages/oxlint-config/README.md)(영어)에서 확인할 수 있습니다.

### 선택 레이어

- **ESLint (타입 기반 커스텀 규칙 · Astro)**: `pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config` ([설정 및 Astro 안내](packages/eslint-config/README.md), 영어)
- **Stylelint (CSS · CSS Modules · Tailwind v4 · Astro)**: `pnpm add -D stylelint @sonsu-lee/stylelint-config` ([설정 및 대상 안내](packages/stylelint-config/README.md), 영어)
- **AI 에이전트**: `@sonsu-lee/oxlint-config`에 셋업 스킬이 함께 들어 있습니다 ([프롬프트 보기](packages/oxlint-config/README.md#ai-agents), 영어)

## 문서

- [ARCHITECTURE.md](ARCHITECTURE.md)(영어): 패키지 구조, 불변식, [규칙 정책](ARCHITECTURE.md#rule-policy)
- [docs/reference/lint-exceptions.md](docs/reference/lint-exceptions.md)(영어): 승인된 오류 예외, 경고 문맥, 프로필 완화 목록
- [docs/reference/oxlint-constraints.md](docs/reference/oxlint-constraints.md)(영어): Oxlint·tsgolint·ESLint·Astro·Panda CSS 업스트림 제약 및 실험 기록
- [CONTRIBUTING.md](CONTRIBUTING.md)(영어): 개발 환경, 규칙 추가 절차, 검증, 릴리스 방법

## 메인테이너와 기여

[@sonsu-lee](https://github.com/sonsu-lee)가 관리합니다. 질문이나 버그 제보는 [GitHub Issues](https://github.com/sonsu-lee/style-guide/issues)에 편하게 남겨 주세요. 다만 개인 기준을 담은 설정이므로 의도한 스타일을 바꾸는 PR은 받지 않을 수 있습니다.

## 라이선스

[MIT](LICENSE) © Sonsu Lee
