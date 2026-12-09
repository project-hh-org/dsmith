# @dsmith-dev/extractor-api

## 0.7.0

### Minor Changes

- [#26](https://github.com/project-hh-org/dsmith/pull/26) [`0481411`](https://github.com/project-hh-org/dsmith/commit/04814110b32d501c06d4c9cf01de99d7a28cda2d) Thanks [@dahee90522](https://github.com/dahee90522)! - CLI and MCP messages are now in English by default, and you can switch to Korean.
  
  - Choose the output language with `--lang en|ko` (anywhere on the command line), the `DSMITH_LANG` environment variable, or `"lang"` in `.dsmith/config.json`. Without any of these, dsmith follows the system locale (`ko*` means Korean) and otherwise uses English.
  - Terminal output, reports, the guard PR comment and MCP tool text follow the chosen language. The ESLint plugin and the MCP server read `DSMITH_LANG`.
  - Files dsmith writes into the repo (token files, scaffolds, the AGENTS.md sections, slash commands and skills, the guard workflow, migrate commit messages) are now always in English, so a team gets the same files whatever language each person uses.
  - Files written by earlier versions with Korean headers are still recognized as dsmith's own, so `init`, `install` and `migrate --rename-prefix` keep updating them as before. Untouched generated files get the English text on the next run.
  - `/ds-audit` reads the report path from the `Report:` line (`리포트:` in Korean).

## 0.6.7

No changes in this release.

## 0.6.6

No changes in this release.

## 0.6.5

No changes in this release.

## 0.6.4

### Patch Changes

- [#17](https://github.com/project-hh-org/dsmith/pull/17) [`e7a567c`](https://github.com/project-hh-org/dsmith/commit/e7a567c419469e4c233a4bb76b6350d0b8c1afbd) Thanks [@dahee90522](https://github.com/dahee90522)! - npm 홈페이지를 https://dsmith.project-hh.com 으로 바꾸고, 개인정보 처리방침 링크를 새 도메인(https://dsmith.project-hh.com/privacy.html)으로 옮김.

## 0.6.3

No changes in this release.

## 0.6.2

No changes in this release.

## 0.6.1

No changes in this release.

## 0.6.0

### Minor Changes

- [#9](https://github.com/project-hh-org/dsmith/pull/9) [`9c14fe7`](https://github.com/project-hh-org/dsmith/commit/9c14fe7e59205d02d32cc6002e43d83b276735b0) Thanks [@dahee90522](https://github.com/dahee90522)! - Accuracy fixes. Translucent colors: normalized colors now carry `alpha` (only when < 1), so a translucent token such as `rgba(0,0,0,.5)` is no longer matched or suggested for an opaque value like `#000`, and translucent usages no longer inflate opaque color counts or leak into drafted tokens; W3C color tokens honor `alpha`. Multi-value shorthands: `padding: 8px 16px`, `margin: 0 16px` and similar now report every length operand (new `classifyDeclarationAll`; `classifyDeclaration` is unchanged), while migrate still skips them as `multi-value`. CSS Modules: new `css-modules` extractor analyzes `*.module.{css,scss}` with the same rules as plain CSS.

## 0.5.0

No changes in this release.

## 0.4.0

No changes in this release.

## 0.3.0

No changes in this release.

## 0.2.1

No changes in this release.

## 0.2.0

### Minor Changes

- [`fe33b86`](https://github.com/project-hh-org/dsmith/commit/fe33b8669a0e11ca5275e507f4a683e78901219c) Thanks [@dahee90522](https://github.com/dahee90522)! - 적용·방어: `dsmith migrate`(토큰·결정 기반 컴포넌트 치환, 되돌리기, 브랜치 커밋), `dsmith guard`(ESLint 플러그인·PR 드리프트 검사), 규칙 엔진 공유.

## 0.1.0

### Minor Changes

- [#1](https://github.com/project-hh-org/dsmith/pull/1) [`c012770`](https://github.com/project-hh-org/dsmith/commit/c012770cbec9c8ea0f42d1895307abbc741dc2d1) Thanks [@dahee90522](https://github.com/dahee90522)! - 첫 공개 배포: detect·audit, Extractor 6종
