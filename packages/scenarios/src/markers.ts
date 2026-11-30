export interface Finding {
  file: string;
  line: number;
  severity: 'error' | 'warning';
  code: string;
}

/** True when a comment line opens a block it does not close, ignoring line comments. */
function opensBlockComment(trimmed: string): boolean {
  let inBlock = false;
  for (let index = 0; index < trimmed.length; index++) {
    if (inBlock) {
      if (trimmed.startsWith('*/', index)) {
        inBlock = false;
        index++;
      }
      continue;
    }
    if (trimmed.startsWith('//', index)) return false;
    if (trimmed.startsWith('/*', index)) {
      inBlock = true;
      index++;
    }
  }
  return inBlock;
}

/** Returns the index of the first code line at or after `start`, skipping comments. */
function nextCodeLine(lines: string[], start: number, inBlockComment = false): number {
  let index = start;
  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();
    if (inBlockComment) {
      const close = line.indexOf('*/');
      if (close === -1) {
        index++;
        continue;
      }
      inBlockComment = false;
      const rest = line
        .slice(close + 2)
        .trim()
        .replace(/^\}\s*/u, '');
      if (rest === '' || rest.startsWith('//') || rest.startsWith('*')) {
        // A trailing comment or the JSX `}` keeps the closing line out of the code.
        index++;
        continue;
      }
      if (rest.startsWith('/*') || rest.startsWith('{/*')) {
        inBlockComment = opensBlockComment(rest);
        index++;
        continue;
      }
      break;
    }
    if (trimmed === '' || trimmed.startsWith('//') || trimmed.startsWith('*')) {
      index++;
      continue;
    }
    if (trimmed.startsWith('/*') || trimmed.startsWith('{/*')) {
      inBlockComment = opensBlockComment(trimmed);
      index++;
      continue;
    }
    break;
  }
  return index;
}

export function parseMarkers(file: string, source: string): Finding[] {
  const findings: Finding[] = [];
  const lines = source.split('\n');
  let nextCode = 0;
  for (const [index, line] of lines.entries()) {
    const match = /^\s*(?:\/\/|\{\/\*)\s*expect:\s+(error|warning)\s+(\S+)/u.exec(line);
    if (!match) {
      if (/(?:\/\/|\/\*|^\s*\*)\s*expect(?:\s*:|\s+(?:error|warning|warn)\b)/u.test(line)) {
        throw new Error(
          `malformed expect marker at ${file}:${index + 1}; expected // expect: <error|warning> <code> or {/* expect: <error|warning> <code> */}`,
        );
      }
      continue;
    }
    // 1. Stacked markers and intervening comments refer to the same code line.
    const start = index + 1;
    if (start > nextCode) {
      const trimmed = line.trim();
      const opens =
        (trimmed.startsWith('/*') || trimmed.startsWith('{/*')) && opensBlockComment(trimmed);
      nextCode = nextCodeLine(lines, start, opens);
    }
    if (nextCode === lines.length)
      throw new Error(`expect marker without a following code line: ${file}:${index + 1}`);
    let severity: Finding['severity'] = 'warning';
    if (match[1] === 'error') severity = 'error';
    // 2. Report one-based line numbers, like the linters.
    findings.push({
      file,
      line: nextCode + 1,
      severity,
      code: match[2],
    });
  }
  return findings;
}

export function formatFinding({ file, line, severity, code }: Finding): string {
  return `${file}:${line} ${severity} ${code}`;
}
