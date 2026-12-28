import fs from 'node:fs';
import {
    appEnvironment,
    artisan,
    prepareDirectory,
    templateDatabase,
    workspace,
} from './app';

/** Seed one database that every scenario then starts from a copy of. */
export default function globalSetup(): void {
    if (fs.existsSync('public/hot')) {
        throw new Error(
            'Stop `npm run dev` first: these tests use the built assets.',
        );
    }

    if (!fs.existsSync('public/build/manifest.json')) {
        throw new Error('Run `npm run build` before the browser tests.');
    }

    fs.rmSync(workspace, { recursive: true, force: true });
    prepareDirectory(workspace);
    fs.writeFileSync(templateDatabase, '');

    const env = appEnvironment(
        workspace,
        templateDatabase,
        'http://localhost:8300',
    );
    const target = artisan(
        ['tinker', '--execute=echo DB::connection()->getDatabaseName();'],
        env,
    ).trim();

    // Never migrate anything but the throwaway file.
    if (!target.endsWith(templateDatabase)) {
        throw new Error(`Refusing to seed ${target}`);
    }

    artisan(['migrate', '--seed', '--force'], env);
}
