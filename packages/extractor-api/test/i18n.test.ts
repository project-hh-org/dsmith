import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { configLang, currentLang, normalizeLang, resolveLang, setLang, systemLang, t } from "../src/i18n.js";

const saved = process.env.DSMITH_LANG;
afterEach(() => {
  process.env.DSMITH_LANG = saved;
});

function tmpRoot(config?: unknown): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "dsmith-i18n-"));
  if (config !== undefined) {
    fs.mkdirSync(path.join(root, ".dsmith"));
    fs.writeFileSync(path.join(root, ".dsmith", "config.json"), typeof config === "string" ? config : JSON.stringify(config));
  }
  return root;
}

describe("normalizeLang", () => {
  it("accepts language codes with region and encoding", () => {
    expect(normalizeLang("ko")).toBe("ko");
    expect(normalizeLang("ko-KR")).toBe("ko");
    expect(normalizeLang("ko_KR.UTF-8")).toBe("ko");
    expect(normalizeLang("EN_us")).toBe("en");
  });
  it("returns undefined for unsupported or missing values", () => {
    expect(normalizeLang("fr")).toBeUndefined();
    expect(normalizeLang("")).toBeUndefined();
    expect(normalizeLang(undefined)).toBeUndefined();
  });
});

describe("t / currentLang / setLang", () => {
  it("defaults to English when DSMITH_LANG is unset or unknown", () => {
    delete process.env.DSMITH_LANG;
    expect(currentLang()).toBe("en");
    expect(t("hello", "안녕")).toBe("hello");
    process.env.DSMITH_LANG = "xx";
    expect(currentLang()).toBe("en");
  });
  it("switches to Korean with setLang", () => {
    setLang("ko");
    expect(process.env.DSMITH_LANG).toBe("ko");
    expect(t("hello", "안녕")).toBe("안녕");
    setLang("en");
    expect(t("hello", "안녕")).toBe("hello");
  });
});

describe("systemLang", () => {
  it("reads the locale variables in order and skips C/POSIX", () => {
    expect(systemLang({ LC_ALL: "ko_KR.UTF-8", LANG: "en_US.UTF-8" })).toBe("ko");
    expect(systemLang({ LC_ALL: "C", LANG: "ko_KR.UTF-8" })).toBe("ko");
    expect(systemLang({ LANG: "fr_FR.UTF-8" })).toBe("en");
  });
});

describe("configLang", () => {
  it("reads lang from .dsmith/config.json", () => {
    expect(configLang(tmpRoot({ lang: "ko" }))).toBe("ko");
    expect(configLang(tmpRoot({ lang: "de" }))).toBeUndefined();
    expect(configLang(tmpRoot({}))).toBeUndefined();
  });
  it("ignores a missing or broken config", () => {
    expect(configLang(tmpRoot())).toBeUndefined();
    expect(configLang(tmpRoot("{not json"))).toBeUndefined();
  });
});

describe("resolveLang", () => {
  const koRoot = tmpRoot({ lang: "ko" });
  it("order: flag > DSMITH_LANG > config > system > en", () => {
    expect(resolveLang({ flag: "en", root: koRoot, env: { DSMITH_LANG: "ko", LANG: "ko_KR" } })).toBe("en");
    expect(resolveLang({ root: koRoot, env: { DSMITH_LANG: "en", LANG: "ko_KR" } })).toBe("en");
    expect(resolveLang({ root: koRoot, env: { LANG: "en_US" } })).toBe("ko");
    expect(resolveLang({ root: tmpRoot(), env: { LANG: "ko_KR.UTF-8" } })).toBe("ko");
    expect(resolveLang({ root: tmpRoot(), env: { LANG: "de_DE" } })).toBe("en");
  });
  it("throws on an unsupported --lang value", () => {
    expect(() => resolveLang({ flag: "fr", env: {} })).toThrow("--lang must be one of en | ko: fr");
  });
});
