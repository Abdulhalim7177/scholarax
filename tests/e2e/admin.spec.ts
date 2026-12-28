import fs from 'node:fs';
import { confirm, expect, expectToast, logIn, test } from './support/test';

test('adds, edits, features and deletes a scholarship', async ({ as }) => {
    const page = await as('admin');
    await page.goto('/admin-scholarships/create');
    await page
        .getByRole('button', { name: /save|create|add/i })
        .last()
        .click();
    await expect(page.getByText(/title field is required/i)).toBeVisible();

    await page.getByLabel('Title').fill('Sahel Research Grant');
    await page.getByLabel('Provider').fill('Sahel Foundation');
    await page.getByLabel('Host country').selectOption({ label: 'Nigeria' });
    await page
        .getByLabel('Short summary')
        .fill('Field research across the Sahel.');
    await page
        .getByLabel('Full description')
        .fill('Twelve months of funded field research.');
    await page
        .getByLabel('Required documents (one per line)')
        .fill('Passport\nProposal');
    await page.getByRole('checkbox', { name: 'PhD' }).check();
    await page.getByRole('checkbox', { name: 'All fields' }).check();
    await page.getByLabel('Status').selectOption({ label: 'Live' });
    await page.getByLabel('Deadline').fill('2027-09-01');
    await page
        .getByRole('button', { name: /save|create|add/i })
        .last()
        .click();
    // New listings are held for approval unless the platform says otherwise.
    await expectToast(page, /goes live once it is approved/);

    await page.goto('/admin-scholarships');
    await page.getByLabel('Search scholarships').fill('Sahel');
    const row = page.getByRole('row', { name: /Sahel Research Grant/ });
    await expect(page.getByRole('row')).toHaveCount(2);
    await row.getByRole('button', { name: 'Approve' }).click();
    await expectToast(page, 'Scholarship approved and published.');
    await row.getByRole('button', { name: 'Feature' }).click();
    await expect(row.getByRole('button', { name: 'Unfeature' })).toBeVisible();
    await row.getByRole('link', { name: 'Edit' }).click();
    await page.getByLabel('Title').fill('Sahel Research Fellowship');
    await page.getByRole('button', { name: /save/i }).last().click();
    await expectToast(page, /Scholarship (updated|saved)\./);

    await page.goto('/scholarships?q=Sahel');
    await expect(page.getByText('Sahel Research Fellowship')).toBeVisible();

    await page.goto('/admin-scholarships?q=Sahel');
    await page.getByRole('link', { name: 'Edit' }).click();
    await page.waitForURL(/\/edit$/);
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await confirm(page, 'Delete');
    await expectToast(page, 'Scholarship deleted.');
});

test('suspends someone, with a reason, and lets them back in', async ({
    as,
    page,
}) => {
    const admin = await as('admin');
    const student = await as('student');
    await admin.goto('/admin-users');
    await admin.getByLabel(/search/i).fill('amina');
    await admin.locator('a[href="/admin-users/1"]').first().click();
    await admin.waitForURL(/\/admin-users\/1$/);

    await admin.getByLabel('Account status').selectOption('suspended');
    await admin.getByRole('button', { name: 'Update status' }).click();
    await expectToast(admin, /suspension reason field is required/i);
    await admin.getByLabel('Reason for suspension').fill('Shared an account.');
    await admin.getByRole('button', { name: 'Update status' }).click();
    await expectToast(admin, 'User suspended.');

    await student.goto('/applications');
    await expect(student).toHaveURL(/\/login$/);
    await logIn(page, 'student@scholarly.test');
    await expect(page.getByText(/suspended/)).toBeVisible();

    await admin.getByLabel('Account status').selectOption('active');
    await admin.getByRole('button', { name: 'Update status' }).click();
    await expectToast(admin, 'User reactivated.');
    await logIn(page, 'student@scholarly.test');
    await page.waitForURL('/dashboard');
});

test('makes a student a mentor', async ({ as }) => {
    const admin = await as('admin');
    const student = await as('nadia.rahman@scholarly.test');
    await admin.goto('/admin-users?q=nadia');
    await admin.locator('main a[href^="/admin-users/"]').first().click();
    await admin
        .getByRole('combobox', { name: 'Role', exact: true })
        .selectOption('mentor');
    await admin.getByRole('button', { name: 'Save', exact: true }).click();
    await expectToast(admin, 'User role updated.');

    await student.goto('/mentor-profile');
    await expect(
        student.getByRole('heading', { name: 'Mentor profile' }),
    ).toBeVisible();
    for (const path of [
        '/mentor-dashboard',
        '/mentor-sessions',
        '/mentor-review-queue',
        '/mentor-messages',
        '/mentor-impact',
    ]) {
        await student.goto(path);
        await expect(student.locator('h1').first()).toBeVisible();
    }
});

