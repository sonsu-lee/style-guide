export interface Finding {
  file: string;
  line: number;
  severity: 'error' | 'warning';
  code: string;
}

/** Removes the braces that wrap a `{/* ... *\/}` JSX comment. */
function commentLine(text: string): string {
  let opened = text;
  if (opened.startsWith('{/*')) opened = opened.slice(1);
  if (opened.endsWith('}')) return opened.slice(0, -1);
  return opened;
}

/** Classifies a comment line: it opens a block, holds only comments, or holds code. */
function scanComment(text: string): 'open' | 'closed' | 'code' {
  let inBlock = false;
  for (let index = 0; index < text.length; index++) {
    if (inBlock) {
      if (text.startsWith('*/', index)) {
        inBlock = false;
        index++;
      }
      continue;
    }
    if (text.startsWith('//', index)) return 'closed';
    if (text.startsWith('/*', index)) {
      inBlock = true;
      index++;
      continue;
    }
    if (!/\s/u.test(text[index])) return 'code';
  }
  if (inBlock) return 'open';
  return 'closed';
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
      const rest = line
        .slice(close + 2)
        .trim()
        .replace(/^\}\s*/u, '');
      const scan = scanComment(commentLine(rest));
      if (scan === 'code') break;
      inBlockComment = scan === 'open';
      index++;
      continue;
    }
    if (trimmed === '' || trimmed.startsWith('//') || trimmed.startsWith('*')) {
      index++;
      continue;
    }
    if (trimmed.startsWith('/*') || trimmed.startsWith('{/*')) {
      const scan = scanComment(commentLine(trimmed));
      if (scan === 'code') break;
      inBlockComment = scan === 'open';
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
      const opens = scanComment(commentLine(trimmed)) === 'open';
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
