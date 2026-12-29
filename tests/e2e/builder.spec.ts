import fs from 'node:fs';
import { expect } from '@playwright/test';
import type { Locator, Page, Response } from '@playwright/test';

import { confirm, logIn, logOut, people, test } from './support/test';

const isSave = (response: Response): boolean =>
    response.request().method() === 'PATCH' && response.ok();
const section = (page: Page, name: string): Locator =>
    page
        .getByRole('navigation', { name: 'Document sections' })
        .getByRole('button', { name: new RegExp(`^${name}`) });
const status = (page: Page): Locator =>
    page.getByRole('status', { name: 'Save status' });
const preview = (page: Page): Locator =>
    page.getByRole('region', { name: 'Document preview' });
const pageOne = (page: Page): Locator =>
    preview(page).getByRole('group', { name: /^Page 1 of/ });
const sectionNames = (page: Page): Promise<string[]> =>
    page
        .getByRole('navigation', { name: 'Document sections' })
        .getByRole('listitem')
        .allInnerTexts();

async function addSection(page: Page, name: string): Promise<void> {
    await page.getByRole('button', { name: 'Add a section' }).click();
    await page.getByRole('menuitem', { name }).click();
    await expect(page.getByLabel('Section heading')).toHaveValue(name);
}

/** Read the text of a PDF with the library the preview uses. */
async function readPdf(file: string): Promise<{
    pages: string[];
    links: string[];
    size: number[];
}> {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const pdf = await getDocument({
        data: new Uint8Array(fs.readFileSync(file)),
    }).promise;
    const pages: string[] = [];
    const links: string[] = [];
    let size: number[] = [];

    for (let number = 1; number <= pdf.numPages; number++) {
        const page = await pdf.getPage(number);
        const { items } = await page.getTextContent();
        size = page.view;
        pages.push(
            items
                .map((item) =>
                    'str' in item ? item.str + (item.hasEOL ? ' ' : '') : '',
                )
                .join(''),
        );

        for (const note of await page.getAnnotations()) {
            if (note.url) {
                links.push(note.url);
            }
        }
    }

    return { pages, links, size };
}

async function download(page: Page) {
    const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Download PDF' }).click(),
    ]);

    return {
        name: file.suggestedFilename(),
        ...(await readPdf(await file.path())),
    };
}

const squash = (text: string): string => text.replace(/\s+/g, '');

