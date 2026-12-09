# @dsmith-dev/core

## 0.7.0

### Minor Changes

- [#26](https://github.com/project-hh-org/dsmith/pull/26) [`0481411`](https://github.com/project-hh-org/dsmith/commit/04814110b32d501c06d4c9cf01de99d7a28cda2d) Thanks [@dahee90522](https://github.com/dahee90522)! - CLI and MCP messages are now in English by default, and you can switch to Korean.
  
  - Choose the output language with `--lang en|ko` (anywhere on the command line), the `DSMITH_LANG` environment variable, or `"lang"` in `.dsmith/config.json`. Without any of these, dsmith follows the system locale (`ko*` means Korean) and otherwise uses English.
  - Terminal output, reports, the guard PR comment and MCP tool text follow the chosen language. The ESLint plugin and the MCP server read `DSMITH_LANG`.
  - Files dsmith writes into the repo (token files, scaffolds, the AGENTS.md sections, slash commands and skills, the guard workflow, migrate commit messages) are now always in English, so a team gets the same files whatever language each person uses.
  - Files written by earlier versions with Korean headers are still recognized as dsmith's own, so `init`, `install` and `migrate --rename-prefix` keep updating them as before. Untouched generated files get the English text on the next run.
  - `/ds-audit` reads the report path from the `Report:` line (`리포트:` in Korean).

### Patch Changes

- Updated dependencies [[`0481411`](https://github.com/project-hh-org/dsmith/commit/04814110b32d501c06d4c9cf01de99d7a28cda2d)]:
  - @dsmith-dev/extractor-api@0.7.0

## 0.6.7

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/extractor-api@0.6.7

## 0.6.6

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/extractor-api@0.6.6

## 0.6.5

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/extractor-api@0.6.5

## 0.6.4

### Patch Changes

- [#17](https://github.com/project-hh-org/dsmith/pull/17) [`e7a567c`](https://github.com/project-hh-org/dsmith/commit/e7a567c419469e4c233a4bb76b6350d0b8c1afbd) Thanks [@dahee90522](https://github.com/dahee90522)! - npm 홈페이지를 https://dsmith.project-hh.com 으로 바꾸고, 개인정보 처리방침 링크를 새 도메인(https://dsmith.project-hh.com/privacy.html)으로 옮김.
- Updated dependencies [[`e7a567c`](https://github.com/project-hh-org/dsmith/commit/e7a567c419469e4c233a4bb76b6350d0b8c1afbd)]:
  - @dsmith-dev/extractor-api@0.6.4

## 0.6.3

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/extractor-api@0.6.3

## 0.6.2

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/extractor-api@0.6.2

## 0.6.1

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/extractor-api@0.6.1

## 0.6.0

### Minor Changes

- [#9](https://github.com/project-hh-org/dsmith/pull/9) [`9c14fe7`](https://github.com/project-hh-org/dsmith/commit/9c14fe7e59205d02d32cc6002e43d83b276735b0) Thanks [@dahee90522](https://github.com/dahee90522)! - Accuracy fixes. Translucent colors: normalized colors now carry `alpha` (only when < 1), so a translucent token such as `rgba(0,0,0,.5)` is no longer matched or suggested for an opaque value like `#000`, and translucent usages no longer inflate opaque color counts or leak into drafted tokens; W3C color tokens honor `alpha`. Multi-value shorthands: `padding: 8px 16px`, `margin: 0 16px` and similar now report every length operand (new `classifyDeclarationAll`; `classifyDeclaration` is unchanged), while migrate still skips them as `multi-value`. CSS Modules: new `css-modules` extractor analyzes `*.module.{css,scss}` with the same rules as plain CSS.

### Patch Changes

- Updated dependencies [[`9c14fe7`](https://github.com/project-hh-org/dsmith/commit/9c14fe7e59205d02d32cc6002e43d83b276735b0)]:
  - @dsmith-dev/extractor-api@0.6.0

## 0.5.0

### Minor Changes

- [#7](https://github.com/project-hh-org/dsmith/pull/7) [`54762c2`](https://github.com/project-hh-org/dsmith/commit/54762c253aed6215db885420ccaa1eca3f070e26) Thanks [@dahee90522](https://github.com/dahee90522)! - React Native: read function-form `style` (`Pressable`'s `({ pressed }) => …`), Reanimated `useAnimatedStyle` return objects, conditional property values, `withTiming`/`withSpring` targets and `interpolateColor` output ranges. Token choice: when several tokens share the same value, prefer the name that fits the property's role (background → `bg`/`surface`, text → `text`/`fg`/`on`, border → `border`/`outline`).

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/extractor-api@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/extractor-api@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/extractor-api@0.3.0

## 0.2.1

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/extractor-api@0.2.1

## 0.2.0

### Minor Changes

- [`2d716ee`](https://github.com/project-hh-org/dsmith/commit/2d716ee7c08e8f17e58509652041bb36499b48f5) Thanks [@dahee90522](https://github.com/dahee90522)! - AI 표면 추가: `dsmith install`(AI 도구 감지 → 슬래시 명령 8개와 MCP 서버 등록을 레포에 내려쓰기, `--dry-run`·`--force`·`--global`, 사용자가 고친 파일 보존), `dsmith mcp`(stdio MCP 서버), `dsmith decide`(중복·지역 재정의 컴포넌트 결정 카드와 기록). MCP 도구 6개: `resolve_token`, `lint_snippet`, `search_component`, `get_component`, `explain_decision`, `list_decisions`.

- [`f067062`](https://github.com/project-hh-org/dsmith/commit/f0670624f77e27da3e6947fb92b2f2b09d9f87be) Thanks [@dahee90522](https://github.com/dahee90522)! - DS 초안: `dsmith init`(W3C 토큰 초안·스캐폴드·커버리지), `dsmith ai`(컴포넌트 카탈로그·AGENTS.md DS 섹션), MCP가 카탈로그를 우선 사용.

- [`fe33b86`](https://github.com/project-hh-org/dsmith/commit/fe33b8669a0e11ca5275e507f4a683e78901219c) Thanks [@dahee90522](https://github.com/dahee90522)! - 적용·방어: `dsmith migrate`(토큰·결정 기반 컴포넌트 치환, 되돌리기, 브랜치 커밋), `dsmith guard`(ESLint 플러그인·PR 드리프트 검사), 규칙 엔진 공유.

### Patch Changes

- Updated dependencies [[`fe33b86`](https://github.com/project-hh-org/dsmith/commit/fe33b8669a0e11ca5275e507f4a683e78901219c)]:
  - @dsmith-dev/extractor-api@0.2.0

## 0.1.0

### Minor Changes

- [#1](https://github.com/project-hh-org/dsmith/pull/1) [`c012770`](https://github.com/project-hh-org/dsmith/commit/c012770cbec9c8ea0f42d1895307abbc741dc2d1) Thanks [@dahee90522](https://github.com/dahee90522)! - 첫 공개 배포: detect·audit, Extractor 6종

### Patch Changes

- Updated dependencies [[`c012770`](https://github.com/project-hh-org/dsmith/commit/c012770cbec9c8ea0f42d1895307abbc741dc2d1)]:
  - @dsmith-dev/extractor-api@0.1.0
