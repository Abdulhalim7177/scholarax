import { pagesFor } from './support/pages';
import { expect, test } from './support/test';

const own = (role: keyof typeof pagesFor, prefix: RegExp) =>
    pagesFor[role].filter((path) => prefix.test(path));

test('a guest is asked to log in everywhere', async ({ page }) => {
    for (const path of new Set(Object.values(pagesFor).flat())) {
        await page.goto(path);
        await expect(page, path).toHaveURL(/\/login$/);
    }
});

for (const [person, paths] of [
    ['student', [...own('admin', /^\/admin/), ...own('mentor', /^\/mentor-/)]],
    ['mentor', own('admin', /^\/admin/)],
] as const) {
    test(`a ${person} can not open other roles’ pages`, async ({ as }) => {
        const page = await as(person);

        for (const path of paths) {
            const response = await page.request.get(path);
            expect(response.status(), path).toBe(403);
        }
    });
}

test('students can not see each other’s work', async ({ as }) => {
    const david = await as('david.mensah@scholarly.test');

    for (const path of [
        '/applications/1',
        '/cv-sop-builder/documents/1/preview',
    ]) {
        const response = await david.request.get(path);
        expect([403, 404], path).toContain(response.status());
    }

    await david.goto('/messages?mentorship=1');
    await expect(david.getByText(/Hi Amina/)).toHaveCount(0);
});

test('a missing page offers a way back', async ({ page, allowProblems }) => {
    allowProblems(/^404 GET/);
    await page.goto('/no-such-page');
    await expect(page.getByRole('link').first()).toBeVisible();
});