test('keeps several CVs and statements apart', async ({ as }) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder');
    await page.getByRole('button', { name: 'New CV' }).click();
    await page.getByLabel('Name', { exact: true }).fill('Research CV');
    await page.getByRole('button', { name: 'Create CV' }).click();
    await expect(page.getByLabel('Document name')).toHaveValue('Research CV');
    // The profile fills in what it can.
    await expect(page.getByLabel('Location')).toHaveValue('Lagos, Nigeria');

    await page.getByRole('button', { name: 'All CVs' }).click();
    const card = page
        .getByRole('article')
        .filter({ has: page.getByRole('heading', { name: 'Research CV' }) });
    await expect(page.getByRole('article')).toHaveCount(2);

    const actions = page.getByRole('button', {
        name: 'Actions for Research CV',
        exact: true,
    });
    await actions.click();
    await page.getByRole('menuitem', { name: 'Make default' }).click();
    await expect(card.getByText('Default CV.')).toBeVisible();

    await actions.click();
    await page.getByRole('menuitem', { name: 'Duplicate' }).click();
    await expect(
        page.getByRole('heading', { name: 'Research CV (copy)' }),
    ).toBeVisible();

    await page
        .getByRole('button', { name: 'Actions for Research CV (copy)' })
        .click();
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await page.getByLabel('New name').fill('Teaching CV');
    await page.getByRole('button', { name: 'Rename' }).click();
    await expect(
        page.getByRole('heading', { name: 'Teaching CV' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Actions for Teaching CV' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await confirm(page, 'Delete CV');
    await expect(page.getByRole('article')).toHaveCount(2);

    await page.getByRole('button', { name: 'SOP' }).click();
    await page.getByRole('button', { name: /^Research forward/ }).click();
    await page.getByLabel('Name', { exact: true }).fill('Leeds statement');
    await page.getByRole('button', { name: 'Create statement' }).click();
    await expect(page.getByLabel('Document name')).toHaveValue(
        'Leeds statement',
    );
    await page.getByRole('button', { name: 'All statements' }).click();
    await expect(page.getByRole('article')).toHaveCount(2);
});

test('builds a CV from sections and entries that survive a reload', async ({
    as,
}) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/1');

    await section(page, 'Education').click();
    await page.getByRole('button', { name: /^Add another/ }).click();
    await page.getByLabel(/^Degree or certificate/).fill('MSc Public Policy');
    await page.getByLabel(/^Institution/).fill('University of Ibadan');
    await page.getByLabel('Start date, year').selectOption('2021');
    await page.getByLabel('Start date, month').selectOption('September');

    await section(page, 'Work experience').click();
    await page.getByRole('button', { name: /^Add another/ }).click();
    await page.getByLabel(/^Job title/).fill('Research assistant');

    await addSection(page, 'Scholarships and awards');
    await page.getByRole('button', { name: /^Add your first/ }).click();
    await page.getByLabel(/^Award name/).fill('Dean’s prize');
    await section(page, 'References').click();
    await page.getByRole('button', { name: 'Remove section' }).click();
    await expect(section(page, 'References')).toHaveCount(0);

    // Move the newest degree to the top with the keyboard.
    await section(page, 'Education').click();
    await page
        .getByRole('button', { name: 'Move MSc Public Policy', exact: true })
        .press('ArrowUp');

    // Drag the awards above everything else.
    const handle = page.getByRole('button', {
        name: 'Move Scholarships and awards',
        exact: true,
    });
    const top = await page
        .getByRole('button', { name: 'Move Professional summary', exact: true })
        .boundingBox();
    await handle.hover();
    await page.mouse.down();
    await page.mouse.move(top!.x + 5, top!.y - 10, { steps: 25 });
    await page.mouse.up();

    await expect(status(page)).toHaveText('Saved just now');
    await page.reload();
    const names = await sectionNames(page);
    expect(names[0]).toContain('Scholarships and awards');
    expect(names.join()).not.toContain('References');
    await expect(pageOne(page)).toContainText('Dean’s prize');
    await expect(pageOne(page)).toContainText('Research assistant');
    await expect(pageOne(page)).toContainText(
        /MSc Public Policy.*Sep 2021.*BSc/s,
    );
});

test('changes the template and the style but never the text', async ({
    as,
}) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/1');
    await expect(pageOne(page)).toContainText('Teach for Nigeria');
    const before = squash(await pageOne(page).innerText());

    await section(page, 'Template and style').click();
    await page.getByRole('button', { name: /^Scholarship/ }).click();
    await expect(
        page.getByRole('button', { name: /Scholarship \(selected\)/ }),
    ).toBeVisible();
    await expect
        .poll(async () => squash(await pageOne(page).innerText()).length)
        .toBe(before.length);

    await page
        .getByRole('combobox', { name: 'Font' })
        .selectOption('Noto Serif');
    await page.getByRole('slider').fill('12');
    await page.getByRole('button', { name: 'Purple' }).click();
    // Pale yellow would vanish on paper.
    await page.getByLabel('Text colour').fill('#ffff99');
    await expect(page.getByRole('alert')).toContainText('too light');
    await page.getByLabel('Page layout').selectOption('Two columns');
    await expect(status(page)).toHaveText('Saved just now');

    await page.reload();
    await section(page, 'Template and style').click();
    await expect(page.getByRole('combobox', { name: 'Font' })).toHaveValue(
        'noto-serif',
    );
    await expect(page.getByRole('slider')).toHaveValue('12');
    await expect(page.getByLabel('Text colour')).not.toHaveValue('#ffff99');
    await page
        .getByRole('button', { name: 'Restore original styling' })
        .click();
    await expect(page.getByRole('combobox', { name: 'Font' })).not.toHaveValue(
        'noto-serif',
    );
});

