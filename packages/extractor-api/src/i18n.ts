import fs from "node:fs";
import path from "node:path";

/**
 * Output language for every user-facing message dsmith prints (CLI, MCP server, generated files).
 *
 * The active language lives in the `DSMITH_LANG` environment variable, so every dsmith package
 * (and every child process) sees the same value without sharing module state.
 * The CLI resolves it once at startup with {@link resolveLang} and writes it back with {@link setLang}.
 */
export type Lang = "en" | "ko";

export const LANGS: readonly Lang[] = ["en", "ko"];
export const LANG_ENV = "DSMITH_LANG";

/** "ko", "ko-KR", "ko_KR.UTF-8" → "ko"; "en", "en_US" → "en"; anything else → undefined. */
export function normalizeLang(value: string | undefined | null): Lang | undefined {
  if (typeof value !== "string") return undefined;
  const code = value.trim().toLowerCase().split(/[-_.@]/)[0];
  return code === "ko" || code === "en" ? code : undefined;
}

/** The active language. Defaults to English. */
export function currentLang(): Lang {
  return normalizeLang(process.env[LANG_ENV]) ?? "en";
}

export function setLang(lang: Lang): void {
  process.env[LANG_ENV] = lang;
}

/** Pick the message for the active language. Both variants are always written next to each other. */
export function t(en: string, ko: string): string {
  return currentLang() === "ko" ? ko : en;
}

/** Language of the operating system, from the usual locale variables or Intl. */
export function systemLang(env: NodeJS.ProcessEnv = process.env): Lang | undefined {
  for (const name of ["LC_ALL", "LC_MESSAGES", "LANG", "LANGUAGE"]) {
    const value = env[name];
    if (value === undefined || value === "" || value === "C" || value === "POSIX") continue;
    return normalizeLang(value) ?? "en";
  }
  try {
    return normalizeLang(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return undefined;
  }
}

/** `lang` from `<root>/.dsmith/config.json`, if the file exists and names a supported language. */
export function configLang(root: string): Lang | undefined {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(root, ".dsmith", "config.json"), "utf8")) as unknown;
    if (raw !== null && typeof raw === "object" && "lang" in raw) {
      return normalizeLang((raw as { lang?: unknown }).lang as string | undefined);
    }
  } catch {
    // no config file, or not JSON: ignore
  }
  return undefined;
}

export interface ResolveLangOptions {
  /** Value of a `--lang` flag, if one was given. */
  flag?: string | undefined;
  /** Project root, to read `.dsmith/config.json`. */
  root?: string | undefined;
  env?: NodeJS.ProcessEnv;
}

/**
 * Resolve the output language, first match wins:
 * 1. `--lang` flag  2. `DSMITH_LANG`  3. `lang` in `.dsmith/config.json`  4. system locale  5. English.
 * Throws on an unsupported `--lang` value so typos are not silently ignored.
 */
export function resolveLang(options: ResolveLangOptions = {}): Lang {
  const env = options.env ?? process.env;
  if (options.flag !== undefined) {
    const lang = normalizeLang(options.flag);
    if (lang === undefined) throw new Error(`--lang must be one of ${LANGS.join(" | ")}: ${options.flag}`);
    return lang;
  }
  return (
    normalizeLang(env[LANG_ENV]) ??
    (options.root === undefined ? undefined : configLang(options.root)) ??
    systemLang(env) ??
    "en"
  );
}
