import { pagesFor } from './support/pages';
import { expect, test } from './support/test';

/** Anything sticking out past the right edge of the screen. */
function overflowing(): string[] {
    const scrolls = (element: Element): boolean => {
        for (
            let node = element.parentElement;
            node;
            node = node.parentElement
        ) {
            if (/auto|scroll|hidden/.test(getComputedStyle(node).overflowX)) {
                return true;
            }
        }

        return false;
    };

    return [...document.querySelectorAll('main *')]
        .filter((element) => {
            const box = element.getBoundingClientRect();

            return (
                box.width > 1 &&
                box.right > document.documentElement.clientWidth + 1 &&
                !scrolls(element)
            );
        })
        .slice(0, 3)
        .map((element) => element.outerHTML.slice(0, 140));
}

for (const [role, paths] of Object.entries(pagesFor)) {
    test(`every ${role} page fits a phone`, async ({ as }) => {
        test.setTimeout(90_000);
        const page = await as(role);

        for (const path of paths) {
            await page.goto(path);
            await expect(page.locator('h1').first()).toBeAttached();
            expect.soft(await page.evaluate(overflowing), path).toEqual([]);
        }
    });
}

test('a student gets around with the menu and saves a scholarship', async ({
    as,
}) => {
    const page = await as('student');
    await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    await page
        .getByRole('dialog')
        .getByRole('link', { name: 'Find scholarships' })
        .click();
    await page.waitForURL('/scholarships');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: /filters/i }).click();
    await page
        .getByRole('combobox', { name: 'Destination' })
        .last()
        .selectOption({ label: 'Australia' });
    await page.getByRole('button', { name: 'Show 1 results' }).click();
    await page.getByRole('button', { name: /^Save Australia Awards/ }).click();
    await expect(
        page.getByRole('button', { name: /^Remove Australia Awards/ }),
    ).toBeVisible();
});

test('a student writes, reorders and previews a CV with a finger', async ({
    as,
}) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder/documents/1');
    const part = page.getByLabel('Editing');
    await part.selectOption('Professional summary ✓');
    await page
        .getByLabel('Text', { exact: true })
        .fill('Written on a phone, on the way home.');

    await part.selectOption('Reorder sections');
    await page
        .getByRole('button', { name: 'Move Languages', exact: true })
        .press('ArrowUp');
    await expect(
        page.getByText('Languages is now 4 of 6.', { exact: true }),
    ).toBeAttached();

    await page.getByRole('button', { name: 'Preview', exact: true }).tap();
    const pageOne = page
        .getByRole('region', { name: 'Document preview' })
        .getByRole('group', { name: /^Page 1 of/ });
    await expect(pageOne).toContainText('Written on a phone');
    await expect(pageOne).toContainText(/Languages.*Technical skills/s);
    await expect(page.getByLabel('Section heading')).toBeHidden();
    expect(await page.evaluate(overflowing)).toEqual([]);

    await page.getByRole('button', { name: 'Back to editing' }).tap();
    await expect(page.getByRole('status', { name: 'Save status' })).toHaveText(
        'Saved just now',
    );
});
