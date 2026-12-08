import path from "node:path";
import { t } from "@dsmith-dev/core";

const DEFAULT_OUT_DIR = "design-system";
const FORBIDDEN_SEGMENTS = new Set([".dsmith", "node_modules", ".git"]);

/**
 * `--out` 검증: 상대 경로, root 안, `.dsmith`·`node_modules` 아님, `..` 없음 → POSIX 정규화.
 * 기본 "design-system". 위반하면 Error.
 */
export function normalizeOutDir(root: string, out: string | undefined): string {
  const raw = out ?? DEFAULT_OUT_DIR;
  const fail = (why: string): never => {
    throw new Error(t(`--out must be a relative path inside the repo (${why}): ${raw}`, `--out은 레포 안의 상대 경로여야 합니다 (${why}): ${raw}`));
  };
  if (raw.trim() === "") return fail(t("empty", "비어 있음"));
  if (path.isAbsolute(raw) || path.win32.isAbsolute(raw)) return fail(t("absolute path", "절대 경로"));
  const posix = raw.replace(/\\/g, "/");
  if (posix.split("/").includes("..")) return fail(t("contains `..`", "`..` 포함"));
  const normalized = path.posix.normalize(posix).replace(/\/+$/, "");
  if (normalized === "" || normalized === ".") return fail(t("repo root", "레포 루트"));
  const segment = normalized.split("/").find((s) => FORBIDDEN_SEGMENTS.has(s));
  if (segment !== undefined) return fail(t(`${segment} is not allowed`, `${segment}는 쓸 수 없음`));
  const rel = path.relative(path.resolve(root), path.resolve(root, normalized));
  if (rel === "" || rel.startsWith("..") || path.isAbsolute(rel)) return fail(t("outside root", "root 밖"));
  return normalized;
}
