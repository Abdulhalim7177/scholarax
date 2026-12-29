import { test as base, expect } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
import { App } from './app';

export const people = {
    student: 'student@scholarly.test',
    mentor: 'mentor@scholarly.test',
    admin: 'admin@scholarly.test',
} as const;

type Fixtures = {
    /** Open a separate browser, signed in as the given person. */
    as: (person: keyof typeof people | (string & {})) => Promise<Page>;
    /** Accept problems a scenario provokes on purpose, such as a 403. */
    allowProblems: (pattern: RegExp) => void;
    problems: { found: string[]; allowed: RegExp[] };
    isolated: void;
};

/** Record everything that goes wrong in a page, even if nobody sees it. */
function watch(context: BrowserContext, found: string[]): void {
    context.on('weberror', (event) =>
        found.push(`script error: ${event.error().message}`),
    );
    context.on('console', (message) => {
        // Failed requests are recorded below, with their address.
        if (
            message.type() === 'error' &&
            !message.text().startsWith('Failed to load resource')
        ) {
            found.push(`console error: ${message.text()}`);
        }
    });
    context.on('response', (response) => {
        if (response.status() >= 400) {
            found.push(
                `${response.status()} ${response.request().method()} ${response.url()}`,
            );
        }
    });
}

/**
 * Answer web font requests here, so a slow connection cannot fail a journey.
 */
async function skipWebFonts(context: BrowserContext): Promise<void> {
    await context.route(/^https:\/\/fonts\.googleapis\.com\//, (route) =>
        route.fulfill({ contentType: 'text/css', body: '' }),
    );
}

export async function logIn(
    page: Page,
    email: string,
    password = 'password',
): Promise<void> {
    await page.goto('/login');
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
}

export const test = base.extend<Fixtures, { app: App }>({
    app: [
        // Playwright insists on a destructured first argument.
        // eslint-disable-next-line no-empty-pattern
        async ({}, use, worker) => {
            const app = new App(worker.parallelIndex);

            try {
                await app.start();
                await use(app);
            } finally {
                app.stop();
            }
        },
        { scope: 'worker' },
    ],

    baseURL: async ({ app }, use) => use(app.url),

    isolated: [
        async ({ app }, use) => {
            app.reset();
            await use();
        },
        { auto: true },
    ],

    // eslint-disable-next-line no-empty-pattern
    problems: async ({}, use) => {
        const problems = { found: [] as string[], allowed: [] as RegExp[] };
        await use(problems);
        expect(
            problems.found.filter(
                (problem) =>
                    !problems.allowed.some((allowed) => allowed.test(problem)),
            ),
            'The journey should cause no errors',
        ).toEqual([]);
    },

    allowProblems: async ({ problems }, use) =>
        use((pattern) => {
            problems.allowed.push(pattern);
        }),

    context: async ({ context, problems }, use) => {
        watch(context, problems.found);
        await skipWebFonts(context);
        await use(context);
    },

    as: async ({ browser, contextOptions, baseURL, problems }, use) => {
        const contexts: BrowserContext[] = [];

        await use(async (person) => {
            const context = await browser.newContext({
                ...contextOptions,
                baseURL,
            });
            contexts.push(context);
            watch(context, problems.found);
            await skipWebFonts(context);

            const page = await context.newPage();
            await logIn(page, people[person as keyof typeof people] ?? person);
            await page.waitForURL((url) => url.pathname !== '/login');

            return page;
        });

        await Promise.all(contexts.map((context) => context.close()));
    },
});

export { expect };

/** The short confirmation shown after an action. */
export async function expectToast(
    page: Page,
    message: string | RegExp,
): Promise<void> {
    await expect(
        page
            .locator('[data-sonner-toast]')
            .filter({ hasText: message })
            .first(),
    ).toBeVisible();
}

/** Answer the "are you sure?" dialog. */
export async function confirm(page: Page, button: string): Promise<void> {
    await page
        .getByRole('dialog')
        .getByRole('button', { name: button, exact: true })
        .click();
}

export async function logOut(page: Page): Promise<void> {
    await page.locator('[data-sidebar=footer] button').first().click();
    await page.locator('[data-test=logout-button]').click();
    await page.waitForURL('/');
}

/** A value for a date and time field, some days from now. */
export function inDays(days: number, time = '15:30'): string {
    const date = new Date(Date.now() + days * 86_400_000);

    return `${date.toISOString().slice(0, 10)}T${time}`;
}

/** A small, valid PDF to upload. */
export function pdf(name: string) {
    return {
        name,
        mimeType: 'application/pdf',
        buffer: Buffer.from(
            '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n',
        ),
    };
}