test('writes a statement by section or as one text, within its limit', async ({
    as,
}) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/2');
    const length = page.getByRole('region', { name: 'Statement length' });
    await expect(length).toContainText('of 800');
    await page.getByLabel('Word limit').fill('50');
    await expect(length).toContainText('over the limit');

    await page.getByRole('button', { name: 'Whole statement' }).click();
    const whole = page.getByLabel('Your statement as one text');
    const text = await whole.inputValue();
    await whole.fill(text.replace('That moment', 'That single moment'));
    await whole.press('ControlOrMeta+End');
    await whole.pressSequentially('\n\nThat is why I am applying.');
    await section(page, 'Introduction').click();
    await expect(page.getByLabel('Text', { exact: true })).toHaveValue(
        /That single moment/,
    );
    await section(page, 'Why this programme').click();
    await expect(page.getByLabel('Text', { exact: true })).toHaveValue(
        /That is why I am applying\.$/,
    );
    await section(page, 'Academic journey').click();
    await expect(page.getByLabel('Text', { exact: true })).not.toHaveValue(
        /applying/,
    );

    // Headings guide the writing but are not printed.
    await expect(pageOne(page)).toContainText('That is why I am applying.');
    await expect(pageOne(page)).not.toContainText('Academic journey');
});

test('says plainly when saving fails, then recovers by itself', async ({
    as,
    allowProblems,
}) => {
    allowProblems(/Failed to load|ERR_|500/);
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/1');
    let broken = true;
    await page.route('**/cv-sop-builder/documents/1', (route) =>
        broken && route.request().method() === 'PATCH'
            ? route.abort()
            : route.fallback(),
    );
    await page.getByLabel(/^Professional title/).fill('Typed while offline');
    await expect(status(page)).toHaveText('Save failed');
    await expect(page.getByRole('alert')).toContainText('kept in this browser');

    // Leaving asks first, and coming back finds the text again.
    await page.getByRole('button', { name: 'SOP', exact: true }).click();
    await confirm(page, 'Leave');
    await page.waitForURL('**/documents/2');
    await page.goto('/cv-sop-builder/documents/1');
    await expect(page.getByLabel(/^Professional title/)).toHaveValue(
        'Typed while offline',
    );
    await expect(status(page)).toHaveText('Save failed');

    broken = false;
    await expect(status(page)).toHaveText('Saved just now');
    await page.reload();
    await expect(page.getByLabel(/^Professional title/)).toHaveValue(
        'Typed while offline',
    );
});

test('a slow save never replaces newer text', async ({ as }) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/1');
    await page.route('**/cv-sop-builder/documents/1', async (route) => {
        if (route.request().method() === 'PATCH') {
            await new Promise((resolve) => setTimeout(resolve, 1200));
        }

        await route.fallback();
    });
    const title = page.getByLabel(/^Professional title/);
    await title.fill('First version');
    await expect(status(page)).toHaveText('Saving…');
    await title.fill('Second version');
    await expect(title).toHaveValue('Second version');
    await expect(status(page)).toHaveText('Saved just now');
    await page.reload();
    await expect(title).toHaveValue('Second version');
});

test('two tabs cannot overwrite each other without asking', async ({
    as,
    allowProblems,
}) => {
    allowProblems(/409/);
    const first = await as('student');
    await first.goto('/cv-sop-builder/documents/1');
    const second = await first.context().newPage();
    await second.goto('/cv-sop-builder/documents/1');

    await first.getByLabel(/^Professional title/).fill('From the first tab');
    await expect(status(first)).toHaveText('Saved just now');
    await second.getByLabel(/^Location/).fill('Abuja');
    await expect(status(second)).toHaveText('Changed somewhere else');
    await second.getByRole('button', { name: 'Use the other version' }).click();
    await expect(second.getByLabel(/^Professional title/)).toHaveValue(
        'From the first tab',
    );
});

