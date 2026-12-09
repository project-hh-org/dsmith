import { defineConfig } from "vitest/config";

// 기존 테스트는 한국어 출력을 기준으로 쓰였다 — 출력 언어를 한국어로 고정한다. 영어(기본값) 출력은 i18n 테스트가 따로 본다.
export default defineConfig({
  test: {
    env: { DSMITH_LANG: "ko" },
  },
});
