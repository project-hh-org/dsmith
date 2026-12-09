import path from "node:path";
import {
  chooseDecision,
  explainDecision,
  listDecisions,
  loadTokens,
  readCatalog,
  readDecisions,
  readIndex,
  readableJsThemeFiles,
  tokensFromCatalog,
  type DecisionKind,
  type DecisionListItem,
  type DecisionRecord,
  type ExplainResult,
  type Index,
} from "@dsmith-dev/core";
import { isDsSpecifier, readDetect } from "@dsmith-dev/detect";
import { t } from "@dsmith-dev/core";

const NEED_AUDIT = t("Run `dsmith audit` first (the MCP server creates it on the first call)", "먼저 `dsmith audit`을 실행하세요 (MCP 서버는 첫 호출 때 자동 생성)");

interface Audited {
  root: string;
  index: Index;
  isDsModule: (module: string) => boolean;
  tokenFiles: string[];
  jsThemeFiles: string[];
}

/** audit이 남긴 .dsmith/index.json·detect.json을 읽는다. 없으면 안내 에러. */
async function loadAudited(rootArg: string): Promise<Audited> {
  const root = path.resolve(rootArg);
  const [index, detected] = await Promise.all([readIndex(root), readDetect(root)]);
  if (index === null || detected === null) throw new Error(NEED_AUDIT);
  return {
    root,
    index,
    isDsModule: (m) => isDsSpecifier(m, detected.ds),
    tokenFiles: detected.ds.tokenFiles,
    jsThemeFiles: await readableJsThemeFiles(root, detected.ds),
  };
}

export async function runDecideList(rootArg: string, status?: "pending" | "decided"): Promise<DecisionListItem[]> {
  const { root, index } = await loadAudited(rootArg);
  return listDecisions(index, await readDecisions(root), status);
}

export async function runDecideExplain(
  rootArg: string,
  item: string,
  opts: { git?: boolean; kind?: DecisionKind } = {},
): Promise<ExplainResult> {
  const { root, index, isDsModule, tokenFiles, jsThemeFiles } = await loadAudited(rootArg);
  const decisions = await readDecisions(root);
  // 토큰 파일·카탈로그의 토큰만 매처에 쓴다(proposal 없음). MCP 서버와 같은 우선순위: 카탈로그에 토큰이 있으면 카탈로그. 못 읽으면 일치율 없이 진행한다.
  const catalog = await readCatalog(root).catch(() => null);
  const tokens =
    catalog !== null && Array.isArray(catalog.tokens) && catalog.tokens.length > 0
      ? tokensFromCatalog(catalog.tokens, []).tokens
      : await loadTokens(root, tokenFiles, [], { jsFiles: jsThemeFiles }).then(
          (loaded) => loaded.tokens,
          () => [],
        );
  return explainDecision(root, index, item, {
    isDsModule,
    decisions,
    ...(tokens.length > 0 ? { tokens } : {}),
    ...(opts.git === undefined ? {} : { git: opts.git }),
    ...(opts.kind === undefined ? {} : { kind: opts.kind }),
  });
}

export async function runDecideChoose(
  rootArg: string,
  item: string,
  optionId: string,
  note?: string,
  opts: { kind?: DecisionKind; mapping?: Record<string, string> } = {},
): Promise<DecisionRecord> {
  const { root, index } = await loadAudited(rootArg);
  const record = await chooseDecision(root, index, item, optionId, {
    ...(note === undefined ? {} : { note }),
    ...(opts.kind === undefined ? {} : { kind: opts.kind }),
    ...(opts.mapping === undefined ? {} : { mapping: opts.mapping }),
  });
  // --map 없이 다시 고르면 기존 대응을 유지한다: 조용히 남기지 않고 알린다(stdout은 --json 출력용이라 stderr)
  if (opts.mapping === undefined && record.mapping !== undefined) process.stderr.write(t("Kept the existing mapping (change it with --map)\n", "기존 mapping 유지 (--map으로 바꿀 수 있음)\n"));
  return record;
}

/**
 * `--map <from>:<to>` 반복 값을 mapping 객체로. 첫 `:`가 구분자(prop 이름에는 `:`를 쓰지 않는다 — 값 쪽 `=`는 그대로 둔다).
 * 같은 from이 두 번이면 에러. 형식(`prop` / `prop=value`) 검사는 chooseDecision이 한다.
 */
