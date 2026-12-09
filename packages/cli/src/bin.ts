#!/usr/bin/env node
import { resolveLang, setLang, t } from "@dsmith-dev/core";

/**
 * `--lang <en|ko>` / `--lang=<en|ko>` is handled here, before commander parses anything, so that every
 * message (including --help and module-level text) is already in the right language. It may appear anywhere.
 */
function takeLangFlag(argv: string[]): { argv: string[]; lang: string | undefined; root: string | undefined } {
  const rest: string[] = [];
  let lang: string | undefined;
  let root: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] as string;
    if (arg === "--") {
      rest.push(...argv.slice(i));
      break;
    }
    if (arg === "--lang") {
      lang = argv[i + 1] ?? "";
      i++;
      continue;
    }
    if (arg.startsWith("--lang=")) {
      lang = arg.slice("--lang=".length);
      continue;
    }
    if (arg === "--root") root = argv[i + 1];
    else if (arg.startsWith("--root=")) root = arg.slice("--root=".length);
    rest.push(arg);
  }
  return { argv: rest, lang, root };
}

const { argv, lang, root } = takeLangFlag(process.argv);
try {
  setLang(resolveLang({ flag: lang, root: root ?? process.cwd() }));
  const { buildProgram } = await import("./program.js");
  await buildProgram().parseAsync(argv);
} catch (err) {
  // commander의 --help/--version 종료는 exitOverride로 CommanderError(exitCode 0)가 된다.
  const exitCode = (err as { exitCode?: number }).exitCode;
  if (typeof exitCode === "number") process.exitCode = exitCode;
  else {
    process.stderr.write(t(`Error: ${err instanceof Error ? err.message : String(err)}\n`, `오류: ${err instanceof Error ? err.message : String(err)}\n`));
    process.exitCode = 1;
  }
}
