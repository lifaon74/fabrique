import { join } from 'node:path';
import process from 'node:process';
import { execCommandInherit } from '../../cmd/exec-command.ts';
import { readPackageJsonFile } from '../../file/package-json/read-package-json-file.ts';
import { gitAddPaths } from '../../git/git-add-paths/git-add-paths.ts';
import { gitCommit } from '../../git/git-commit/git-commit.ts';
import type { GitIdentity } from '../../git/git-identity/git-identity.ts';
import { openVersionBumpPullRequest } from '../../git/open-version-bump-pull-request/open-version-bump-pull-request.ts';
import { setUpGitConfig } from '../../git/set-up-git-config.ts';
import type { Logger } from '../../log/logger.ts';

export interface CommitVersionBumpOptions {
  readonly cwd?: string;
  readonly identity?: GitIdentity;
  readonly dry?: boolean;
  readonly logger: Logger;
}

/**
 * Commits the version bump (package.json, CHANGELOG.md and the consumed changesets) and
 * pushes it to the release branch, with one retry when the branch moved in the meantime.
 *
 * When the release branch is protected by rulesets (only the release deploy key can push it), the
 * commit reaches the release branch through an auto-merge pull request instead.
 */
export async function commitVersionBump({
  cwd = process.cwd(),
  identity = 'local',
  dry = false,
  logger,
}: CommitVersionBumpOptions): Promise<void> {
  const version: string = (await readPackageJsonFile(join(cwd, 'package.json'))).version;
  // a deploy key push triggers workflows, unlike a GITHUB_TOKEN push: "[skip ci]" prevents
  // a green no-op release run on the version bump push
  const message: string = `chore: bump package version to ${version} [skip ci]`;

  if (dry) {
    logger.debug('(dry) git add package.json CHANGELOG.md .changeset');
    logger.debug(`(dry) git commit -m ${message}`);
    logger.debug('(dry) git pull --rebase');
    logger.debug('(dry) git push');
    return;
  }

  if (identity === 'bot') {
    await setUpGitConfig({ logger, cwd });
  }

  await gitAddPaths({ paths: ['package.json', 'CHANGELOG.md', '.changeset'], cwd, logger });

  const committed: boolean = await gitCommit({ message, cwd, logger });

  if (!committed) {
    logger.info('No version bump to commit.');
    return;
  }

  for (let attempt: number = 0; attempt < 2; attempt++) {
    try {
      await execCommandInherit(logger, 'git', ['pull', '--rebase'], { cwd });
      await execCommandInherit(logger, 'git', ['push'], { cwd });
      return;
    } catch {
      // retried below, then through a pull request
    }
  }

  // the release branch may be protected by rulesets: only the release deploy key can push it, and
  // a local release cannot (e.g. the very first release of a package, which npm requires to
  // publish manually before enabling its OIDC trusted publishing). The commit then reaches the
  // release branch through a pull request, merging automatically like any other pull request.
  logger.info('Unable to push the version bump commit directly: opening a pull request instead.');

  try {
    await openVersionBumpPullRequest({
      version,
      cwd,
      logger,
    });
  } catch (error: unknown) {
    throw new Error(
      'Unable to push the version bump commit, neither directly nor through a pull request. Rescue: push the current commit to a branch, then open a pull request against the release branch.',
      { cause: error },
    );
  }
}
