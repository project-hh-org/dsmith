import { TOKENS_NOT_LOADED_NOTE, type Token } from "@dsmith-dev/core";
import type { ApplyResult } from "./apply.js";
import type { ComponentPlanSummary, ComponentSkipReason } from "./components.js";
import type { MigratePlan, TokenSkipReason } from "./plan.js";
import { t } from "@dsmith-dev/core";

export interface AuditNumbers {
  score: number;
  hardcodedShare: number;
  residual: Record<Token["category"], number>;
}

const CATEGORY_LABEL: Record<Token["category"], string> = {
  color: t("color", "색"),
  spacing: t("spacing", "간격"),
  radius: t("radius", "모서리"),
  "font-size": t("font size", "글꼴 크기"),
};
const CATEGORIES: Token["category"][] = ["color", "spacing", "radius", "font-size"];

const SKIP_EXPLAIN: Record<TokenSkipReason, string> = {
  "no-token-ref": t("this styling approach has no way to reference the token (the token is not a CSS variable, or the approach does not support it)", "이 방식에는 토큰을 참조하는 문자열이 없음(토큰 이름이 CSS 변수가 아니거나 방식이 지원하지 않음)"),
  "no-patch": t("could not determine the source range to replace", "치환할 소스 구간을 정하지 못함"),
  overlap: t("held back: overlaps another replacement", "다른 치환과 소스 구간이 겹쳐 보류"),
  "translucent-color": t("skipped translucent color (alpha < 1): tokens are opaque, so replacing it would lose the transparency", "반투명 색(alpha < 1)은 토큰이 불투명이라 바꾸면 투명도가 사라져 건너뜀"),
  "binary-or-non-utf8": t("skipped non-UTF-8 file: re-encoding would change its bytes", "UTF-8이 아닌 파일은 다시 인코딩하면 바이트가 달라져 건너뜀"),
  "negative-value": t("skipped negative value: a token reference would drop the sign (except Tailwind)", "음수 값은 토큰 참조로 바꾸면 부호가 사라져 건너뜀(Tailwind 제외)"),
  "zero-value": t("zero values are not replaced with tokens", "0 값은 토큰으로 바꾸지 않음"),
  "scss-variable": t("skipped value mixed with SCSS or Less variables", "SCSS·Less 변수가 섞인 값은 건너뜀"),
  "multi-value": t("skipped multi-value shorthand (e.g. padding: 8px 12px): cannot replace only the first value", "다중 값 단축 속성(padding: 8px 12px 등)은 첫 값만 바꿀 수 없어 건너뜀"),
  "rolled-back": t("a check during apply (re-parse, re-extract, hash) failed, so the file was left unchanged", "적용 중 검증(재파싱·재추출·해시)에 실패해 그 파일은 무변경"),
  "js-ref-in-string": t("skipped part of a string value (e.g. border: \"1px solid #000\"): a JS theme expression cannot go inside it", "문자열 값의 일부(border: \"1px solid #000\" 등)에는 JS 테마 식을 넣을 수 없어 건너뜀"),
  "js-binding-conflict": t("skipped: another binding in this file has the same name as the theme export, so the import cannot be added", "테마 export와 같은 이름의 다른 바인딩이 이 파일에 있어 import를 더할 수 없어 건너뜀"),
};
const SKIP_ORDER: TokenSkipReason[] = [
  "no-token-ref",
  "no-patch",
  "overlap",
  "translucent-color",
  "binary-or-non-utf8",
  "negative-value",
  "zero-value",
  "scss-variable",
  "multi-value",
  "js-ref-in-string",
  "js-binding-conflict",
  "rolled-back",
];

export const pct = (share: number): string => `${(share * 100).toFixed(1)}%`;

