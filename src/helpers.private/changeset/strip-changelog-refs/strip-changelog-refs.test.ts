import { describe, expect, it } from 'vitest';
import { stripChangelogRefs } from './strip-changelog-refs.ts';

describe('stripChangelogRefs', () => {
  it('should strip the _ metadata block from the frontmatter while keeping the releases and the summary', () => {
    const content: string = [
      '---',
      "'fabrique': minor",
      '_:',
      '  pr: 42',
      '  commit: c9bf0a2',
      '  author:',
      '    - lifaon74',
      '---',
      '',
      'Automated the release flow with Changesets.',
    ].join('\n');

    expect(stripChangelogRefs(content)).toBe(
      ['---', "'fabrique': minor", '---', '', 'Automated the release flow with Changesets.'].join(
        '\n',
      ),
    );
  });

  it('should strip flow-mapping and childless metadata entries wherever they sit in the frontmatter', () => {
    const content: string = [
      '---',
      "'fabrique': patch",
      '_: {pr: 42}',
      "'other-package': patch",
      '_:',
      '---',
      '',
      'Summary.',
    ].join('\n');

    expect(stripChangelogRefs(content)).toBe(
      ['---', "'fabrique': patch", "'other-package': patch", '---', '', 'Summary.'].join('\n'),
    );
  });

  it('should leave changesets without a _ metadata entry untouched', () => {
    const content: string = ['---', "'fabrique': patch", '---', '', 'pr: #42', '', 'Summary.'].join(
      '\n',
    );

    expect(stripChangelogRefs(content)).toBe(content);
  });

  it('should keep metadata-looking lines from the summary body', () => {
    const content: string = [
      '---',
      "'fabrique': minor",
      '_:',
      '  pr: 42',
      '---',
      '',
      'Details mentioning _: and pr: 1 in prose should stay.',
      '  _: indented body lines should stay too',
    ].join('\n');

    expect(stripChangelogRefs(content)).toBe(
      [
        '---',
        "'fabrique': minor",
        '---',
        '',
        'Details mentioning _: and pr: 1 in prose should stay.',
        '  _: indented body lines should stay too',
      ].join('\n'),
    );
  });
});