test('text typed just before leaving is kept', async ({ as }) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/1');
    const title = page.getByLabel(/^Professional title/);

    // Through a link that knows nothing about the editor.
    await title.fill('Before the menu');
    await Promise.all([
        page.waitForResponse(isSave),
        page.getByRole('link', { name: 'Messages' }).click(),
    ]);
    await page.waitForURL('**/messages');
    await page.goBack();
    await expect(title).toHaveValue('Before the menu');

    // By switching to the other kind of document.
    await title.fill('Before the switch');
    await page.getByRole('button', { name: 'SOP', exact: true }).click();
    await page.waitForURL('**/documents/2');

    // By closing the page.
    await page.goto('/cv-sop-builder/documents/1');
    await expect(title).toHaveValue('Before the switch');
    await title.fill('Before closing');
    await page.goto('/dashboard');
    await page.goto('/cv-sop-builder/documents/1');
    await expect(title).toHaveValue('Before closing');
});

test('the PDF has the same pages as the preview', async ({ as }) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/1');
    await page.getByLabel('Document name').fill('Amina: CV/2027');
    await page.getByLabel('Phone number').fill('');
    await section(page, 'Professional summary').click();
    const paragraph =
        'Ọmọ Yorùbá, Haɓaka da ƙoƙari, naïve café, Ελληνικά. I plan, run and measure reading programmes with schools and local councils across the state.';
    await page
        .getByLabel('Text', { exact: true })
        .fill(
            Array.from(
                { length: 45 },
                (_, index) => `Paragraph ${index + 1}. ${paragraph}`,
            ).join('\n\n'),
        );
    await expect(preview(page)).toContainText(/Page 1 of [3-9]/);
    await expect(status(page)).toHaveText('Saved just now');

    const pdf = await download(page);
    expect(pdf.name).toBe('Amina CV 2027.pdf');
    expect(pdf.size.map(Math.round)).toEqual([0, 0, 595, 842]);
    const shown = preview(page).getByRole('group', { name: /^Page \d/ });
    await expect(shown).toHaveCount(pdf.pages.length);

    for (const [index, text] of pdf.pages.entries()) {
        expect(text.length).toBeGreaterThan(100);
        await expect
            .poll(async () =>
                squash((await shown.nth(index).locator('p').textContent())!),
            )
            .toBe(squash(text));
    }

    const all = pdf.pages.join(' ');
    expect(squash(all)).toContain(squash(`Paragraph 45. ${paragraph}`));
    expect(all).toContain(`2 / ${pdf.pages.length}`);
    // Empty fields and sections leave nothing behind.
    expect(all).not.toMatch(/phone|references|undefined|null/i);
    expect(pdf.links).toContain('mailto:student@scholarly.test');

    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(preview(page).getByText(/^Page 2 of/)).toBeVisible();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect(preview(page).getByText('125%')).toBeVisible();
});

test('warns about writing that no font can print', async ({ as }) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/1');
    await page.getByLabel(/^Professional title/).fill('Researcher 研究');
    await expect(preview(page)).toContainText('cannot be printed');
});

