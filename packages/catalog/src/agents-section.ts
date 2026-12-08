import type { Catalog, CatalogComponent, CatalogSource } from "@dsmith-dev/core";
import { t } from "@dsmith-dev/core";

/** 스펙 §3 예약 마커 — install의 `<!-- dsmith:start -->`와 별개 블록 */
export const DS_MARKERS = { start: "<!-- dsmith:ds:start -->", end: "<!-- dsmith:ds:end -->" } as const;

/**
 * 섹션에 적는 MCP 도구 이름. catalog → mcp-server 의존을 피하려고 상수로 둔다
 * (mcp-server의 TOOL_NAMES와 같은지는 Task 8 일관성 테스트가 대조).
 */
export const MCP_TOOL_NAMES_IN_SECTION: readonly string[] = [
  "resolve_token",
  "lint_snippet",
  "search_component",
  "get_component",
  "explain_decision",
  "list_decisions",
];

export const SECTION_MAX_LINES = 80;

const TOP_COMPONENTS = 20;
const MAX_DEPRECATED = 10;
const MAX_SCAFFOLDS = 20;
const MAX_TOKEN_FILES = 3;
const DEPRECATED_NOTE_MAX = 80;

/** 마커 모양·줄바꿈이 본문에 섞이지 않게 한 줄로 만든다 */
function oneLine(text: string, max?: number): string {
  let s = text.replace(/<!--|-->/g, "").replace(/\s+/g, " ").trim();
  if (max !== undefined && s.length > max) {
    // 마크다운 링크 `[글](주소)` 한가운데서 자르면 깨진 링크가 남는다 — 링크 앞에서 자른다.
    let cut = max - 1;
    for (const m of s.matchAll(/!?\[[^\]]*\]\([^)]*\)/g)) {
      const start = m.index ?? 0;
      if (start < cut && start + m[0].length > cut) {
        cut = start;
        break;
      }
    }
    s = `${s.slice(0, cut).trimEnd()}…`;
  }
  return s;
}

function tick(s: string): string {
  return `\`${oneLine(s).replace(/`/g, "'")}\``;
}

function sourceLabel(s: CatalogSource): string {
  if (s.origin === "ds-npm") {
    const name = s.packageName ?? "(unknown)";
    return `${tick(s.packageVersion === undefined ? name : `${name}@${s.packageVersion}`)} (npm)`;
  }
  if (s.origin === "init") {
    const dir = (s.dir ?? "design-system/components").replace(/\/components$/, "");
    return `${tick(`${dir === "components" ? "." : dir}/`)} (dsmith init draft)`;
  }
  return `${tick(s.dir ?? ".")} (local)`;
}

/** init 산출 소스의 산출 디렉터리("design-system/components" → "design-system") */
function initDirOf(s: CatalogSource): string {
  return (s.dir ?? "design-system/components").replace(/\/components$/, "");
}

/** 이 값을 만든 모양: 토큰이 전부 JS 테마 객체 멤버(`colors.surface`)다 */
function isJsOnly(catalog: Catalog): boolean {
  return catalog.tokens.length > 0 && catalog.tokens.every((t) => t.js !== undefined);
}

/** `a.ts`의 JS 객체 `colors`·`spacing`; `b.ts`의 JS 객체 `x`. 객체 순서는 테마 소스 순(detect.ds.jsThemes), 없으면 이름순 */
function jsTokenLine(catalog: Catalog, themes: readonly { file: string; exports: readonly string[] }[]): string {
  const byFile = new Map<string, string[]>();
  for (const t of catalog.tokens) {
    if (t.js === undefined) continue;
    const list = byFile.get(t.file) ?? [];
    if (!list.includes(t.js.export)) list.push(t.js.export);
    byFile.set(t.file, list);
  }
  const all: string[] = [];
  const parts = [...byFile].slice(0, MAX_TOKEN_FILES).map(([file, found]) => {
    const declared = themes.find((th) => th.file === file)?.exports.filter((e) => found.includes(e)) ?? [];
    const names = declared.length > 0 ? declared : found;
    all.push(...names);
    return `JS objects ${names.map(tick).join(", ")} in ${tick(file)}`;
  });
  const more = byFile.size > MAX_TOKEN_FILES ? ` and ${byFile.size - MAX_TOKEN_FILES} more files` : "";
  const example = all.includes("colors") ? "colors" : (all[0] ?? "colors");
  return `- Tokens: ${parts.join("; ")}${more}. Import these objects and reference style values from them (e.g. \`${example}.<name>\`); do not write hex values or raw numbers`;
}

