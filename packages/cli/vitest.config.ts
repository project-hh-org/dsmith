import { defineConfig } from "vitest/config";

// 기존 테스트는 한국어 출력을 기준으로 쓰였다 — 출력 언어를 한국어로 고정한다. 영어(기본값) 출력은 i18n 테스트가 따로 본다.
// cli 테스트는 빌드된 CLI를 자식 프로세스로 여러 번 띄운다 — CI 러너에서 기본 5초를 넘기는 일이 있어 넉넉히 둔다
export default defineConfig({
  test: {
    testTimeout: 30_000,
    hookTimeout: 30_000,
    env: { DSMITH_LANG: "ko" },
  },
});
