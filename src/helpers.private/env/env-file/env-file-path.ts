import { join } from 'node:path';
import process from 'node:process';

/**
 * The `.env` file of the project the CLI operates on (the working directory), not the one of the
 * `fabrique` package itself: when installed as a dependency, the package directory is read-only
 * and shared, while the project directory is the one holding the user's tokens.
 */
export const ENV_FILE_PATH: string = join(process.cwd(), '.env');