function tokenLine(catalog: Catalog, themes: readonly { file: string; exports: readonly string[] }[]): string | null {
  if (isJsOnly(catalog)) return jsTokenLine(catalog, themes);
  const files = [...new Set(catalog.tokens.map((t) => t.file).filter((f) => f !== ""))];
  const initSources = catalog.sources.filter((s) => s.origin === "init");
  if (files.length === 0) {
    // npm DS는 토큰 파일이 없는 게 정상이다 — init을 권하지 않는다.
    if (catalog.sources.some((s) => s.origin === "ds-npm")) return null;
    return "- Token files: none. Run `dsmith init` to draft them";
  }
  const shown = files.slice(0, MAX_TOKEN_FILES).map(tick).join(", ");
  const more = files.length > MAX_TOKEN_FILES ? ` and ${files.length - MAX_TOKEN_FILES} more` : "";
  // init 산출은 같은 디렉터리에 CSS 변수 파일(tokens.css)도 있다 — 코드에서는 이쪽을 쓴다.
  // 이미 '토큰 파일'로 적힌 tokens.css(재 audit 뒤 감지된 경우)는 CSS 변수로 한 번 더 적지 않는다.
  const css = initSources
    .map((s) => {
      const dir = initDirOf(s);
      return dir === "components" || dir === "." ? "tokens.css" : `${dir}/tokens.css`;
    })
    .filter((f) => !files.slice(0, MAX_TOKEN_FILES).includes(f))
    .map(tick);
  const cssNote = css.length > 0 ? ` · CSS variables: ${[...new Set(css)].join(", ")}` : "";
  return `- Token files: ${shown}${more} (tokens: ${catalog.tokens.length})${cssNote}`;
}

function orderedNames(components: CatalogComponent[], usageOrder: string[]): string[] {
  const known = new Set(components.map((c) => c.name));
  const out: string[] = [];
  const seen = new Set<string>();
  for (const name of [...usageOrder, ...components.map((c) => c.name)]) {
    if (known.has(name) && !seen.has(name)) {
      seen.add(name);
      out.push(name);
    }
  }
  return out;
}

/** 이 레포에 설치된 표면. 규칙이 MCP 도구·슬래시 명령을 이름으로 가리킬지 정한다 */
export interface InstalledSurfaces {
  /** dsmith MCP 서버가 등록됨 */
  mcp: boolean;
  /** `/ds-*` 슬래시 명령·스킬이 설치됨 */
  skills: boolean;
}

/**
 * 마커 사이에 들어갈 본문(마커 제외, ≤80줄, 결정적: 타임스탬프·절대 경로 없음). usageOrder = 사용 수 순 컴포넌트 이름.
 * surfaces 기본값은 아무것도 설치하지 않은 레포(MCP·슬래시 명령 이름을 쓰지 않는다).
 */
