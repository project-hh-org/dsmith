/**
 * AGENTS.md 렌더러(슬래시 명령이 없는 도구용 폴백). 규약 확인: 2026-11-01 (부록 A.3)
 * - AGENTS.md는 Codex가 읽는 지침 파일이다. 별도 규약이 없어 `<!-- dsmith:start -->…<!-- dsmith:end -->`
 *   마커 블록 하나만 쓰고 나머지 내용은 건드리지 않는다. 출처는 Codex 스킬 문서와 같다:
 *   https://learn.chatgpt.com/docs/build-skills
 * - 블록 ≤40줄. MCP 등록은 쓰지 않고(도구마다 다름) 블록 안에 서버 실행 명령 문장만 둔다.
 * 규약이 바뀌면 이 파일만 고친다.
 */
import path from "node:path";
import type { CommandSource } from "../commands.js";
import { DEFAULT_CLI, MD_MARKERS, launchLine, surfaces, unsupportedGlobal, type RenderContext, type Renderer, type RenderOutput } from "./shared.js";
import { t } from "@dsmith-dev/core";

export const MCP_TOOL_NAMES = [
  "resolve_token",
  "lint_snippet",
  "search_component",
  "get_component",
  "explain_decision",
  "list_decisions",
] as const;

/** description의 첫 문장(표 셀용). */
function firstSentence(description: string): string {
  const m = /^(.+?[.!?])(\s|$)/s.exec(description.trim());
  return (m?.[1] ?? description.trim()).replace(/\.$/, "").replaceAll("|", "\\|").replace(/\s*\n\s*/g, " ");
}

/** "슬래시 없을 때" 칸: uses의 첫 `cli:` 항목 → npx 명령, 없으면 MCP 필요 또는 아직 없음. */
function fallbackCell(c: CommandSource, cliCmd: string): string {
  const use = c.uses.find((u) => u.startsWith("cli:"));
  if (use !== undefined) {
    const [cmd, ...flags] = use.slice("cli:".length).split(" ");
    const all = flags.includes("--json") ? flags : [...flags, "--json"];
    return `\`${cliCmd} ${[cmd, ...all].join(" ")}\``;
  }
  return c.uses.some((u) => u.startsWith("mcp:")) ? "needs the MCP server" : "not available yet";
}

function block(commands: CommandSource[], ctx: RenderContext): string {
  const cliCmd = ctx.cli ?? DEFAULT_CLI;
  const rows = commands.map((c) => `| \`/${c.name}\` | ${firstSentence(c.description)} | ${fallbackCell(c, cliCmd)} |`);
  const { mcp, skills } = surfaces(ctx);
  return [
    "## dsmith (design system tool)",
    "",
    // 명령 표는 슬래시 명령을 설치했을 때만 — MCP만 설치했는데 표 머리가 없는 `/ds-*` 명령이 있는 것처럼 보이면 안 된다.
    ...(skills
      ? [
          "This repo audits, decides and checks its design system with `dsmith`. Without slash commands, run the command in the right column and explain its JSON output.",
          "",
          "| Command | What it does | Without slash commands |",
          "| --- | --- | --- |",
          ...rows,
          "",
        ]
      : ["This repo audits, decides and checks its design system with `dsmith`.", ""]),
    ...(mcp ? [`Tools of the dsmith MCP server (\`${launchLine(ctx.mcp)}\`): ${MCP_TOOL_NAMES.join(", ")}`, ""] : []),
    "Rules:",
    "- Do not state numbers that are not in the command's JSON output.",
    `- Record a decision with \`${cliCmd} decide --item "<name>" --choose "<id>"\` only after a person picks it.`,
    ...(mcp ? ["- Before hardcoding a style value, look for a token with `resolve_token`."] : []),
  ].join("\n");
}

export const agentsMdRenderer: Renderer = {
  tool: "agents-md",
  verified: { date: "2026-11-01", urls: ["https://learn.chatgpt.com/docs/build-skills"] },
  supportsGlobal: false,
  render(commands: CommandSource[], ctx: RenderContext): RenderOutput {
    if (ctx.scope === "global") {
      return unsupportedGlobal("agents-md", ctx);
    }
    // 명령 표·MCP 안내는 그 표면을 설치할 때만 쓴다 — DS 섹션(`dsmith ai`)만 두는 기본 설치에서는 AGENTS.md를 늘리지 않는다.
    const on = surfaces(ctx);
    if (!on.mcp && !on.skills) return { writes: [], notes: [] };
    return {
      writes: [
        {
          file: path.join(ctx.root, "AGENTS.md"),
          region: { kind: "block", start: MD_MARKERS.start, end: MD_MARKERS.end },
          content: block(commands, ctx),
        },
      ],
      notes: [],
    };
  },
};
