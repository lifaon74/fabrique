const FRONTMATTER_DELIMITER: string = '---';

function isMetadataChild(line: string): boolean {
  return line === '' || /^[ \t]/.test(line);
}

/**
 * Strips the changeset frontmatter metadata overrides (the `_` entry holding `pr`, `commit` and
 * `author`) from a changeset content: without a `GITHUB_TOKEN`, the changelog generator would try
 * to resolve them through the GitHub API and fail the whole changeset consumption. The stripped
 * copies produce a link-less changelog instead.
 */
export function stripChangelogRefs(content: string): string {
  const lines: readonly string[] = content.split('\n');

  if (lines[0] !== FRONTMATTER_DELIMITER) {
    return content;
  }

  const closingIndex: number = lines.indexOf(FRONTMATTER_DELIMITER, 1);

  if (closingIndex === -1) {
    return content; // malformed frontmatter: leave the content untouched
  }

  const keptLines: string[] = [];
  let index: number = 0;

  while (index < lines.length) {
    const line: string = lines[index];

    if (index > 0 && index < closingIndex && line.startsWith('_:')) {
      index += 1;

      while (index < closingIndex && isMetadataChild(lines[index])) {
        index += 1;
      }

      continue;
    }

    keptLines.push(line);
    index += 1;
  }

  return keptLines.join('\n');
}
