import fs from 'node:fs';
import { confirm, expect, expectToast, inDays, test } from './support/test';

test('keeps their public profile up to date', async ({ as, allowProblems }) => {
    // Public files are served from the project's own storage, not the test's.
    allowProblems(/^40[34] GET .*\/storage\/avatars\//);
    const page = await as('mentor');
    await page.goto('/mentor-profile');
    await page
        .getByLabel('Headline')
        .fill('Chevening and Gates Cambridge mentor');
    await page.getByLabel('Profile photo', { exact: true }).setInputFiles({
        name: 'me.png',
        mimeType: 'image/png',
        buffer: Buffer.from(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
            'base64',
        ),
    });
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expectToast(page, 'Mentor profile updated.');

    await page
        .getByLabel('Area of expertise')
        .selectOption({ label: 'Interview prep' });
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expectToast(page, 'Expertise added.');
    await page.getByRole('button', { name: 'Remove Research plans' }).click();
    await expectToast(page, 'Expertise removed.');

    await page.goto('/mentors/1');
    await expect(
        page.getByText('Interview prep', { exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByText('Research plans', { exact: true })).toHaveCount(
        0,
    );
});

test('sets weekly availability', async ({ as }) => {
    const page = await as('mentor');
    await page.goto('/mentor-profile');
    await page.getByLabel('Weekday').selectOption({ label: 'Friday' });
    await page.getByLabel('Starts').fill('14:00');
    await page.getByLabel('Ends').fill('13:00');
    await page.getByRole('button', { name: 'Add slot' }).click();
    await expect(page.getByText(/after/i).last()).toBeVisible();
    await page.getByLabel('Ends').fill('16:00');
    await page.getByRole('button', { name: 'Add slot' }).click();
    await expectToast(page, 'Availability added.');
    await expect(page.getByText('Friday · 2:00 PM – 4:00 PM')).toBeVisible();
    await page.getByRole('button', { name: /^Remove Friday/ }).click();

    if (await page.getByRole('dialog').isVisible()) {
        await confirm(page, 'Remove');
    }

    await expectToast(page, 'Availability removed.');
});

test('schedules, then cancels, a session with a learner', async ({ as }) => {
    const mentor = await as('mentor');
    const student = await as('student');
    await mentor.goto('/mentor-sessions');
    await mentor.getByLabel('Learner').selectOption({ label: 'Amina Yusuf' });
    await mentor.getByLabel('Topic').fill('Final read-through');
    await mentor.getByLabel('Date and time').fill(inDays(2, '18:15'));
    await mentor
        .getByLabel('Meeting link (optional)')
        .fill('https://meet.example.com/final');
    await mentor.getByRole('button', { name: 'Schedule session' }).click();
    await expectToast(mentor, 'Session scheduled.');

    await student.goto('/mentorships');
    const item = student
        .getByRole('listitem')
        .filter({ hasText: 'Final read-through' });
    await expect(item).toContainText('18:15');
    await expect(item.getByRole('link', { name: 'Join' })).toHaveAttribute(
        'href',
        'https://meet.example.com/final',
    );
    await item.getByRole('button', { name: 'Cancel' }).click();
    await confirm(student, 'Cancel session');
    await expectToast(student, 'Session cancelled.');

    await mentor.goto('/notifications');
    await expect(mentor.getByText(/cancelled/i).first()).toBeVisible();
});

test('follows a learner and pauses the mentorship', async ({ as }) => {
    const page = await as('mentor');
    await page.goto('/mentor-learners');
    await page.getByLabel('Search your learners').fill('amina');
    await page.locator('main a[href="/mentor-learners/1"]').click();
    await page.waitForURL(/\/mentor-learners\/1$/);
    await page.getByLabel('Mentorship status').selectOption('paused');
    await expectToast(page, 'Mentorship updated.');
    await page.reload();
    await expect(page.getByLabel('Mentorship status')).toHaveValue('paused');
});

test('downloads their impact report', async ({ as }) => {
    const page = await as('mentor');
    await page.goto('/mentor-impact');
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download report' }).click();
    expect(fs.readFileSync(await (await download).path(), 'utf8')).toContain(
        ',',
    );
});