const HELD_EXPLAIN: Record<ComponentSkipReason, string> = {
  "decision-pending": t("not decided yet; decide with `dsmith decide` to include it", "결정이 끝나지 않은 항목 — `dsmith decide`로 결정하면 대상이 됨"),
  "mapping-missing": t("a prop (or value) the target component does not accept; map it with `decide --map <from>:<to>` to include it", "대상 컴포넌트에 없는 prop(또는 허용하지 않는 값) — `decide --map <from>:<to>`로 대응을 주면 대상이 됨"),
  "target-props-unknown": t("the target component's props could not be read (npm package not installed, or no props in the catalog), so call-site props cannot be checked; map props you checked to the same name with `decide --map`, or install the package and run `ai` again", "대상 컴포넌트의 props를 읽지 못해(npm 패키지 미설치·카탈로그에 props 없음) 호출부 prop을 확인할 수 없음 — `decide --map`으로 직접 확인한 prop을 같은 이름으로 대응하거나 패키지를 설치하고 `ai`를 다시 실행하면 대상이 됨"),
  "mapping-conflict": t("renaming would put the same attribute twice on one element; fix `decide --map` to include it", "이름을 바꾸면 같은 요소에 같은 속성이 둘이 됨 — `decide --map`을 고쳐야 대상이 됨"),
  "non-jsx-use": t("used outside a JSX tag (<Name.Sub>, styled(Name), as={Name}, createElement, passed as a value), so the prop mapping cannot be checked", "JSX 태그가 아닌 곳(<Name.Sub>·styled(Name)·as={Name}·createElement·값 전달)에서 쓰여 prop 대응을 확인할 수 없음"),
  "spread-props": t("{...props} spread present, so the prop mapping cannot be checked", "{...props} 스프레드가 있어 prop 대응을 확인할 수 없음"),
  "export-unknown": t("unknown export style of the target (named or default)", "대상의 내보내기 방식(named·default)을 알 수 없음"),
  overlap: t("held back: overlaps a token replacement", "토큰 치환과 소스 구간이 겹쳐 보류"),
  "rolled-back": t("the check after replacing (re-parse, component re-extract) failed, so nothing changed", "치환 뒤 재검증(재파싱·컴포넌트 재추출)에 실패해 무변경"),
};
const HELD_ORDER: ComponentSkipReason[] = ["decision-pending", "mapping-missing", "target-props-unknown", "mapping-conflict", "non-jsx-use", "spread-props", "export-unknown", "overlap", "rolled-back"];

function heldSummary(held: ComponentPlanSummary["held"]): string {
  return HELD_ORDER.filter((r) => (held[r] ?? 0) > 0)
    .map((r) => `${r} ${held[r]}`)
    .join(" · ");
}

/** 컴포넌트 결정이 하나라도 있을 때만 나오는 줄들 */
function componentLines(plan: MigratePlan, limit: number): string[] {
  const c = plan.components;
  if (c.decided === 0 && c.pending === 0) return [];
  const lines: string[] = [];
  const done =
    c.imports + c.props + c.annotations === 0
      ? t("nothing to replace", "치환할 것이 없음")
      : t(`files ${c.files} · imports ${c.imports} · props ${c.props}${c.annotations > 0 ? ` · local-definition comments ${c.annotations}` : ""}`, `파일 ${c.files} · import ${c.imports} · prop ${c.props}${c.annotations > 0 ? ` · 지역 정의 주석 ${c.annotations}` : ""}`);
  const held = heldSummary(c.held);
  lines.push(t(`Components: ${c.decided} decided → ${done}${held === "" ? "" : `   |   held back ${held}`}`, `컴포넌트: 결정 ${c.decided}건 → ${done}${held === "" ? "" : `   |   보류 ${held}`}`));
  for (const h of plan.componentHeld.slice(0, limit)) lines.push(t(`  held back ${h.file}:${h.line} ${h.item} (${h.reason}): ${h.detail}`, `  보류 ${h.file}:${h.line} ${h.item} — ${h.reason}: ${h.detail}`));
  if (plan.componentHeld.length > limit) lines.push(t(`  … and ${plan.componentHeld.length - limit} more`, `  … 외 ${plan.componentHeld.length - limit}건`));
  for (const p of plan.componentPending) lines.push(t(`  awaiting decision: ${p.item} (${p.kind}, ${p.files} files)`, `  결정 대기 ${p.item} (${p.kind}, 파일 ${p.files})`));
  return lines;
}

function skipSummary(skipped: MigratePlan["skipped"]): string {
  return SKIP_ORDER.filter((r) => (skipped[r] ?? 0) > 0)
    .map((r) => `${r} ${skipped[r]}`)
    .join(" · ");
}

function skippedTotal(skipped: MigratePlan["skipped"]): number {
  return SKIP_ORDER.reduce((n, r) => n + (skipped[r] ?? 0), 0);
}

function categorySummary(by: Record<Token["category"], number>): string {
  return CATEGORIES.filter((c) => by[c] > 0)
    .map((c) => `${CATEGORY_LABEL[c]} ${by[c]}`)
    .join(" · ");
}

