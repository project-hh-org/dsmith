# @dsmith-dev/eslint-plugin

## 0.7.0

### Patch Changes

- Updated dependencies [[`0481411`](https://github.com/project-hh-org/dsmith/commit/04814110b32d501c06d4c9cf01de99d7a28cda2d)]:
  - @dsmith-dev/core@0.7.0
  - @dsmith-dev/extractor-api@0.7.0
  - @dsmith-dev/extractor-css@0.7.0
  - @dsmith-dev/extractor-inline-style@0.7.0
  - @dsmith-dev/extractor-mui-sx@0.7.0
  - @dsmith-dev/extractor-react-native@0.7.0
  - @dsmith-dev/extractor-styled@0.7.0
  - @dsmith-dev/extractor-tailwind@0.7.0
  - @dsmith-dev/extractor-emotion@0.7.0

## 0.6.7

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/core@0.6.7
  - @dsmith-dev/extractor-api@0.6.7
  - @dsmith-dev/extractor-css@0.6.7
  - @dsmith-dev/extractor-emotion@0.6.7
  - @dsmith-dev/extractor-inline-style@0.6.7
  - @dsmith-dev/extractor-mui-sx@0.6.7
  - @dsmith-dev/extractor-react-native@0.6.7
  - @dsmith-dev/extractor-styled@0.6.7
  - @dsmith-dev/extractor-tailwind@0.6.7

## 0.6.6

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/core@0.6.6
  - @dsmith-dev/extractor-api@0.6.6
  - @dsmith-dev/extractor-css@0.6.6
  - @dsmith-dev/extractor-emotion@0.6.6
  - @dsmith-dev/extractor-inline-style@0.6.6
  - @dsmith-dev/extractor-mui-sx@0.6.6
  - @dsmith-dev/extractor-react-native@0.6.6
  - @dsmith-dev/extractor-styled@0.6.6
  - @dsmith-dev/extractor-tailwind@0.6.6

## 0.6.5

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/core@0.6.5
  - @dsmith-dev/extractor-api@0.6.5
  - @dsmith-dev/extractor-css@0.6.5
  - @dsmith-dev/extractor-emotion@0.6.5
  - @dsmith-dev/extractor-inline-style@0.6.5
  - @dsmith-dev/extractor-mui-sx@0.6.5
  - @dsmith-dev/extractor-react-native@0.6.5
  - @dsmith-dev/extractor-styled@0.6.5
  - @dsmith-dev/extractor-tailwind@0.6.5

## 0.6.4

### Patch Changes

- [#17](https://github.com/project-hh-org/dsmith/pull/17) [`e7a567c`](https://github.com/project-hh-org/dsmith/commit/e7a567c419469e4c233a4bb76b6350d0b8c1afbd) Thanks [@dahee90522](https://github.com/dahee90522)! - npm 홈페이지를 https://dsmith.project-hh.com 으로 바꾸고, 개인정보 처리방침 링크를 새 도메인(https://dsmith.project-hh.com/privacy.html)으로 옮김.
- Updated dependencies [[`e7a567c`](https://github.com/project-hh-org/dsmith/commit/e7a567c419469e4c233a4bb76b6350d0b8c1afbd)]:
  - @dsmith-dev/core@0.6.4
  - @dsmith-dev/extractor-api@0.6.4
  - @dsmith-dev/extractor-css@0.6.4
  - @dsmith-dev/extractor-emotion@0.6.4
  - @dsmith-dev/extractor-inline-style@0.6.4
  - @dsmith-dev/extractor-mui-sx@0.6.4
  - @dsmith-dev/extractor-react-native@0.6.4
  - @dsmith-dev/extractor-styled@0.6.4
  - @dsmith-dev/extractor-tailwind@0.6.4

## 0.6.3

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/core@0.6.3
  - @dsmith-dev/extractor-api@0.6.3
  - @dsmith-dev/extractor-css@0.6.3
  - @dsmith-dev/extractor-emotion@0.6.3
  - @dsmith-dev/extractor-inline-style@0.6.3
  - @dsmith-dev/extractor-mui-sx@0.6.3
  - @dsmith-dev/extractor-react-native@0.6.3
  - @dsmith-dev/extractor-styled@0.6.3
  - @dsmith-dev/extractor-tailwind@0.6.3

## 0.6.2

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/core@0.6.2
  - @dsmith-dev/extractor-api@0.6.2
  - @dsmith-dev/extractor-css@0.6.2
  - @dsmith-dev/extractor-emotion@0.6.2
  - @dsmith-dev/extractor-inline-style@0.6.2
  - @dsmith-dev/extractor-mui-sx@0.6.2
  - @dsmith-dev/extractor-react-native@0.6.2
  - @dsmith-dev/extractor-styled@0.6.2
  - @dsmith-dev/extractor-tailwind@0.6.2

## 0.6.1

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/core@0.6.1
  - @dsmith-dev/extractor-api@0.6.1
  - @dsmith-dev/extractor-css@0.6.1
  - @dsmith-dev/extractor-emotion@0.6.1
  - @dsmith-dev/extractor-inline-style@0.6.1
  - @dsmith-dev/extractor-mui-sx@0.6.1
  - @dsmith-dev/extractor-react-native@0.6.1
  - @dsmith-dev/extractor-styled@0.6.1
  - @dsmith-dev/extractor-tailwind@0.6.1

## 0.6.0

### Minor Changes

- [#9](https://github.com/project-hh-org/dsmith/pull/9) [`9c14fe7`](https://github.com/project-hh-org/dsmith/commit/9c14fe7e59205d02d32cc6002e43d83b276735b0) Thanks [@dahee90522](https://github.com/dahee90522)! - Accuracy fixes. Translucent colors: normalized colors now carry `alpha` (only when < 1), so a translucent token such as `rgba(0,0,0,.5)` is no longer matched or suggested for an opaque value like `#000`, and translucent usages no longer inflate opaque color counts or leak into drafted tokens; W3C color tokens honor `alpha`. Multi-value shorthands: `padding: 8px 16px`, `margin: 0 16px` and similar now report every length operand (new `classifyDeclarationAll`; `classifyDeclaration` is unchanged), while migrate still skips them as `multi-value`. CSS Modules: new `css-modules` extractor analyzes `*.module.{css,scss}` with the same rules as plain CSS.

### Patch Changes

- Updated dependencies [[`9c14fe7`](https://github.com/project-hh-org/dsmith/commit/9c14fe7e59205d02d32cc6002e43d83b276735b0)]:
  - @dsmith-dev/extractor-api@0.6.0
  - @dsmith-dev/core@0.6.0
  - @dsmith-dev/extractor-css@0.6.0
  - @dsmith-dev/extractor-styled@0.6.0
  - @dsmith-dev/extractor-emotion@0.6.0
  - @dsmith-dev/extractor-inline-style@0.6.0
  - @dsmith-dev/extractor-mui-sx@0.6.0
  - @dsmith-dev/extractor-react-native@0.6.0
  - @dsmith-dev/extractor-tailwind@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [[`54762c2`](https://github.com/project-hh-org/dsmith/commit/54762c253aed6215db885420ccaa1eca3f070e26)]:
  - @dsmith-dev/extractor-react-native@0.5.0
  - @dsmith-dev/core@0.5.0
  - @dsmith-dev/extractor-css@0.5.0
  - @dsmith-dev/extractor-inline-style@0.5.0
  - @dsmith-dev/extractor-mui-sx@0.5.0
  - @dsmith-dev/extractor-styled@0.5.0
  - @dsmith-dev/extractor-tailwind@0.5.0
  - @dsmith-dev/extractor-emotion@0.5.0
  - @dsmith-dev/extractor-api@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/core@0.4.0
  - @dsmith-dev/extractor-api@0.4.0
  - @dsmith-dev/extractor-css@0.4.0
  - @dsmith-dev/extractor-emotion@0.4.0
  - @dsmith-dev/extractor-inline-style@0.4.0
  - @dsmith-dev/extractor-mui-sx@0.4.0
  - @dsmith-dev/extractor-react-native@0.4.0
  - @dsmith-dev/extractor-styled@0.4.0
  - @dsmith-dev/extractor-tailwind@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/core@0.3.0
  - @dsmith-dev/extractor-api@0.3.0
  - @dsmith-dev/extractor-css@0.3.0
  - @dsmith-dev/extractor-emotion@0.3.0
  - @dsmith-dev/extractor-inline-style@0.3.0
  - @dsmith-dev/extractor-mui-sx@0.3.0
  - @dsmith-dev/extractor-styled@0.3.0
  - @dsmith-dev/extractor-tailwind@0.3.0

## 0.2.1

### Patch Changes

- Updated dependencies []:
  - @dsmith-dev/core@0.2.1
  - @dsmith-dev/extractor-api@0.2.1
  - @dsmith-dev/extractor-css@0.2.1
  - @dsmith-dev/extractor-emotion@0.2.1
  - @dsmith-dev/extractor-inline-style@0.2.1
  - @dsmith-dev/extractor-mui-sx@0.2.1
  - @dsmith-dev/extractor-styled@0.2.1
  - @dsmith-dev/extractor-tailwind@0.2.1

## 0.2.0

### Minor Changes

- [`fe33b86`](https://github.com/project-hh-org/dsmith/commit/fe33b8669a0e11ca5275e507f4a683e78901219c) Thanks [@dahee90522](https://github.com/dahee90522)! - 적용·방어: `dsmith migrate`(토큰·결정 기반 컴포넌트 치환, 되돌리기, 브랜치 커밋), `dsmith guard`(ESLint 플러그인·PR 드리프트 검사), 규칙 엔진 공유.

### Patch Changes

- Updated dependencies [[`2d716ee`](https://github.com/project-hh-org/dsmith/commit/2d716ee7c08e8f17e58509652041bb36499b48f5), [`f067062`](https://github.com/project-hh-org/dsmith/commit/f0670624f77e27da3e6947fb92b2f2b09d9f87be), [`fe33b86`](https://github.com/project-hh-org/dsmith/commit/fe33b8669a0e11ca5275e507f4a683e78901219c)]:
  - @dsmith-dev/core@0.2.0
  - @dsmith-dev/extractor-api@0.2.0
  - @dsmith-dev/extractor-css@0.2.0
  - @dsmith-dev/extractor-emotion@0.2.0
  - @dsmith-dev/extractor-inline-style@0.2.0
  - @dsmith-dev/extractor-mui-sx@0.2.0
  - @dsmith-dev/extractor-styled@0.2.0
  - @dsmith-dev/extractor-tailwind@0.2.0
