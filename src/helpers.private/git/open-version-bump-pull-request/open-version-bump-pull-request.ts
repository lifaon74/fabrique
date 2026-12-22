import process from 'node:process';
import { execCommand, execCommandInherit } from '../../cmd/exec-command.ts';
import type { Logger } from '../../log/logger.ts';

export interface OpenVersionBumpPullRequestOptions {
  readonly version: string;
  readonly cwd?: string;
  readonly logger: Logger;
}

/**
 * Pushes the version bump commit to a dedicated branch and opens a pull request against the
 * release branch, set to auto-merge.
 *
 * The release branches are protected by rulesets and only accept the version bump commit pushed
 * by the release workflow (through the release deploy key): a local release cannot push it
 * directly and falls back to this pull request.
 */
export async function openVersionBumpPullRequest({
  version,
  cwd = process.cwd(),
  logger,
}: OpenVersionBumpPullRequestOptions): Promise<void> {
  const baseBranch: string = await readBaseBranch({ cwd, logger });
  const branch: string = `chore/version-bump-v${version}`;
  const title: string = `chore: bump package version to ${version}`;
  const body: string = `Automated version bump produced by the release of \`v${version}\`.

The release branch only accepts the version bump commit pushed by the release workflow (through the release deploy key): this pull request replaces the direct push, and merges automatically once the required checks pass.`;

  await execCommandInherit(logger, 'git', ['push', 'origin', `HEAD:refs/heads/${branch}`], { cwd });

  try {
    await execCommandInherit(
      logger,
      'gh',
      ['pr', 'create', '--base', baseBranch, '--head', branch, '--title', title, '--body', body],
      { cwd },
    );
  } catch {
    // a pull request may already exist for this branch (e.g. a previous release attempt): report it instead
    const url: string = await execCommand(
      logger,
      'gh',
      ['pr', 'view', branch, '--json', 'url', '--jq', '.url'],
      { cwd },
    );
    logger.info(`Pull request already open: ${url.trim()}`);
  }

  try {
    await execCommandInherit(logger, 'gh', ['pr', 'merge', branch, '--auto', '--merge'], { cwd });
  } catch {
    logger.warn(
      'SKIP (non-blocking): unable to enable the pull request auto-merge (is auto-merge enabled on the repository?).',
    );
  }
}

/* INTERNAL */

interface ReadBaseBranchOptions {
  readonly cwd: string;
  readonly logger: Logger;
}

async function readBaseBranch({ cwd, logger }: ReadBaseBranchOptions): Promise<string> {
  const output: string = await execCommand(logger, 'git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
    cwd,
  });

  return output.trim();
}
