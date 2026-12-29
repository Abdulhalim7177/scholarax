import {
    confirm,
    expect,
    expectToast,
    inDays,
    pdf,
    test,
} from './support/test';

test('a student finds a mentor, books a session and rates them', async ({
    as,
    app,
}) => {
    const student = await as('student');
    const mentor = await as('james.okafor@scholarly.test');

    await student.goto('/mentors/2');
    await student
        .getByLabel('What you are working towards')
        .fill('A DAAD application for October.');
    await student
        .getByRole('button', { name: 'Send mentorship request' })
        .click();
    await expectToast(student, /Mentorship requested/);
    await expect(
        student.getByRole('heading', { name: 'Request sent' }),
    ).toBeVisible();
    await expect(student.getByLabel('Session topic')).toHaveCount(0);

    await mentor.goto('/notifications');
    await expect(mentor.getByText('New mentorship request')).toBeVisible();
    await mentor.goto('/mentor-dashboard');
    await mentor.getByRole('link', { name: /waiting for your reply/ }).click();
    await expect(
        mentor.getByText('A DAAD application for October.'),
    ).toBeVisible();
    await mentor.getByRole('button', { name: 'Accept Amina Yusuf' }).click();
    await expectToast(mentor, 'Request accepted.');
    await expect(
        mentor.getByRole('article').filter({ hasText: 'Amina Yusuf' }),
    ).toBeVisible();

    await student.reload();
    await student.getByLabel('Session topic').fill('Which programme fits me?');
    await student.getByLabel('Date and time').fill(inDays(-1));
    await student.getByRole('button', { name: 'Request session' }).click();
    await expect(student.getByText(/must be a date after/i)).toBeVisible();
    await student.getByLabel('Date and time').fill(inDays(3, '15:30'));
    await student.getByRole('button', { name: 'Request session' }).click();
    await expectToast(student, /Session requested/);

    await mentor.goto('/mentor-sessions');
    await expect(mentor.getByText(/Which programme fits me/)).toBeVisible();
    await expect(mentor.getByText('15:30')).toBeVisible();
    await mentor.getByRole('button', { name: 'Confirm' }).click();
    await expectToast(mentor, 'Session updated.');

    await student.goto('/mentorships');
    const card = student
        .getByRole('article')
        .filter({ hasText: 'James Okafor' });
    await expect(card.getByText(/15:30 · 45 min · Confirmed/)).toBeVisible();
    // Rating opens only after a session has taken place.
    await expect(card.getByRole('button', { name: /rate/i })).toHaveCount(0);

    app.artisan(
        'tinker',
        "--execute=DB::table('mentor_sessions')->where('topic', 'Which programme fits me?')->update(['scheduled_at' => now()->subHours(2)]);",
    );
    await mentor.goto('/mentor-sessions');
    await mentor.getByRole('button', { name: 'Complete' }).click();
    await expectToast(mentor, 'Session updated.');

    await student.reload();
    await card.getByRole('button', { name: /rate/i }).click();
    await card.locator('label', { hasText: '4 out of 5' }).click();
    await card.getByLabel(/^Comment/).fill('Honest and quick to reply.');
    await card.getByRole('button', { name: 'Save rating' }).click();
    await expectToast(student, 'Thanks for rating your mentor.');
    await student.goto('/mentors/2');
    await expect(student.getByText('Honest and quick to reply.')).toBeVisible();
});

