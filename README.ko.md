# style-guide

[English](README.md) | 한국어 | [日本語](README.ja.md)

린트·포매터 공용 설정과 커스텀 린트 규칙을 모아 둔 저장소입니다.

제가 JavaScript·TypeScript 프로젝트에서 쓰는 Oxlint 프리셋과 커스텀 규칙을 npm 패키지로 배포합니다.

## 특징

- **빠릅니다.** 내장 규칙은 타입 정보가 필요한 규칙(tsgolint)까지 Oxlint가 실행합니다. ESLint는 Oxlint로 실행할 수 없는 규칙에만 씁니다.
- **함수 하나로 설정합니다.** `preset()`이 Oxlint 설정 전체를 만들어 줍니다. Oxlint의 `extends`로는 넘어가지 않는 ignore 패턴과 설정도 들어 있습니다.
- **포매팅은 하지 않습니다.** 포매팅은 oxfmt가 맡기 때문에 린트 프리셋과 포매터가 서로 부딪히지 않습니다.

## 시작하기

```sh
pnpm add -D oxlint oxlint-tsgolint @sonsu-lee/oxlint-config
```

```ts
// oxlint.config.ts
import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(preset({ node: true }, { rules: { 'no-console': 'off' } }));
```

TypeScript와 타입 정보가 필요한 규칙이 기본으로 켜지며, 이 규칙에는 `oxlint-tsgolint`가 필요합니다. `oxlint`와 `oxlint-tsgolint`는 함께 올리세요. 각 Oxlint 릴리스의 peer 범위가 최소 버전을 정합니다(1.90.0–1.93.0: 7.0.2005, 1.94.0: 7.0.2007, 1.95.0 이상: 7.0.2008). tsgolint가 낡으면 panic이 나고 Oxlint는 보고서를 출력하지 않습니다. JavaScript 프로젝트에서는 `typescript: false`를 넘깁니다.

| 패키지 | 설명 |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config) | Oxlint 프리셋을 만드는 factory 함수 |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin) | Oxlint가 JS 플러그인으로 실행하는 커스텀 규칙 |
| [`@sonsu-lee/eslint-config`](packages/eslint-config) | 타입 정보를 읽는 커스텀 규칙용 ESLint flat config |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin) | `no-ignored-rejection` 등 타입 기반 규칙 |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config) | CSS, CSS Modules, Tailwind CSS v4, Astro 컴포넌트용 Stylelint 설정 |

타입 정보를 읽는 커스텀 규칙을 쓸 때만 ESLint를 설치하세요. Oxlint의 내장 타입 기반 규칙에는 ESLint가 필요하지 않습니다. 린터마다 설치가 따로 필요하고, 설정 패키지끼리 서로를 끌어오지는 않습니다.

```sh
# CSS, CSS Modules, Tailwind CSS v4
pnpm add -D stylelint @sonsu-lee/stylelint-config

# Oxlint 위에 얹는, 타입 정보를 읽는 커스텀 규칙
pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config
```

`@sonsu-lee/oxlint-config`는 `@sonsu-lee/oxlint-plugin`을, `@sonsu-lee/eslint-config`는 `@sonsu-lee/eslint-plugin`을 함께 설치합니다.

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