test('deletes an account', async ({ as }) => {
    const page = await as('admin');
    await page.goto('/admin-users/1');
    await page.getByRole('button', { name: 'Delete account' }).click();
    await confirm(page, 'Delete');
    await expectToast(page, 'User deleted.');
    await page.goto('/admin-users?q=student@scholarly.test');
    await expect(page.getByText('Amina Yusuf')).toHaveCount(0);

    // What is left behind still has to open.
    for (const path of [
        '/admin-dashboard',
        '/admin-moderation',
        '/admin-applications',
        '/admin-mentors/1',
        '/admin-activity',
        '/admin-reports',
    ]) {
        await page.goto(path);
        await expect(page.locator('h1').first()).toBeVisible();
    }
});

test('rejects a mentor and tells them why', async ({ as }) => {
    const admin = await as('admin');
    const mentor = await as('tunde.adeyemi@scholarly.test');
    await admin.goto('/admin-mentors/7');
    await admin
        .getByLabel('Rejection note')
        .fill('Please add proof of employment.');
    await admin.getByRole('button', { name: 'Reject verification' }).click();
    await expectToast(admin, 'Verification rejected.');
    await mentor.goto('/mentor-profile');
    await expect(mentor.getByText(/proof of employment/)).toBeVisible();

    // Fixing the profile puts it back in front of the admins.
    await mentor.getByLabel('Headline').fill('Literacy and SOP mentor, Lagos');
    await mentor.getByRole('button', { name: 'Save profile' }).click();
    await expectToast(mentor, 'Mentor profile updated.');
    await expect(mentor.getByText('Verification pending')).toBeVisible();
    await admin.goto('/admin-mentors?status=pending');
    await expect(admin.getByText('Tunde Adeyemi')).toBeVisible();
});

test('edits the home page content', async ({ as, page }) => {
    const admin = await as('admin');
    await admin.goto('/admin-content');
    await admin.getByLabel('Quote').fill('It paid for my whole degree.');
    await admin.getByLabel('Author name').fill('Ifeoma Obi');
    await admin.getByLabel('Author detail').fill('Engineer, Germany');
    await admin.getByLabel('Initials').fill('IO');
    await admin.getByRole('button', { name: 'Add testimonial' }).click();
    await expectToast(admin, 'Content created.');
    await admin
        .getByRole('button', { name: 'Toggle visibility for Daniel Kim' })
        .click();
    await expectToast(admin, 'Visibility updated.');
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(
        page.getByText('Scholarly made the entire process so much simpler'),
    ).toHaveCount(0);
});

test('manages reference data without breaking what uses it', async ({ as }) => {
    const page = await as('admin');
    await page.goto('/admin-reference-data');

    // Nigeria hosts no scholarship, but people have it on their profile.
    await page.getByLabel('Filter this list').fill('Nigeria');
    await expect(
        page.getByRole('button', { name: 'Delete Nigeria' }),
    ).toBeDisabled();

    await page.getByRole('button', { name: /^Expertise tags/ }).click();
    await page.getByLabel('Name').fill('SOP review');
    await page.getByRole('button', { name: /^Add/ }).click();
    await expectToast(page, /already been taken/);
    await page.getByLabel('Name').fill('Visa interviews');
    await page.getByRole('button', { name: /^Add/ }).click();
    await expectToast(page, 'Reference record created.');
    await page.getByLabel('Filter this list').fill('Visa');
    await page.getByRole('button', { name: 'Delete Visa interviews' }).click();
    await confirm(page, 'Delete');
    await expectToast(page, 'Reference record deleted.');
});

test('exports a platform report', async ({ as }) => {
    const page = await as('admin');
    await page.goto('/admin-reports');
    await page.getByRole('button', { name: 'Export report' }).click();
    await expectToast(page, 'Your report export is being prepared.');
    await page.reload();
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download' }).first().click();
    expect(fs.readFileSync(await (await download).path(), 'utf8')).toContain(
        ',',
    );
    await page
        .getByRole('button', { name: /^Delete export/ })
        .first()
        .click();
    await confirm(page, 'Delete');
    await expectToast(page, 'Report export deleted.');
});

test('changes platform settings and sees it in the activity log', async ({
    as,
}) => {
    const page = await as('admin');
    await page.goto('/admin-settings');
    await page.getByRole('switch', { name: 'Weekly platform digest' }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expectToast(page, 'Platform settings saved.');
    await page.reload();
    await expect(
        page.getByRole('switch', { name: 'Weekly platform digest' }),
    ).toBeChecked();
    await page.goto('/admin-activity');
    await expect(
        page.getByText('Updated the platform settings.'),
    ).toBeVisible();
});

test('decides an application on behalf of a learner', async ({ as }) => {
    const admin = await as('admin');
    const student = await as('student');
    await admin.goto('/admin-applications/1');
    await admin
        .getByRole('combobox', { name: 'Status', exact: true })
        .selectOption({ label: 'In review' });
    await admin
        .getByRole('button', { name: /save|update/i })
        .first()
        .click();
    await expectToast(admin, 'Application updated.');
    await student.goto('/applications/1');
    await expect(
        student.getByRole('combobox', { name: 'Status', exact: true }),
    ).toHaveValue('in_review');
});
