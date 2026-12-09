import { readFileSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import type { StyleProperty, StyleUsage } from "@dsmith-dev/extractor-api";
import type { CatalogToken } from "../catalog/model.js";
import { stripModulePath } from "../index/specifier.js";
import type { Token } from "../model/token.js";
import { collectCssVariables, readCssVariableTokens } from "./css-variables.js";
import { readJsThemeTokens } from "./js-theme.js";
import { proposalTokens } from "./proposal.js";
import { readW3cTokens } from "./w3c.js";
import { t as tr } from "@dsmith-dev/extractor-api";

export type TokenSourceKind = "token-file" | "proposal" | "catalog";

export interface LoadedToken extends Token {
  /** 이 토큰이 어디서 왔는지 — 토큰 파일에서 읽었는지, audit 클러스터에서 제안했는지, 카탈로그(.dsmith/catalog.json)에서 읽었는지 */
  source: "token-file" | "proposal" | "catalog";
  /** 토큰을 읽은 파일(token-file·catalog) */
  file?: string;
}

export interface LoadedTokens {
  /** 요약: 전부 파일이면 "token-file", 전부 제안이면 "proposal", 전부 카탈로그면 "catalog", 섞이면 "mixed". 토큰별 출처는 `tokens[].source` */
  source: "token-file" | "proposal" | "mixed" | "catalog";
  tokens: LoadedToken[];
  /** 실제로 읽은 토큰 파일 */
  files: string[];
  /** 읽지 않는 형식(.ts/.js)이거나 토큰을 읽지 못한 .json이라 건너뛴 detect.ds.tokenFiles */
  ignored: string[];
  /** 읽지 못한 파일, 색 토큰이 없다는 알림 등 */
  warnings: string[];
}

const CSS_FILE = /\.(css|scss)$/i;
const JS_FILE = /\.(ts|js|mjs)$/i;
const IMPORT_SUFFIXES = ["", ".ts", ".tsx", ".js", ".mjs", "/index.ts", "/index.tsx", "/index.js"];

/** 상대 경로 import를 root 상대 파일로 풀어 읽는다(JS 테마가 다른 모듈의 상수를 가리킬 때). 못 찾으면 null */
function resolveRelativeImport(root: string, from: string, specifier: string): { code: string; file: string } | null {
  const base = path.posix.join(path.posix.dirname(from), specifier);
  for (const suffix of IMPORT_SUFFIXES) {
    const file = `${base}${suffix}`;
    if (suffix === "" && !/\.[cm]?[jt]sx?$/.test(file)) continue;
    try {
      return { code: readFileSync(path.resolve(root, file), "utf8"), file };
    } catch {
      continue;
    }
  }
  return null;
}
const JSON_FILE = /\.json$/i;
const CATEGORIES: Token["category"][] = ["color", "spacing", "radius", "font-size"];

export { tokenCategoryOf } from "./category.js";

/**
 * DS 토큰 파일(.css/.scss)에서 토큰을 읽고, 파일에 토큰이 하나도 없는 카테고리는 audit 제안 토큰으로 채운다.
 * 같은 이름이 여러 파일에 있으면 먼저 나온 파일이 이긴다. var() 참조는 모든 파일에 걸쳐 푼다.
 * .json은 W3C Design Tokens(구형 문자열 값 포함)로 읽는다. CSS를 JSON보다 먼저 읽으므로 이름이 겹치면 CSS가 이긴다.
 * .ts/.js/.mjs는 `opts.jsFiles`에 든 것만 JS 테마 객체로 읽는다(`readJsThemeTokens`, CSS → JSON → JS 순). 토큰이 하나도 없으면 ignored.
 * jsFiles에 없는 .ts/.js(아무도 import하지 않는 theme.ts 등)는 읽지 않고 ignored — 사용 증거(결정 2a(b))가 없는 파일은 토큰이 아니다.
 * 단, 같은 디렉터리에 tokens.json이 있으면 init 산출 쌍이라 읽지도 ignored에 넣지도 않는다.
 */
export async function loadTokens(
  root: string,
  tokenFiles: string[],
  styles: StyleUsage[],
  /** jsFiles = JS 테마로 읽을 .ts/.js 파일(detect `ds.jsThemes`의 사용 증거를 통과한 것 + init이 만든 RN `tokens.ts`). 나머지 .ts/.js는 읽지 않고 ignored */
  opts: { jsFiles?: readonly string[] } = {},
): Promise<LoadedTokens> {
  const jsAllowed = new Set(opts.jsFiles ?? []);
  const files: string[] = [];
  const ignored: string[] = [];
  const warnings: string[] = [];
  const sources: { file: string; code: string }[] = [];
  const jsonSources: { file: string; code: string }[] = [];
  const jsSources: { file: string; code: string }[] = [];

  const jsonDirs = new Set(tokenFiles.filter((f) => /(^|\/)tokens\.json$/i.test(f)).map((f) => path.posix.dirname(f)));
  const ordered = [...tokenFiles.filter((f) => !JSON_FILE.test(f)), ...tokenFiles.filter((f) => JSON_FILE.test(f))];
  for (const file of ordered) {
    const isCss = CSS_FILE.test(file);
    const isJson = JSON_FILE.test(file);
    const isJs = JS_FILE.test(file) && jsAllowed.has(file);
    if (!isCss && !isJson) {
      if (/(^|\/)tokens\.(ts|js)$/i.test(file) && jsonDirs.has(path.posix.dirname(file))) continue;
      if (!isJs) {
        ignored.push(file);
        continue;
      }
    }
    try {
      const code = await fs.readFile(path.resolve(root, file), "utf8");
      (isJson ? jsonSources : isJs && !isCss ? jsSources : sources).push({ file, code });
      files.push(file);
    } catch {
      warnings.push(tr(`cannot read token file: ${file}`, `토큰 파일을 읽을 수 없음: ${file}`));
    }
  }

  const aliases = new Map<string, string>();
  for (const { code, file } of sources) {
    for (const [name, value] of collectCssVariables(code, file)) {
      if (!aliases.has(name)) aliases.set(name, value);
    }
  }

  const tokens: LoadedToken[] = [];
  const seen = new Set<string>();
  const byName = new Map<string, LoadedToken>();
  for (const { code, file } of sources) {
    for (const token of readCssVariableTokens(code, file, aliases)) {
      if (seen.has(token.name)) continue;
      seen.add(token.name);
      const loaded: LoadedToken = { ...token, source: "token-file", file };
      byName.set(token.name, loaded);
      tokens.push(loaded);
    }
  }
  for (const { code, file } of jsonSources) {
    const read = readW3cTokens(code, file);
    warnings.push(...read.warnings);
    if (read.tokens.length === 0 && read.warnings.length > 0) {
      ignored.push(file);
      files.splice(files.indexOf(file), 1);
      continue;
    }
    for (const token of read.tokens) {
      if (seen.has(token.name)) {
        // CSS가 먼저 이름을 차지했어도 같은 값이면 W3C의 DTCG 경로를 CSS 토큰에 실어 준다(init 산출은 tokens.css·tokens.json 쌍)
        const css = byName.get(token.name);
        if (
          css !== undefined &&
          css.path === undefined &&
          token.path !== undefined &&
          JSON.stringify(css.normalized) === JSON.stringify(token.normalized)
        ) {
          css.path = token.path;
        }
        continue;
      }
      seen.add(token.name);
      tokens.push({ ...token, source: "token-file", file });
    }
  }

  for (const { code, file } of jsSources) {
    const read = readJsThemeTokens(code, file, {
      module: stripModulePath(file),
      resolveImport: (specifier) => resolveRelativeImport(root, file, specifier),
    });
    if (read.tokens.length === 0) {
      ignored.push(file);
      files.splice(files.indexOf(file), 1);
      continue;
    }
    warnings.push(...read.warnings);
    for (const token of read.tokens) {
      if (seen.has(token.name)) {
        warnings.push(tr(`duplicate token name, using the first one read: ${token.name} (${file})`, `토큰 이름이 겹쳐 먼저 읽은 것을 씀: ${token.name} (${file})`));
        continue;
      }
      seen.add(token.name);
      tokens.push({ ...token, source: "token-file", file });
    }
  }

  if (files.length > 0 && !tokens.some((t) => t.category === "color")) {
    warnings.push(tr("No color tokens found in the token files", "토큰 파일에서 색 토큰을 찾지 못함"));
  }

  const fromFile = new Set(tokens.map((t) => t.category));
  const proposals = proposalTokens(styles).filter((t) => !fromFile.has(t.category));
  for (const category of CATEGORIES) {
    for (const token of proposals) {
      if (token.category === category) tokens.push({ ...token, source: "proposal" });
    }
  }

  const proposed = tokens.filter((t) => t.source === "proposal").length;
  const source = proposed === 0 && tokens.length > 0 ? "token-file" : proposed === tokens.length ? "proposal" : "mixed";
  return { source, tokens, files, ignored, warnings };
}

/**
 * 카탈로그 토큰을 source "catalog"로 싣고, 토큰이 없는 카테고리는 audit 제안(styles)으로 채운다(loadTokens와 같은 채움 규칙).
 * 카탈로그 토큰만 있으면 "catalog", 제안이 섞이면 "mixed".
 */
export function tokensFromCatalog(tokens: CatalogToken[], styles: StyleUsage[]): LoadedTokens {
  const out: LoadedToken[] = tokens.map((t) => ({ ...t, source: "catalog" as const }));
  const fromCatalog = new Set(out.map((t) => t.category));
  const proposals = proposalTokens(styles).filter((t) => !fromCatalog.has(t.category));
  for (const category of CATEGORIES) {
    for (const token of proposals) {
      if (token.category === category) out.push({ ...token, source: "proposal" });
    }
  }
  const proposed = out.filter((t) => t.source === "proposal").length;
  const source = proposed === 0 ? "catalog" : proposed === out.length ? "proposal" : "mixed";
  return { source, tokens: out, files: [...new Set(tokens.map((t) => t.file))], ignored: [], warnings: [] };
}