function tokenLine(plan: MigratePlan): string {
  const first = plan.tokens.files[0];
  const where = first === undefined ? plan.tokens.source : plan.tokens.files.length > 1 ? t(`${first} and ${plan.tokens.files.length - 1} more`, `${first} 외 ${plan.tokens.files.length - 1}`) : first;
  let line = t(`Tokens: ${where} (${plan.tokens.source}, ${plan.tokens.count})`, `토큰: ${where} (${plan.tokens.source}, ${plan.tokens.count}개)`);
  if (plan.preset !== null) line += plan.preset.linked ? t(" · Tailwind preset linked → replacing with class names", " · Tailwind 프리셋 연결됨 → 클래스명으로 치환") : t(" · Tailwind preset not linked → replacing with arbitrary values", " · Tailwind 프리셋 연결 안 됨 → 임의값으로 치환");
  return line;
}

/** `dsmith migrate`(계획)의 사람용 출력. 숫자는 모두 plan(과 CLI가 계산한 예상 점수)에서 온다 */
export function formatPlanSummary(
  plan: MigratePlan,
  projected: { before: AuditNumbers; after: AuditNumbers } | null,
  /** `scopeFlags`: 계획에 준 범위 플래그(`--close --files … --category … --only … --max-files …`)를 적용 안내에 그대로 되풀이한다 */
  opts: { hint?: boolean; scopeFlags?: string } = {},
): string {
  const lines: string[] = [];
  const staleCount = plan.stale.changed.length + plan.stale.added.length;
  if (staleCount > 0) {
    const added = plan.stale.added.length > 0 ? t(` (including ${plan.stale.added.length} new files not in the index)`, `(인덱스에 없던 새 파일 ${plan.stale.added.length}개 포함)`) : "";
    lines.push(t(`Index is stale: ${staleCount} files changed since the last audit${added}. Run dsmith audit again`, `인덱스가 오래됨: ${staleCount}개 파일이 audit 이후 바뀜${added} — dsmith audit을 다시 실행하세요`));
  }
  lines.push(tokenLine(plan));
  // 파일 수는 --json의 plan.files와 같게 센다: 토큰 치환 파일 + 컴포넌트 편집만 있는 파일
  const tokenFiles = plan.files.filter((f) => f.replacements.length > 0).length;
  const componentOnly = plan.files.filter((f) => f.replacements.length === 0 && f.components.length > 0).length;
  const fileCount = componentOnly === 0 ? `${tokenFiles}` : t(`${tokenFiles + componentOnly} (tokens ${tokenFiles} · components only ${componentOnly})`, `${tokenFiles + componentOnly} (토큰 ${tokenFiles} · 컴포넌트만 ${componentOnly})`);
  const planned =
    plan.planned === 0
      ? componentOnly > 0
        ? t(`files ${tokenFiles + componentOnly} (components only ${componentOnly}) · no token replacements`, `파일 ${tokenFiles + componentOnly} (컴포넌트만 ${componentOnly}) · 토큰 치환 없음`)
        : t("nothing to replace", "치환할 것이 없음")
      : t(`files ${fileCount} · replacements ${plan.planned} (${categorySummary(plan.byCategory)})`, `파일 ${fileCount} · 치환 ${plan.planned} (${categorySummary(plan.byCategory)})`);
  const importCount = plan.files.reduce((n, f) => n + (f.imports?.length ?? 0), 0);
  lines.push(t(`Plan: ${planned}${importCount > 0 ? ` · imports added ${importCount}` : ""}`, `계획: ${planned}${importCount > 0 ? ` · import 추가 ${importCount}개` : ""}`));
  if (plan.planned > 0) {
    const c = plan.confidence;
    lines.push(t(`Confidence: identical ${c.identical} · exact (nearly equal) ${c.exact} · close ${c.close}`, `신뢰도: 같은 값 ${c.identical} · exact(거의 같음) ${c.exact} · close ${c.close}`));
  }
  const skipTotal = skippedTotal(plan.skipped);
  const skipPart = skipTotal === 0 ? t("skipped 0", "건너뜀 0") : t(`skipped ${skipTotal} (${skipSummary(plan.skipped)})`, `건너뜀 ${skipTotal} (${skipSummary(plan.skipped)})`);
  const range = plan.scope.outOfRange > 0 ? t(` + file limit ${plan.scope.outOfRange}`, ` + 범위 제한 ${plan.scope.outOfRange}`) : "";
  const closePart = plan.close.length > 0 ? t(` + close excluded ${plan.close.length}`, ` + close 제외 ${plan.close.length}`) : "";
  lines.push(
    t(`Candidates ${plan.scope.candidates} = planned ${plan.planned} + ${skipPart}${range}${closePart}   |   out of scope: far ${plan.scope.far} · dynamic ${plan.scope.dynamic}`, `후보 ${plan.scope.candidates} = 계획 ${plan.planned} + ${skipPart}${range}${closePart}   |   범위 밖: 먼 값 ${plan.scope.far} · 동적 ${plan.scope.dynamic}`),
  );
  if (plan.close.length > 0) lines.push(t(`${plan.close.length} close candidates; include them with --close`, `close 후보 ${plan.close.length}건 — --close로 포함`));
  if (projected !== null && plan.planned > 0) {
    lines.push(t(`Projected: hardcoded share ${pct(projected.before.hardcodedShare)} → ${pct(projected.after.hardcodedShare)}, score ${projected.before.score} → ${projected.after.score}`, `예상: 하드코딩 비율 ${pct(projected.before.hardcodedShare)} → ${pct(projected.after.hardcodedShare)}, 점수 ${projected.before.score} → ${projected.after.score}`));
  }
  lines.push(...componentLines(plan, 8));
  for (const note of plan.notes) lines.push(t(`Note: ${note}`, `참고: ${note}`));
  const anything = plan.planned > 0 || plan.components.imports + plan.components.props + plan.components.annotations > 0;
  if (anything && opts.hint !== false) {
    const flags = opts.scopeFlags === undefined || opts.scopeFlags === "" ? "" : ` ${opts.scopeFlags}`;
    lines.push(t(`Apply: dsmith migrate --apply${flags}   (undo: dsmith migrate --revert <id>)`, `적용: dsmith migrate --apply${flags}   (되돌리기: dsmith migrate --revert <id>)`));
  }
  return lines.join("\n");
}

