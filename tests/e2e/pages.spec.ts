import { pagesFor } from './support/pages';
import { expect, test } from './support/test';

/** Fields and buttons a screen reader could only announce as "edit text". */
function unnamedControls(): string[] {
    return [
        ...document.querySelectorAll<HTMLElement>(
            'main input:not([type=hidden]), main select, main textarea, main button',
        ),
    ]
        .filter((element) => {
            if (element.closest('[aria-hidden=true]')) {
                return false;
            }

            const labels = (element as HTMLInputElement).labels;
            const labelledBy = element.getAttribute('aria-labelledby');

            return ![
                element.getAttribute('aria-label'),
                labelledBy && document.getElementById(labelledBy)?.textContent,
                element.title,
                element.tagName === 'BUTTON' && element.textContent,
                ...[...(labels ?? [])].map((label) => {
                    const copy = label.cloneNode(true) as HTMLElement;
                    copy.querySelectorAll('select, textarea').forEach((field) =>
                        field.remove(),
                    );

                    return copy.textContent;
                }),
            ].some((name) => name && name.trim() !== '');
        })
        .map((element) => element.outerHTML.slice(0, 160));
}

for (const [role, paths] of Object.entries(pagesFor)) {
    test(`every ${role} page opens cleanly and names its controls`, async ({
        as,
    }) => {
        test.setTimeout(90_000);
        const page = await as(role);

        for (const path of paths) {
            await page.goto(path);
            await expect(page.locator('h1').first()).toBeAttached();
            expect
                .soft(
                    new URL(page.url()).pathname,
                    `${path} should not redirect`,
                )
                .toBe(path.split('?')[0]);
            expect
                .soft(await page.title(), `${path} should have a title`)
                .toMatch(/\S+ - \S+/);
            expect.soft(await page.evaluate(unnamedControls), path).toEqual([]);
        }
    });
}