test('attaches, replaces and detaches a CV, and deletes it safely', async ({
    as,
}) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/1');
    await section(page, 'Applications').click();
    const row = page.getByRole('listitem').filter({
        has: page.getByRole('heading', { name: /Chevening/ }),
    });
    await row.getByRole('button', { name: 'Attach this CV' }).click();
    await expect(row.getByText(/this document/)).toBeVisible();

    await page.goto('/cv-sop-builder');
    await page.getByRole('button', { name: 'New CV' }).click();
    await page.getByLabel('Name', { exact: true }).fill('Better CV');
    await page.getByRole('button', { name: 'Create CV' }).click();
    await section(page, 'Applications').click();
    await row.getByRole('button', { name: 'Replace “My CV”' }).click();
    await expect(row.getByText(/Better CV.*this document/)).toBeVisible();
    await row.getByRole('link', { name: 'Open application' }).click();
    await expect(page.getByText(/From builder/)).toBeVisible();

    await page.goto('/cv-sop-builder');
    await page.getByRole('button', { name: 'Actions for Better CV' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await expect(page.getByRole('dialog')).toContainText('Chevening');
    await confirm(page, 'Delete CV');
    await expect(page.getByRole('heading', { name: 'Better CV' })).toHaveCount(
        0,
    );

    await page.goto('/cv-sop-builder/documents/1');
    await section(page, 'Applications').click();
    await row.getByRole('button', { name: 'Attach this CV' }).click();
    await row.getByRole('button', { name: 'Detach' }).click();
    await confirm(page, 'Detach');
    await expect(
        row.getByRole('button', { name: 'Attach this CV' }),
    ).toBeVisible();
});

test('adds a photograph and takes it off again', async ({ as }) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/1');
    const picture = await page.screenshot({ type: 'png' });
    await page.getByLabel('Choose a photograph').setInputFiles({
        name: 'me.png',
        mimeType: 'image/png',
        buffer: picture,
    });
    await expect(page.getByAltText('Your photograph')).toBeVisible();
    await page.getByRole('button', { name: 'Remove photo' }).click();
    await expect(page.getByAltText('Your photograph')).toHaveCount(0);

    await page.getByLabel('Choose a photograph').setInputFiles({
        name: 'notes.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('not a picture'),
    });
    await expect(page.getByRole('alert')).toContainText('could not be used');
});

test('the next best action opens the right place', async ({ as }) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/2');
    await page.getByRole('button', { name: 'Do this' }).click();
    await expect(page.getByLabel('Text', { exact: true })).toBeFocused();
    await expect(page.getByLabel('Section heading')).toHaveValue(
        'Research interests and experience',
    );
});

test('nobody else can open a student’s document', async ({
    as,
    allowProblems,
}) => {
    allowProblems(/403/);
    const page = await as('mentor');

    for (const url of [
        '/cv-sop-builder/documents/1/photo',
        '/cv-sop-builder/documents/1',
    ]) {
        const response = await page.goto(url);
        expect(response?.status()).toBeGreaterThanOrEqual(400);
    }
});

test('offers a statement heading on each kind of page only when asked', async ({
    as,
}) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/2');
    await section(page, 'Template and style').click();
    await page.getByRole('button', { name: /^Research forward/ }).click();
    await page.getByLabel('Print the section headings').setChecked(true);
    await expect(pageOne(page)).toContainText('Academic journey');
    await page.getByLabel('Print the section headings').setChecked(false);
    await expect(pageOne(page)).not.toContainText('Academic journey');
    await expectNoOverflow(page);
});

async function expectNoOverflow(page: Page): Promise<void> {
    expect(
        await page.evaluate(
            () =>
                document.documentElement.scrollWidth <=
                document.documentElement.clientWidth,
        ),
    ).toBe(true);
}

test('signing out saves the last words and leaves none in the browser', async ({
    as,
    allowProblems,
}) => {
    allowProblems(/ERR_|Failed to load/);
    const page = await as('student');
    const stored = () =>
        page.evaluate(() =>
            Object.keys(localStorage).filter((key) =>
                key.startsWith('builder-draft'),
            ),
        );
    await page.goto('/cv-sop-builder/documents/1');
    const title = page.getByLabel(/^Professional title/);
    await title.fill('Typed before signing out');
    await logOut(page);
    expect(await stored()).toEqual([]);
    await logIn(page, people.student);
    await page.waitForURL('/dashboard');
    await page.goto('/cv-sop-builder/documents/1');
    await expect(title).toHaveValue('Typed before signing out');

    await page.route('**/cv-sop-builder/documents/1', (route) =>
        route.request().method() === 'PATCH' ? route.abort() : route.fallback(),
    );
    await title.fill('This cannot be saved');
    await page.locator('[data-sidebar=footer] button').first().click();
    await page.locator('[data-test=logout-button]').click();
    await expect(page.getByRole('dialog')).toContainText('lose your last');
    expect(await stored()).toHaveLength(1);
    await confirm(page, 'Log out');
    await page.waitForURL('/');
    expect(await stored()).toEqual([]);
});