/** `.dsmith/reports/migrate-<date>.md` 본문. 타임스탬프·절대 경로 없음 */
export function renderMigrateReport(input: { plan: MigratePlan; applied: ApplyResult; before: AuditNumbers; after: AuditNumbers }): string {
  const { plan, applied, before, after } = input;
  const lines: string[] = ["# DS Migrate", ""];
  lines.push(t(`- Record: \`${applied.id}\` (\`${applied.record}\`)`, `- 기록: \`${applied.id}\` (\`${applied.record}\`)`));
  lines.push(t(`- Token source: ${tokenLine(plan).replace(/^[^:]+: /, "")}`, `- 토큰 출처: ${tokenLine(plan).replace(/^[^:]+: /, "")}`));
  const initDir = plan.tokens.excludeDirs[0];
  if (!plan.tokens.loaded.css && initDir !== undefined) lines.push(`- ${TOKENS_NOT_LOADED_NOTE(initDir)}`);
  lines.push("");

  lines.push(t("## Before / after", "## 전/후"), "");
  lines.push(t("| Metric | Before | After |", "| 항목 | 전 | 후 |"), "| --- | --- | --- |");
  lines.push(t(`| Score | ${before.score} | ${after.score} |`, `| 점수 | ${before.score} | ${after.score} |`));
  lines.push(t(`| Hardcoded share | ${pct(before.hardcodedShare)} | ${pct(after.hardcodedShare)} |`, `| 하드코딩 비율 | ${pct(before.hardcodedShare)} | ${pct(after.hardcodedShare)} |`));
  for (const c of CATEGORIES) lines.push(t(`| Remaining hardcoded: ${CATEGORY_LABEL[c]} | ${before.residual[c]} | ${after.residual[c]} |`, `| 남은 하드코딩: ${CATEGORY_LABEL[c]} | ${before.residual[c]} | ${after.residual[c]} |`));
  lines.push("");

  const appliedFiles = applied.files.filter((f) => f.status === "applied");
  lines.push(t("## Replacements", "## 치환"), "");
  const importsAdded = plan.files
    .filter((f) => appliedFiles.some((a) => a.file === f.file))
    .reduce((n, f) => n + (f.imports?.length ?? 0), 0);
  lines.push(t(`Applied: ${appliedFiles.length} files · ${applied.replaced} replacements${importsAdded > 0 ? ` · ${importsAdded} imports added` : ""}`, `적용: ${appliedFiles.length}개 파일 · 치환 ${applied.replaced}${importsAdded > 0 ? ` · import 추가 ${importsAdded}개` : ""}`), "");
  lines.push(t("| Category | Planned |", "| 카테고리 | 계획 |"), "| --- | --- |");
  for (const c of CATEGORIES) lines.push(`| ${CATEGORY_LABEL[c]} | ${plan.byCategory[c]} |`);
  lines.push("");
  const conf = plan.confidence;
  lines.push(t(`Confidence: identical value ${conf.identical} · exact (distance > 0) ${conf.exact} · close ${conf.close}`, `신뢰도: 값이 정확히 같음 ${conf.identical} · exact(거리 > 0) ${conf.exact} · close ${conf.close}`));
  lines.push(
    plan.includeClose
      ? t("Close matches were included with `--close`; rendered values may change", "`--close`로 근사(close) 매칭을 포함함 — 렌더링되는 값이 바뀔 수 있음")
      : t(`${plan.close.length} close candidates were left out of the plan (include them with \`--close\`)`, `close 후보 ${plan.close.length}건은 계획에서 제외(\`--close\`로 포함)`),
    "",
  );
  const top = [...appliedFiles].sort((a, b) => b.replacements - a.replacements || (a.file < b.file ? -1 : 1)).slice(0, 20);
  if (top.length > 0) {
    lines.push(t("| File | Replacements |", "| 파일 | 치환 |"), "| --- | --- |");
    for (const f of top) lines.push(`| ${f.file} | ${f.replacements} |`);
    if (appliedFiles.length > top.length) lines.push("", t(`Showing the top ${top.length} of ${appliedFiles.length} files.`, `상위 ${top.length}개 파일만 표시(전체 ${appliedFiles.length}개).`));
    lines.push("");
  }

  if (plan.components.decided > 0 || plan.components.pending > 0) {
    lines.push(t("## Components", "## 컴포넌트"), "");
    lines.push(t(`Applied: imports ${applied.components} · props ${applied.props} · local-definition comments ${applied.annotations}${applied.componentsRolledBack > 0 ? ` (imports in rolled-back files: ${applied.componentsRolledBack})` : ""}`, `적용: import ${applied.components} · prop ${applied.props} · 지역 정의 주석 ${applied.annotations}${applied.componentsRolledBack > 0 ? ` (되돌린 파일의 import ${applied.componentsRolledBack})` : ""}`), "");
    const edited = appliedFiles.filter((f) => f.components + f.props + f.annotations > 0);
    if (edited.length > 0) {
      lines.push(t("| File | Imports | Props | Comments |", "| 파일 | import | prop | 주석 |"), "| --- | --- | --- | --- |");
      for (const f of edited.slice(0, 20)) lines.push(`| ${f.file} | ${f.components} | ${f.props} | ${f.annotations} |`);
      if (edited.length > 20) lines.push("", t(`Showing the top 20 of ${edited.length} files.`, `상위 20개 파일만 표시(전체 ${edited.length}개).`));
      lines.push("");
    }
    const held = heldSummary(plan.components.held);
    lines.push(held === "" ? t("Held back: none", "보류: 없음") : t(`Held back: ${held}`, `보류: ${held}`), "");
    for (const r of HELD_ORDER) {
      if ((plan.components.held[r] ?? 0) > 0) lines.push(`- ${r}: ${HELD_EXPLAIN[r]}`);
    }
    for (const h of plan.componentHeld) lines.push(`  - ${h.file}:${h.line} ${h.item} (${h.reason}) ${h.detail}`);
    for (const p of plan.componentPending) lines.push(t(`  - awaiting decision: ${p.item} (${p.kind}, ${p.files} files)`, `  - 결정 대기 ${p.item} (${p.kind}, 파일 ${p.files})`));
    lines.push("");
  }

  lines.push(t("## Skipped", "## 건너뜀"), "");
  const reasons = SKIP_ORDER.filter((r) => (plan.skipped[r] ?? 0) > 0 || (applied.skipped[r] ?? 0) > 0);
  if (reasons.length === 0) {
    lines.push(t("None", "없음"), "");
  } else {
    for (const r of reasons) lines.push(`- ${r} ${(plan.skipped[r] ?? 0) + (applied.skipped[r] ?? 0)}: ${SKIP_EXPLAIN[r]}`);
    lines.push("");
  }
  const failed = applied.files.filter((f) => f.status !== "applied");
  if (failed.length > 0) {
    lines.push(t("Rolled-back (not applied) files:", "되돌린(적용하지 못한) 파일:"), "");
    for (const f of failed) lines.push(`- ${f.file} — ${f.status}${f.reason === undefined ? "" : `: ${f.reason}`}`);
    lines.push("");
  }
  lines.push(t(`Out of scope: values with no close token ${plan.scope.far} · dynamic values ${plan.scope.dynamic}`, `범위 밖: 가까운 토큰이 없는 값 ${plan.scope.far} · 동적 값 ${plan.scope.dynamic}`), "");

  lines.push(t("## Undo", "## 되돌리기"), "");
  lines.push("```", `dsmith migrate --revert ${applied.id}`, "```");
  return `${lines.join("\n")}\n`;
}