export function renderAgentsDsSection(
  catalog: Catalog,
  usageOrder: string[],
  surfaces: InstalledSurfaces = { mcp: false, skills: false },
  /** 감지된 JS 테마(`detect.ds.jsThemes`) — 토큰 줄에 객체 이름을 소스 순서로 적는다 */
  jsThemes: readonly { file: string; exports: readonly string[] }[] = [],
): string {
  const lines: string[] = [];
  lines.push("## Design system in this repo (generated by dsmith ai; if you edit it, the next dsmith ai run leaves it alone)", "");

  lines.push(
    catalog.sources.length === 0
      ? "- DS location: not found"
      : `- DS location: ${catalog.sources.map(sourceLabel).join(" · ")}`,
  );
  const tokens = tokenLine(catalog, jsThemes);
  if (tokens !== null) lines.push(tokens);

  // 골격(init이 만들고 아직 손대지 않은 빈 컴포넌트)은 실제 컴포넌트 목록에 넣지 않는다.
  const real = catalog.components.filter((c) => c.status !== "scaffold");
  const names = orderedNames(real, usageOrder);
  const top = names.slice(0, TOP_COMPONENTS);
  const label = names.length > TOP_COMPONENTS ? `top ${TOP_COMPONENTS} by usage` : "by usage";
  lines.push(
    top.length === 0
      ? `- Components: 0`
      : `- Components: ${real.length} (props extracted: ${real.filter((c) => c.propsStatus === "ok").length}), ${label}: ${top.join(", ")}`,
  );
  const realNames = new Set(real.map((c) => c.name));
  const scaffolds = [...new Set(catalog.components.filter((c) => c.status === "scaffold" && !realNames.has(c.name)).map((c) => c.name))];
  if (scaffolds.length > 0) {
    const more = scaffolds.length > MAX_SCAFFOLDS ? ` and ${scaffolds.length - MAX_SCAFFOLDS} more` : "";
    lines.push(`- Scaffolds (not implemented yet), do not use in new UI: ${scaffolds.slice(0, MAX_SCAFFOLDS).join(", ")}${more}`);
  }

  const deprecated = catalog.components.filter((c) => c.deprecated !== undefined);
  if (deprecated.length > 0) {
    const shown = deprecated.slice(0, MAX_DEPRECATED).map((c) => {
      const note = oneLine(c.deprecated ?? "", DEPRECATED_NOTE_MAX);
      return note === "" ? c.name : `${c.name} — ${note}`;
    });
    const more = deprecated.length > MAX_DEPRECATED ? ` and ${deprecated.length - MAX_DEPRECATED} more` : "";
    lines.push(`- Do not use (deprecated): ${shown.join("; ")}${more}`);
  }

  // MCP 도구·슬래시 명령을 이름으로 가리키는 규칙은 그것이 설치된 레포에서만 쓴다 — 없는 도구를 부르게 하지 않는다.
  // 설치하지 않은 레포에는 설치 없이 되는 안내(토큰 파일·`.dsmith/catalog.json`)를 쓴다.
  const { mcp, skills } = surfaces;
  lines.push(
    "",
    "### Rules",
    catalog.tokens.length > 0
      ? isJsOnly(catalog)
        ? "1. Do not hardcode colors, spacing, radius or font sizes. Use the values in the theme objects."
        : "1. Do not hardcode colors, spacing, radius or font sizes. Use the variables in the token files."
      : "1. If token files exist, do not hardcode colors, spacing, radius or font sizes; use their variables.",
    mcp
      ? "2. When you need a value, find the closest token with MCP `resolve_token`."
      : "2. When you need a value, find the closest token in the token files. They are also listed under `tokens` in `.dsmith/catalog.json`.",
    mcp
      ? "3. Build new UI from the components above first. Check their props with `search_component` and `get_component` before you pick one."
      : "3. Build new UI from the components above first. Check their props under `components` in `.dsmith/catalog.json` or in their source files before you pick one.",
    "4. Do not use deprecated components or props.",
    mcp
      ? skills
        ? "5. When you are done, check your code with `/ds-check` (or MCP `lint_snippet`)."
        : "5. When you are done, check your code with MCP `lint_snippet`."
      : "5. When you are done, make sure no hardcoded values remain in the code you wrote.",
  );
  if (mcp) lines.push("", `Tools of the \`dsmith\` MCP server: ${MCP_TOOL_NAMES_IN_SECTION.join(", ")}`);

  if (lines.length > SECTION_MAX_LINES) throw new Error(`AGENTS.md DS section exceeds ${SECTION_MAX_LINES} lines`);
  return `${lines.join("\n")}\n`;
}