test('reminders and mentorship emails go out unless switched off', async ({
    as,
    app,
}) => {
    const student = await as('student');
    const mentor = await as('james.okafor@scholarly.test');

    app.artisan(
        'tinker',
        "--execute=DB::table('applications')->where('id', 2)->update(['deadline_at' => now()->addDays(7)->startOfDay(), 'status' => 'draft']);",
    );
    app.artisan('platform:send-deadline-reminders');
    expect(app.hasEmailTo('student@scholarly.test')).toBe(true);
    await student.goto(await app.emailedLink('/applications'));
    await expect(student.locator('h1').first()).toBeVisible();
    await student.goto('/notifications');
    await expect(
        student.getByText('Application due in 7 days').first(),
    ).toBeVisible();

    await mentor.goto('/settings/emails');
    await mentor.getByLabel('Mentorship requests').uncheck();
    await mentor.getByRole('button', { name: 'Save' }).click();
    await expectToast(mentor, 'Email settings saved.');
    await mentor.reload();
    await expect(mentor.getByLabel('Mentorship requests')).not.toBeChecked();
    await expect(mentor.getByLabel('Mentoring sessions')).toBeChecked();

    await student.goto('/mentors/2');
    await student
        .getByLabel('What you are working towards')
        .fill('Help choosing a programme.');
    await student
        .getByRole('button', { name: 'Send mentorship request' })
        .click();
    await expectToast(student, /Mentorship requested/);
    await mentor.goto('/notifications');
    await expect(mentor.getByText('New mentorship request')).toBeVisible();
    expect(app.hasEmailTo('james.okafor@scholarly.test')).toBe(false);

    await mentor.goto('/mentor-learners');
    await mentor.getByRole('button', { name: 'Accept Amina Yusuf' }).click();
    await expectToast(mentor, 'Request accepted.');
    await student.goto(await app.emailedLink('/mentorships'));
    await expect(
        student.getByRole('heading', { name: 'James Okafor' }),
    ).toBeVisible();
});

test('a mentor declines a request and another is withdrawn', async ({ as }) => {
    const student = await as('student');
    const mentor = await as('james.okafor@scholarly.test');
    const ask = async (id: number) => {
        await student.goto(`/mentors/${id}`);
        await student
            .getByLabel('What you are working towards')
            .fill('Help choosing a programme.');
        await student
            .getByRole('button', { name: 'Send mentorship request' })
            .click();
        await expectToast(student, /Mentorship requested/);
    };

    await ask(2);
    await mentor.goto('/mentor-learners');
    await mentor.getByRole('button', { name: 'Decline Amina Yusuf' }).click();
    await mentor.getByLabel(/^Reason/).fill('I am full until March.');
    await mentor.getByRole('button', { name: 'Decline request' }).click();
    await expectToast(mentor, 'Request declined.');

    await student.goto('/mentorships');
    const card = student
        .getByRole('article')
        .filter({ hasText: 'James Okafor' });
    await expect(card.getByText('I am full until March.')).toBeVisible();
    await expect(card.getByText(/You can ask again from/)).toBeVisible();
    await student.goto('/mentors/2');
    await expect(
        student.getByRole('button', { name: 'Send mentorship request' }),
    ).toHaveCount(0);

    await ask(3);
    await student.goto('/mentorships');
    await student.getByRole('button', { name: 'Withdraw request' }).click();
    await confirm(student, 'Withdraw request');
    await expectToast(student, 'Request withdrawn.');
    await expect(
        student.getByRole('button', { name: 'Withdraw request' }),
    ).toHaveCount(0);
});

test('a student and mentor exchange messages', async ({ as }) => {
    const student = await as('student');
    const mentor = await as('mentor');

    await student.goto('/messages');
    await student
        .getByLabel('Message Dr. Maya Chen')
        .fill('Draft two is ready <b>now</b>.');
    await student.getByRole('button', { name: 'Send message' }).click();
    await expect(student.getByRole('log')).toContainText(
        'Draft two is ready <b>now</b>.',
    );
    await expect(student.getByLabel('Message Dr. Maya Chen')).toHaveValue('');

    await mentor.goto('/mentor-messages?mentorship=1');
    await expect(mentor.getByRole('log')).toContainText(
        'Draft two is ready <b>now</b>.',
    );
    await mentor.getByLabel(/^Message Amina/).fill('Reading it tonight.');
    await mentor.getByRole('button', { name: 'Send message' }).click();
    await expect(mentor.getByRole('log')).toContainText('Reading it tonight.');

    await student.reload();
    await expect(student.getByRole('log')).toContainText('Reading it tonight.');
});

