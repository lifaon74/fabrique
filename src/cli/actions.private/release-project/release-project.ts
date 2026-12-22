import { join } from 'node:path';
import process from 'node:process';
import { consumeChangesets } from '../../../helpers.private/changeset/consume-changesets.ts';
import { execCommandInherit } from '../../../helpers.private/cmd/exec-command.ts';
import { loadOptionallyEnvFile } from '../../../helpers.private/env/env-file/load-optionally-env-file.ts';
import type { PackageJson } from '../../../helpers.private/file/package-json/package-json.ts';
import { readPackageJsonFile } from '../../../helpers.private/file/package-json/read-package-json-file.ts';
import type { GitIdentity } from '../../../helpers.private/git/git-identity/git-identity.ts';
import type { Logger } from '../../../helpers.private/log/logger.ts';
import { parseSemverStrict, type Semver } from '../../../helpers.private/misc/semver/semver.ts';
import { isNpmPackagePublished } from '../../../helpers.private/npm/is-npm-version-published/is-npm-package-published.ts';
import { toAbsolutePath } from '../../../helpers.private/path/to-absolute-path.ts';
import { commitVersionBump } from '../../../helpers.private/release/commit-version-bump/commit-version-bump.ts';
import type { OnAlreadyPublished } from '../../../helpers.private/release/on-already-published/on-already-published.ts';
import { releaseModeToNpmTag } from '../../../helpers.private/release/release-mode/release-mode-to-npm-tag.ts';
import type { ReleaseMode } from '../../../helpers.private/release/release-mode/release-mode.ts';
import { buildProject } from '../build-project/build-project.ts';

export interface ReleaseProjectOptions {
  readonly mode?: ReleaseMode;
  readonly dry?: boolean;
  readonly cwd?: string;
  readonly output?: string;
  readonly gitIdentity?: GitIdentity;
  readonly onAlreadyPublished?: OnAlreadyPublished;
  readonly logger: Logger;
}

/**
 * Releases an npm package.
 */
export function releaseProject({
  mode = 'prod',
  dry = false,
  cwd = process.cwd(),
  output = 'dist',
  gitIdentity = 'local',
  onAlreadyPublished = 'throw',
  logger,
}: ReleaseProjectOptions): Promise<void> {
  return logger.asyncTask('release', async (logger: Logger): Promise<void> => {
    loadOptionallyEnvFile(logger);

    const inputPackageJson: PackageJson = await readPackageJsonFile(join(cwd, 'package.json'));

    if (hasScript(inputPackageJson, 'fb:test') || hasScript(inputPackageJson, 'test')) {
      const command: string =
        hasScript(inputPackageJson, 'fb:test') !== undefined ? 'fb:test' : 'test';

      await execCommandInherit(logger, 'yarn', ['run', command], {
        env: process.env,
        cwd,
      });
    } else {
      logger.warn('SKIP (non-blocking): test script not found.');
    }

    if (hasScript(inputPackageJson, 'fb:build') || hasScript(inputPackageJson, 'build')) {
      const command: string =
        hasScript(inputPackageJson, 'fb:build') !== undefined ? 'fb:build' : 'build';

      await execCommandInherit(
        logger,
        'yarn',
        ['run', command, '--mode', mode, '--output', output],
        {
          env: process.env,
          cwd,
        },
      );
    } else {
      await buildProject({
        mode,
        cwd,
        output,
        logger,
      });
    }

    const outputPackageJson: PackageJson = await readPackageJsonFile(
      toAbsolutePath(join(output, 'package.json'), cwd),
    );

    const outputVersion: Semver = parseSemverStrict(outputPackageJson.version);
    const baseOutputVersion: string = `${outputVersion.major}.${outputVersion.minor}.${outputVersion.patch}`;

    const alreadyPublished: boolean = await isNpmPackagePublished({
      name: outputPackageJson.name,
      version: baseOutputVersion,
    });

    if (alreadyPublished && onAlreadyPublished !== 'skip') {
      throw new Error(
        `Package ${outputPackageJson.name}@${baseOutputVersion} already exists on npm. Add a changeset to bump the version.`,
      );
    }

    if (alreadyPublished) {
      logger.warn(
        `SKIP (non-blocking): package ${outputPackageJson.name}@${baseOutputVersion} already exists on npm.`,
      );
    } else {
      const tag: string = releaseModeToNpmTag(mode);

      const args: string[] = ['publish', '--access', 'public'];

      if (tag !== undefined) {
        args.push('--tag', tag);
      }

      if (dry) {
        logger.debug(`(dry) npm publish ${args.join(' ')}`);
      } else {
        await execCommandInherit(logger, 'npm', args, {
          shell: true,
          env: process.env,
          cwd: toAbsolutePath(output, cwd),
        });
      }
    }

    if (mode === 'prod') {
      if (dry) {
        logger.debug('(dry) consume changeset');
        logger.debug('(dry) commit the version bump');
      } else {
        await consumeChangesets({
          cwd,
          logger,
        });

        await commitVersionBump({
          cwd,
          identity: gitIdentity,
          logger,
        });
      }
    }

    {
      const tag: string = `v${outputPackageJson.version}`;

      if (dry) {
        logger.debug(`(dry) git tag -a ${tag}`);
        logger.debug('(dry) git push --tags');
      } else {
        // TODO => add tag support
        // await setUpGitConfig({
        //   logger,
        //   cwd,
        // });
        //
        // await gitTagAndPush({
        //   tag,
        //   message: `release ${tag}`,
        //   cwd,
        //   logger,
        // });
      }
    }
  });
}

/* INTERNAL */

function hasScript(packageJson: PackageJson, scriptName: string): boolean {
  return packageJson.scripts !== undefined && packageJson.scripts[scriptName] !== undefined;
}
