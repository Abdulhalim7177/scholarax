import fs from 'node:fs';
import { confirm, expect, expectToast, pdf, test } from './support/test';

test('finds a scholarship with search and filters, and saves it', async ({
    as,
}) => {
    const page = await as('student');
    await page.goto('/scholarships');
    await page.getByLabel('Search scholarships').fill('fulbright');
    await expect(page.getByRole('article')).toHaveCount(1);

    await page
        .getByRole('button', { name: 'Save Fulbright Foreign Student Program' })
        .click();
    await expect(
        page.getByRole('button', { name: /^Remove Fulbright/ }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Saved (5)' }).click();
    await expect(page.getByRole('article')).toHaveCount(1);

    await page.getByLabel('Search scholarships').fill('nothing like this');
    await expect(page.getByText('No scholarships found yet.')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByRole('article')).toHaveCount(6);
    await expect(
        page.getByRole('button', { name: 'Saved (5)' }),
    ).toHaveAttribute('aria-pressed', 'false');

    await page
        .getByRole('combobox', { name: 'Destination' })
        .selectOption({ label: 'Germany' });
    await expect(page.getByRole('article')).toHaveCount(1);
    // The filtered search can be shared or reloaded.
    await page.reload();
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(page.getByRole('article')).toContainText('DAAD');
});

test('applies for a scholarship from start to submission', async ({ as }) => {
    const page = await as('student');
    await page.goto('/applications/create');
    await page.getByRole('button', { name: /Australia Awards/ }).click();
    await page.getByRole('button', { name: 'Start application' }).click();
    await page.waitForURL(/\/applications\/\d+$/);
    await expectToast(page, 'Application started.');

    // Tasks
    await page
        .getByLabel('New task title')
        .fill('Ask Prof. Ade for a reference');
    await page.getByLabel('Due date').fill('2027-02-01');
    await page.getByRole('button', { name: 'Add task' }).click();
    await expectToast(page, 'Task added.');
    await page
        .getByRole('button', {
            name: 'Mark Ask Prof. Ade for a reference complete',
        })
        .click();
    await expect(
        page.getByRole('button', {
            name: 'Mark Ask Prof. Ade for a reference incomplete',
        }),
    ).toBeVisible();
    await page
        .getByRole('button', { name: 'Remove Ask Prof. Ade for a reference' })
        .click();
    await confirm(page, 'Remove');
    await expectToast(page, 'Task removed.');

    // Documents
    await page.getByLabel('Document type').selectOption({ label: 'CV' });
    await page.getByLabel('Document title').fill('Amina CV');
    await page.getByLabel('Document file').setInputFiles(pdf('amina-cv.pdf'));
    await page.getByRole('button', { name: 'Upload document' }).click();
    await expectToast(page, 'Document added.');
    await expect(page.getByText('CV · v1 · amina-cv.pdf')).toBeVisible();

    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download' }).click();
    const file = await (await download).path();
    expect(fs.readFileSync(file, 'utf8')).toContain('%PDF-1.4');

    await page
        .locator('label', { hasText: 'Upload new version' })
        .locator('input')
        .setInputFiles(pdf('amina-cv-final.pdf'));
    await expect(page.getByText('CV · v2 · amina-cv-final.pdf')).toBeVisible();
    await page.getByLabel('Status for Amina CV').selectOption('submitted');
    await expectToast(page, 'Document updated.');

    // Submission
    await page
        .getByRole('combobox', { name: 'Status', exact: true })
        .selectOption({ label: 'Submitted' });
    await page.getByLabel('Status note').fill('Sent through the portal.');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expectToast(page, 'Application updated.');
    await expect(page.getByText('Sent through the portal.')).toBeVisible();

    // The scholarship can not be applied for twice.
    await page.goto('/applications/create');
    await expect(
        page.getByRole('button', { name: /Australia Awards/ }),
    ).toHaveCount(0);
    await page.goto('/applications');
    await expect(page.getByText('Australia Awards Scholarships')).toBeVisible();
});

test('is told why a file was not accepted', async ({ as }) => {
    const page = await as('student');
    await page.goto('/applications/1');
    await page.getByLabel('Document title').fill('Notes');
    await page.getByLabel('Document file').setInputFiles({
        name: 'notes.exe',
        mimeType: 'application/octet-stream',
        buffer: Buffer.from('MZ not a document'),
    });
    await page.getByRole('button', { name: 'Upload document' }).click();
    await expect(page.getByText(/must be a file of type/i)).toBeVisible();
    await expect(page.getByText('Notes ·')).toHaveCount(0);
});

test('builds up their profile', async ({ as }) => {
    const page = await as('student');
    await page.goto('/profile');
    await page.getByRole('textbox', { name: 'City' }).fill('Abuja');
    await page.getByLabel('Website').fill('not a link');
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expect(page.getByText(/valid url/i)).toBeVisible();
    await page.getByLabel('Website').fill('https://amina.example.com');
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expectToast(page, 'Profile updated.');

    const add = page.getByRole('button', { name: 'Add', exact: true });
    await add.nth(0).click();
    await page.getByLabel('Institution').fill('University of Ibadan');
    await page.getByLabel('Degree').fill('MSc');
    await page.getByLabel('Started').fill('2026-01-10');
    await page.getByLabel('I am currently studying here').check();
    await page
        .getByRole('button', { name: 'Save education' })
        .or(page.getByRole('button', { name: 'Add education' }))
        .click();
    await expectToast(page, 'Education added.');
    await expect(page.getByText('University of Ibadan')).toBeVisible();

    await page
        .getByRole('button', { name: 'Remove MSc at University of Ibadan' })
        .click();
    await confirm(page, 'Remove');
    await expectToast(page, 'Education removed.');

    await page.reload();
    await expect(page.getByRole('textbox', { name: 'City' })).toHaveValue(
        'Abuja',
    );
    await expect(page.getByText('University of Ibadan')).toHaveCount(0);
});

test('writes a CV that saves itself and goes into an application', async ({
    as,
}) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder');
    const saved = page.waitForResponse(
        (response) => response.request().method() === 'PATCH' && response.ok(),
    );
    await page
        .getByLabel('Professional headline')
        .fill('Policy analyst for education access');
    await saved;

    const application = page.getByRole('combobox', { name: 'Application' });
    const chosen = await application
        .locator('option', { hasText: 'Chevening' })
        .getAttribute('value');
    await application.selectOption(chosen);
    await page.getByRole('button', { name: 'Attach CV' }).click();
    await expectToast(page, 'Document attached to your application.');
    await page.getByRole('link', { name: 'Preview' }).click();
    await expect(
        page.getByText('Policy analyst for education access'),
    ).toBeVisible();

    await page.goto('/applications/1');
    await expect(page.getByText(/From builder/)).toBeVisible();
});

test('edits made just before leaving the builder are kept', async ({ as }) => {
    const page = await as('student');
    await page.goto('/cv-sop-builder');
    await page
        .getByLabel('Professional headline')
        .fill('Typed at the last second');
    await page.getByRole('link', { name: 'Ask a mentor' }).click();
    await page.waitForURL('/mentors');
    await page.goto('/cv-sop-builder');
    await expect(page.getByLabel('Professional headline')).toHaveValue(
        'Typed at the last second',
    );
});

test('reads notifications and clears the rest', async ({ as }) => {
    const page = await as('student');
    await page.goto('/notifications');
    await expect(
        page.getByRole('link', { name: 'Notifications, 5 unread' }).first(),
    ).toBeVisible();
    await page
        .getByRole('button', { name: /Unread/ })
        .first()
        .click();
    await page.waitForURL((url) => url.pathname !== '/notifications');
    await page.goto('/notifications');
    await page.getByRole('button', { name: 'Mark all 4 as read' }).click();
    await expect(page.getByText('Unread')).toHaveCount(0);
});

test('creates a team, invites a friend and hands them a role', async ({
    as,
}) => {
    const amina = await as('student');
    const david = await as('david.mensah@scholarly.test');

    await amina.goto('/teams');
    await amina.getByRole('button', { name: 'New team' }).click();
    await amina
        .getByRole('dialog')
        .getByLabel('Team name')
        .fill('Study circle');
    await amina.getByRole('button', { name: 'Create team' }).click();
    await expectToast(amina, 'Team created.');
    await amina.goto('/teams/study-circle');
    await amina.getByRole('button', { name: 'Invite member' }).click();
    await amina.getByLabel('Email address').fill('david.mensah@scholarly.test');
    await amina.getByRole('button', { name: 'Send invitation' }).click();
    await expectToast(amina, 'Invitation sent.');

    await david.goto('/dashboard');
    await expect(david.getByLabel('Team invitations')).toContainText(
        'Study circle',
    );
    await david.getByRole('button', { name: 'Accept' }).click();
    await expectToast(david, 'Invitation accepted.');

    await amina.reload();
    const row = amina.locator('[data-test=member-row]', { hasText: 'David' });
    await row.locator('[data-test=member-role-trigger]').click();
    await amina.locator('[data-test=member-role-option]').first().click();
    await expectToast(amina, 'Member role updated.');
    await row.locator('[data-test=member-remove-button]').click();
    await amina.locator('[data-test=remove-member-confirm]').click();
    await expectToast(amina, 'Member removed.');

    await david.goto('/teams');
    await expect(david.getByText('Study circle')).toHaveCount(0);
});

test('a slow connection does not eat what is being typed', async ({ as }) => {
    const page = await as('student');
    await page.goto('/scholarships');
    await page.route(/\/scholarships\?/, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 600));
        await route.continue();
    });

    const search = page.getByLabel('Search scholarships');
    const firstAnswer = page.waitForResponse(/q=ful(&|$)/);
    await search.pressSequentially('ful');
    await page.waitForRequest(/q=ful(&|$)/);
    await search.pressSequentially('b');
    // The answer to "ful" may be dropped or arrive late; the text must stay.
    await Promise.race([
        firstAnswer.catch(() => null),
        page.waitForTimeout(900),
    ]);
    await expect(search).toHaveValue('fulb');
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(search).toHaveValue('fulb');
});