test('a document goes to a mentor and comes back with changes, then approval', async ({
    as,
}) => {
    const student = await as('student');
    const mentor = await as('mentor');

    await student.goto('/applications/2');
    await student
        .getByLabel('Document type')
        .selectOption({ label: 'Other document' });
    await student.getByLabel('Document title').fill('Motivation letter');
    await student.getByLabel('Document file').setInputFiles(pdf('letter.pdf'));
    await student.getByRole('button', { name: 'Upload document' }).click();
    await expectToast(student, 'Document added.');

    const ask = async () => {
        await student
            .locator('form', {
                has: student.getByLabel('Mentor to review Motivation letter'),
            })
            .getByRole('button', { name: 'Ask for a review' })
            .click();
        await expectToast(student, /for review\.$/);
    };
    const answer = async (button: string, feedback: string) => {
        await mentor.goto('/mentor-review-queue');
        await mentor
            .getByLabel('Search learners or documents')
            .fill('motivation letter');
        await expect(mentor.getByRole('heading', { level: 2 })).toHaveCount(1);
        await mentor.getByRole('button', { name: 'Open review' }).click();
        await mentor.getByRole('button', { name: button }).click();
        await expect(
            mentor.getByText(/feedback field is required/i),
        ).toBeVisible();
        await mentor.getByLabel('Feedback for Amina Yusuf').fill(feedback);
        await mentor.getByRole('button', { name: button }).click();
    };

    await ask();
    await answer(
        'Request changes',
        'Open with the project, not the biography.',
    );
    await expectToast(mentor, 'Feedback sent with change requests.');

    await student.goto('/notifications');
    await expect(
        student.getByText('Your document needs a few changes'),
    ).toBeVisible();
    await student.goto('/applications/2');
    await expect(
        student.getByText('Open with the project, not the biography.'),
    ).toBeVisible();

    await ask();
    await answer('Approve document', 'Ready to send.');
    await expectToast(mentor, 'Review completed and document approved.');
    await student.reload();
    await expect(student.getByText('Ready to send.')).toBeVisible();
});

test('ending a mentorship cancels sessions and closes the conversation', async ({
    as,
}) => {
    const student = await as('student');
    const mentor = await as('mentor');

    await student.goto('/mentorships');
    await student.getByRole('button', { name: 'End mentorship' }).click();
    await confirm(student, 'Go back');
    await expect(student.getByText(/^Active/)).toBeVisible();
    await student.getByRole('button', { name: 'End mentorship' }).click();
    await confirm(student, 'End mentorship');
    await expectToast(student, 'Mentorship ended.');

    await mentor.goto('/mentor-sessions');
    await expect(
        mentor
            .locator('section', { hasText: 'Your week' })
            .getByText('Amina Yusuf'),
    ).toHaveCount(0);
    await student.goto('/messages?mentorship=1');
    await expect(student.getByLabel('Message Dr. Maya Chen')).toHaveCount(0);

    // They can ask again later.
    await student.goto('/mentors/1');
    await student
        .getByRole('button', { name: 'Send mentorship request' })
        .click();
    await expectToast(student, /Mentorship requested/);
});

test('a report reaches moderators and its author is suspended', async ({
    as,
}) => {
    const student = await as('student');
    const mentor = await as('mentor');
    const admin = await as('admin');

    await student.goto('/messages');
    await student
        .getByRole('log')
        .getByRole('button', { name: 'Report' })
        .click();
    await student.getByLabel('Reason').selectOption({ label: 'Harassment' });
    await student
        .getByLabel('Details (optional)')
        .fill('Please look at this one.');
    await student.getByRole('button', { name: 'Send report' }).click();
    await expectToast(student, /moderation team will take a look/);

    await admin.goto('/admin-moderation');
    const report = admin
        .getByRole('article')
        .filter({ hasText: 'Please look at this one.' });
    await report
        .getByLabel('Content action')
        .selectOption({ label: 'Suspend the author' });
    await report.getByLabel('Resolution note (optional)').fill('Confirmed.');
    await report.getByRole('button', { name: 'Resolve' }).click();
    await expectToast(admin, 'Report resolved.');

    await mentor.goto('/mentor-dashboard');
    await expect(mentor).toHaveURL(/\/login$/);
    await expect(mentor.getByText(/has been suspended/)).toBeVisible();
    await student.goto('/notifications');
    await expect(student.getByText('Your report was reviewed')).toBeVisible();
});