export function parseMapFlags(flags: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  for (const flag of flags) {
    const at = flag.indexOf(":");
    if (at === -1) throw new Error(t(`--map must be <from>:<to>: ${flag}`, `--map은 <from>:<to> 형식이어야 합니다: ${flag}`));
    const from = flag.slice(0, at);
    const to = flag.slice(at + 1);
    if (from === "" || to === "") throw new Error(t(`--map from and to cannot be empty: ${flag}`, `--map의 from·to는 비어 있을 수 없습니다: ${flag}`));
    if (Object.hasOwn(mapping, from)) throw new Error(t(`--map has the same from twice: ${from}`, `--map에 같은 from이 두 번 있습니다: ${from}`));
    mapping[from] = to;
  }
  return mapping;
}

/** `pending N건 / decided M건`(전체 기준) + 항목 한 줄씩. `limit`이 있으면 앞의 limit개만 보이고 나머지는 건수로 알린다. */
export function formatDecideList(items: DecisionListItem[], limit?: number): string {
  const pending = items.filter((i) => i.status === "pending").length;
  const lines = [t(`pending ${pending} / decided ${items.length - pending}`, `pending ${pending}건 / decided ${items.length - pending}건`)];
  const shown = limit === undefined ? items : items.slice(0, limit);
  for (const i of shown) {
    const tail = i.status === "decided" ? t(`decided: ${i.chosen ?? ""}`, `결정: ${i.chosen ?? ""}`) : t(`${i.options.length} options`, `선택지 ${i.options.length}개`);
    const stale = i.stale ? t(" (stale: options changed, decide again)", " (stale — 선택지가 바뀜, 다시 결정)") : "";
    lines.push(`- [${i.status}] ${i.item} (${i.kind}) — ${tail}${stale}`);
  }
  if (shown.length < items.length) lines.push(t(`… and ${items.length - shown.length} more (adjust --limit)`, `… 외 ${items.length - shown.length}건 (--limit 조정)`));
  return lines.join("\n");
}

/** `--explain --json`이 stdout에 쓰는 값: 카드 자체, 또는 에러 객체(MCP 응답과 같은 모양). */
export function explainJson(result: ExplainResult): unknown {
  return "card" in result ? result.card : result;
}

/** 옵션·추천을 한 줄씩 */
export function formatDecideExplain(result: ExplainResult): string {
  if ("error" in result) {
    if (result.error === "ambiguous-kind") return t(`More than one kind: ${result.kinds.join(", ")}. Pick one with --kind`, `종류가 둘 이상입니다: ${result.kinds.join(", ")}. --kind로 지정하세요`);
    return result.candidates.length > 0 ? t(`${result.message}\nSimilar items: ${result.candidates.join(", ")}`, `${result.message}\n비슷한 항목: ${result.candidates.join(", ")}`) : result.message;
  }
  const { card } = result;
  const lines = [`${card.item} (${card.kind})`];
  for (const o of card.options) {
    lines.push(t(`- ${o.id}${o.isDs ? " [DS]" : ""}: ${o.usageCount} uses, ${o.files.length} files`, `- ${o.id}${o.isDs ? " [DS]" : ""} — 사용 ${o.usageCount}회, 파일 ${o.files.length}개`));
  }
  if (card.omittedOptions) {
    const o = card.omittedOptions;
    lines.push(t(`… and ${o.count} more options (${o.callSites} uses, ${o.files} files)`, `… 외 ${o.count}개 옵션 (사용 ${o.callSites}회, 파일 ${o.files}개)`));
  }
  const { recommendation: r } = card;
  lines.push(t(`Recommended: ${r.optionId} (${r.rule}, ${r.confidence}): ${r.reason}`, `추천: ${r.optionId} (${r.rule}, ${r.confidence}) — ${r.reason}`));
  if (r.note !== undefined) lines.push(t(`Note: ${r.note}`, `주의: ${r.note}`));
  if (card.decided) lines.push(t(`Decided: ${card.decided.chosen} (${card.decided.decidedAt})`, `결정됨: ${card.decided.chosen} (${card.decided.decidedAt})`));
  return lines.join("\n");
}
