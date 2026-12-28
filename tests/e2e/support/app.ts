import { execFileSync, spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../..');

/** Everything the suite writes lives here, outside the project. */
export const workspace = path.join(os.tmpdir(), 'scholarly-e2e');
export const templateDatabase = path.join(workspace, 'template.sqlite');

/**
 * Settings that point the app away from the developer's own database, files,
 * mail and cached configuration.
 */
export function appEnvironment(
    directory: string,
    database: string,
    url: string,
): NodeJS.ProcessEnv {
    return {
        ...process.env,
        APP_ENV: 'local',
        APP_DEBUG: 'true',
        APP_NAME: 'Scholarly',
        APP_KEY: `base64:${Buffer.from('scholarly-e2e-key-for-tests-only').toString('base64')}`,
        APP_URL: url,
        APP_CONFIG_CACHE: path.join(directory, 'config.php'),
        APP_ROUTES_CACHE: path.join(directory, 'routes.php'),
        APP_EVENTS_CACHE: path.join(directory, 'events.php'),
        LARAVEL_STORAGE_PATH: path.join(directory, 'storage'),
        BCRYPT_ROUNDS: '4',
        DB_CONNECTION: 'sqlite',
        DB_DATABASE: database,
        DB_URL: '',
        SESSION_DRIVER: 'database',
        SESSION_DOMAIN: '',
        CACHE_STORE: 'database',
        QUEUE_CONNECTION: 'sync',
        FILESYSTEM_DISK: 'local',
        MAIL_MAILER: 'log',
        MAIL_LOG_CHANNEL: 'single',
        LOG_CHANNEL: 'single',
        PHP_CLI_SERVER_WORKERS: '3',
        INERTIA_DEVTOOLS_ENABLED: 'false',
    };
}

/** Create the folders Laravel expects inside a storage directory. */
export function prepareDirectory(directory: string): void {
    for (const folder of [
        'app/private',
        'app/public',
        'framework/cache/data',
        'framework/sessions',
        'framework/views',
        'logs',
    ]) {
        fs.mkdirSync(path.join(directory, 'storage', folder), {
            recursive: true,
        });
    }
}

export function artisan(args: string[], env: NodeJS.ProcessEnv): string {
    return execFileSync('php', ['artisan', ...args], {
        cwd: root,
        env,
        encoding: 'utf8',
    });
}

/** One running copy of the app, with its own database, files and mailbox. */
export class App {
    readonly url: string;

    private readonly directory: string;

    private readonly database: string;

    private server: ChildProcess | null = null;

    constructor(index: number) {
        // A host name, because passkeys are not allowed on a bare IP address.
        this.url = `http://localhost:${8300 + index}`;
        this.directory = path.join(workspace, `worker-${index}`);
        this.database = path.join(this.directory, 'database.sqlite');
    }

    async start(): Promise<void> {
        fs.rmSync(this.directory, { recursive: true, force: true });
        prepareDirectory(this.directory);
        this.reset();

        if (await this.answers()) {
            throw new Error(`Something is already running on ${this.url}.`);
        }

        const output = fs.openSync(
            path.join(this.directory, 'server.log'),
            'w',
        );

        this.server = spawn(
            'php',
            [
                // Without this the web server ignores LARAVEL_STORAGE_PATH
                // and writes uploads and logs into the project.
                '-d',
                'variables_order=EGPCS',
                '-S',
                `127.0.0.1:${new URL(this.url).port}`,
                path.join(
                    root,
                    'vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php',
                ),
            ],
            {
                cwd: path.join(root, 'public'),
                env: appEnvironment(this.directory, this.database, this.url),
                stdio: ['ignore', output, output],
                // Its own group, so the PHP children stop with it.
                detached: true,
            },
        );

        for (let attempt = 0; attempt < 100; attempt++) {
            if (this.server.exitCode !== null) {
                throw new Error(
                    `The app could not start on ${this.url}. Is the port in use?`,
                );
            }

            if (await this.answers()) {
                break;
            }

            await new Promise((resolve) => setTimeout(resolve, 100));
        }

        // Rendering a page compiles its view into the storage directory.
        const views = path.join(this.directory, 'storage/framework/views');

        if (fs.readdirSync(views).length === 0) {
            this.stop();

            throw new Error(
                `The app on ${this.url} did not start with its own storage. See ${path.join(this.directory, 'server.log')}`,
            );
        }
    }

    private async answers(): Promise<boolean> {
        try {
            await fetch(`${this.url}/login`);

            return true;
        } catch {
            return false;
        }
    }

    /** Put the seeded data back and empty the mailbox. */
    reset(): void {
        for (const suffix of ['-wal', '-shm', '-journal']) {
            fs.rmSync(this.database + suffix, { force: true });
        }

        fs.copyFileSync(templateDatabase, this.database);
        fs.writeFileSync(this.logFile, '');
    }

    stop(): void {
        if (this.server?.pid && this.server.exitCode === null) {
            process.kill(-this.server.pid);
        }
    }

    /** The newest emailed link whose path starts with the given text. */
    async emailedLink(prefix: string): Promise<string> {
        // Email goes out just after the page has answered.
        for (let attempt = 0; attempt < 50; attempt++) {
            const link = [
                ...fs
                    .readFileSync(this.logFile, 'utf8')
                    .replaceAll('&amp;', '&')
                    .matchAll(/https?:\/\/[^\s"'<)\]]+/g),
            ]
                .map(([match]) => match)
                .filter((match) => match.startsWith(this.url + prefix))
                .at(-1);

            if (link) {
                return link;
            }

            await new Promise((resolve) => setTimeout(resolve, 100));
        }

        throw new Error(`No email contains a link to ${prefix}`);
    }

    /** Whether any email was sent to the address since the scenario began. */
    hasEmailTo(address: string): boolean {
        return fs.readFileSync(this.logFile, 'utf8').includes(`To: ${address}`);
    }

    artisan(...args: string[]): string {
        return artisan(
            args,
            appEnvironment(this.directory, this.database, this.url),
        );
    }

    private get logFile(): string {
        return path.join(this.directory, 'storage/logs/laravel.log');
    }
}