test('a new scholarship reaches students once it is published', async ({
    as,
    allowProblems,
}) => {
    const admin = await as('admin');
    const student = await as('student');

    allowProblems(/^(403|404) GET .*\/scholarships\/global-futures-fellowship/);
    const hidden = await student.goto(
        '/scholarships/global-futures-fellowship',
    );
    expect(hidden?.ok()).toBe(false);

    await admin.goto('/admin-scholarships');
    await admin
        .getByRole('row', { name: /Global Futures Fellowship/ })
        .getByRole('button', { name: 'Approve' })
        .click();
    await expectToast(admin, 'Scholarship approved and published.');

    await student.goto('/scholarships');
    await student.getByLabel('Search scholarships').fill('Global Futures');
    await expect(student.getByRole('article')).toHaveCount(1);
    await student.getByRole('link', { name: 'View scholarship' }).click();
    await expect(
        student.getByRole('heading', { name: 'Global Futures Fellowship' }),
    ).toBeVisible();

    await admin
        .getByRole('row', { name: /Global Futures Fellowship/ })
        .getByRole('button', { name: 'Archive' })
        .click();
    await expectToast(admin, 'Scholarship archived.');
    await student.goto('/scholarships?q=Global+Futures');
    await expect(student.getByText('No scholarships found yet.')).toBeVisible();
});

test('a pending mentor appears in the directory after approval', async ({
    as,
}) => {
    const admin = await as('admin');
    const student = await as('student');

    await student.goto('/mentors');
    await expect(student.getByText('Sofia Martinez')).toBeVisible();
    await expect(student.getByText('Tunde Adeyemi')).toHaveCount(0);

    await admin.goto('/admin-mentors?status=pending');
    await admin.getByRole('button', { name: 'Verify', exact: true }).click();
    await expectToast(admin, 'Mentor verified.');

    await student.reload();
    await expect(student.getByText('Tunde Adeyemi')).toBeVisible();
});

test('a student reports an outdated scholarship and an admin checks it', async ({
    app,
    as,
    page: visitor,
}) => {
    app.artisan(
        'tinker',
        "--execute=DB::table('scholarships')->where('slug', 'chevening-scholarships')->update(['checked_at' => now()->subDays(61)]);",
    );
    const warning = 'Confirm details on the official site';
    const student = await as('student');
    const admin = await as('admin');

    await visitor.goto('/');
    await expect(visitor.getByText(/^Checked \d/).first()).toBeVisible();

    await student.goto('/scholarships?q=chevening');
    await expect(student.getByRole('article')).toContainText(warning);
    await student.getByRole('link', { name: 'View scholarship' }).click();
    await expect(
        student.getByText(/Details may have changed since then/),
    ).toBeVisible();
    await expect(
        student.getByRole('link', { name: 'Apply on the official site' }),
    ).toHaveAttribute('href', 'https://www.chevening.org/scholarships/');
    await student.getByRole('button', { name: 'Something’s wrong' }).click();
    const dialog = student.getByRole('dialog');
    await expect(dialog.getByRole('combobox')).toHaveValue('misinformation');
    await dialog.getByRole('textbox').fill('The deadline moved to 3 March.');
    await dialog.getByRole('button', { name: /send|submit|report/i }).click();
    await expect(dialog).toBeHidden();

    await admin.goto('/admin-dashboard');
    await admin.getByRole('link', { name: /Scholarships to check/ }).click();
    const row = admin.getByRole('row', { name: /Chevening/ });
    await expect(row).toContainText('1 open report');
    await expect(row).toContainText('Last checked more than 60 days ago.');
    await row.getByRole('link', { name: 'Edit' }).click();
    await admin.getByRole('button', { name: 'Mark as checked' }).click();
    await expectToast(admin, 'Marked as checked today.');

    await student.reload();
    await expect(
        student.getByText(/We compared this listing with the official site/),
    ).toBeVisible();
});
