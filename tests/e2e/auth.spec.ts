import { createHmac } from 'node:crypto';
import type { Page } from '@playwright/test';
import {
    expect,
    expectToast,
    logIn,
    logOut,
    people,
    test,
} from './support/test';

const password = 'correct-horse-9';

/** The six digits an authenticator app would show. */
function authenticatorCode(secret: string, step = 0): string {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const bits = Array.from(secret)
        .map((letter) => alphabet.indexOf(letter).toString(2).padStart(5, '0'))
        .join('');
    const key = Buffer.from(
        (bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)),
    );
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000) + step));
    const hash = createHmac('sha1', key).update(counter).digest();
    const offset = hash[19] & 15;

    return String(
        (hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000,
    ).padStart(6, '0');
}

async function openSecurity(page: Page): Promise<void> {
    await page.goto('/settings/security');
    await page.getByLabel('Password', { exact: true }).fill('password');
    await page.getByRole('button', { name: 'Confirm password' }).click();
    await page.waitForURL('/settings/security');
}

test('a visitor signs up, verifies their email and reaches the dashboard', async ({
    page,
    app,
}) => {
    await page.goto('/');
    await page
        .getByRole('link', { name: /sign up|get started|create/i })
        .first()
        .click();
    await page.waitForURL('/register');

    await page.getByLabel('Full name').fill('Zainab Bello');
    await page.getByLabel('Email address').fill('Zainab@Example.com');
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByLabel('Confirm password').fill('something-else');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText(/confirmation does not match/i)).toBeVisible();

    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByLabel('Confirm password').fill(password);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.waitForURL('/email/verify');
    await expect(page.getByText('zainab@example.com')).toBeVisible();

    // Nothing else opens until the address is verified.
    await page.goto('/applications');
    await expect(page).toHaveURL(/\/email\/verify$/);

    await page.goto(await app.emailedLink('/email/verify/'));
    // Back to the page they asked for before verifying.
    await expect(page).toHaveURL(/\/applications/);
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
        'Zainab',
    );

    // Every page has to make sense to someone with no data at all.
    for (const path of [
        '/applications',
        '/scholarships?saved=1',
        '/profile',
        '/cv-sop-builder',
        '/mentorships',
        '/messages',
        '/notifications',
        '/teams',
    ]) {
        await page.goto(path);
        await expect(page.locator('h1').first()).toBeAttached();
    }
});

test('an address that is already registered is refused', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Full name').fill('Someone Else');
    await page.getByLabel('Email address').fill('STUDENT@scholarly.test');
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByLabel('Confirm password').fill(password);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText(/already been taken/i)).toBeVisible();
});

for (const [person, home] of [
    ['student', '/dashboard'],
    ['mentor', '/mentor-dashboard'],
    ['admin', '/admin-dashboard'],
] as const) {
    test(`the ${person} lands on their own home after logging in`, async ({
        page,
    }) => {
        await logIn(page, people[person], 'wrong-password');
        await expect(page.getByText(/do not match our records/i)).toBeVisible();

        await logIn(page, people[person]);
        await page.waitForURL(home);

        // Someone signed in has no use for the login page.
        await page.goto('/login');
        await expect(page).toHaveURL(new RegExp(`${home}$`));
    });
}

test('a guest is sent back to the page they wanted after logging in', async ({
    page,
}) => {
    await page.goto('/scholarships/chevening-scholarships');
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel('Email address').fill(people.student);
    await page.getByLabel('Password', { exact: true }).fill('password');
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
    await page.waitForURL('/scholarships/chevening-scholarships');
});

test('after logging out the back button does not reveal the account', async ({
    page,
}) => {
    await logIn(page, people.student);
    await page.waitForURL('/dashboard');
    await page.goto('/profile');
    await logOut(page);

    await page.goBack();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('Amina')).toHaveCount(0);
});

test('a forgotten password can be reset from the email', async ({
    page,
    app,
}) => {
    await page.goto('/login');
    await page.getByRole('link', { name: /forgot/i }).click();
    await page.waitForURL('/forgot-password');
    await page.getByLabel('Email address').fill(people.student);
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await expect(page.getByText(/reset link is on its way/)).toBeVisible();

    await page.goto(await app.emailedLink('/reset-password/'));
    await page.getByLabel(/^(New p|P)assword$/).fill(password);
    await page.getByLabel(/^Confirm/).fill(password);
    await page.getByRole('button', { name: 'Reset password' }).click();
    await page.waitForURL('/login');

    await logIn(page, people.student, 'password');
    await expect(page.getByText(/do not match our records/i)).toBeVisible();
    await logIn(page, people.student, password);
    await page.waitForURL('/dashboard');
});

test('an unknown address gets the same answer and no email', async ({
    page,
    app,
}) => {
    await page.goto('/forgot-password');
    await page.getByLabel('Email address').fill('nobody@example.com');
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await expect(page.getByText(/reset link is on its way/)).toBeVisible();

    // Email goes out just after the page has answered, so wait for a real one.
    await page.goto('/forgot-password');
    await page.getByLabel('Email address').fill(people.student);
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await app.emailedLink('/reset-password/');
    expect(app.hasEmailTo(people.student)).toBe(true);
    expect(app.hasEmailTo('nobody@example.com')).toBe(false);
});

test('repeated wrong passwords lock the form for a while', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill('guess@example.com');

    for (let attempt = 0; attempt < 6; attempt++) {
        await page
            .getByLabel('Password', { exact: true })
            .fill(`guess-${attempt}`);
        const answer = page.waitForResponse(
            (response) => response.request().method() === 'POST',
        );
        await page.getByRole('button', { name: 'Log in', exact: true }).click();
        await answer;
        await expect(
            page.getByRole('button', { name: 'Log in', exact: true }),
        ).toBeEnabled();
    }

    await expect(page.getByText(/seconds/)).toBeVisible();
});

test('two-factor codes and recovery codes guard the account', async ({
    page,
}) => {
    await logIn(page, people.student);
    await page.waitForURL('/dashboard');
    await openSecurity(page);

    await page.getByRole('button', { name: 'Turn on' }).click();
    const setupKey = page.getByLabel('Setup key', { exact: true });
    await expect(setupKey).toHaveValue(/^[A-Z2-7]{16,}$/);
    const secret = await setupKey.inputValue();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.locator('[name=code]').fill('000000');
    await page.getByRole('button', { name: 'Confirm', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText(/invalid/i);
    await page.locator('[name=code]').fill(authenticatorCode(secret));
    await page.getByRole('button', { name: 'Confirm', exact: true }).click();
    await expect(page.getByText('It’s on.')).toBeVisible();

    await page.getByRole('button', { name: 'View recovery codes' }).click();
    const recoveryCode = await page
        .getByLabel('Recovery codes', { exact: true })
        .getByRole('listitem')
        .first()
        .innerText();
    await logOut(page);

    await logIn(page, people.student);
    await page.waitForURL('/two-factor-challenge');
    // A code works only once, so this takes the one that comes next.
    await page.locator('[name=code]').fill(authenticatorCode(secret, 1));
    await page.waitForURL('/dashboard');
    await logOut(page);

    await logIn(page, people.student);
    await page.waitForURL('/two-factor-challenge');
    await page.getByRole('button', { name: 'Use a recovery code' }).click();
    await page.locator('[name=recovery_code]').fill(recoveryCode);
    await page.getByRole('button', { name: 'Log in' }).click();
    await page.waitForURL('/dashboard');
});

test('a passkey can be added and used to log in', async ({ page }) => {
    const browser = await page.context().newCDPSession(page);
    await browser.send('WebAuthn.enable');
    await browser.send('WebAuthn.addVirtualAuthenticator', {
        options: {
            protocol: 'ctap2',
            transport: 'internal',
            hasResidentKey: true,
            hasUserVerification: true,
            isUserVerified: true,
            automaticPresenceSimulation: true,
        },
    });

    await logIn(page, people.student);
    await page.waitForURL('/dashboard');
    await openSecurity(page);
    await page.getByRole('button', { name: 'Add passkey' }).click();
    await page.getByRole('button', { name: 'Save passkey' }).click();
    await expect(page.getByText(/^Added /)).toBeVisible();
    await logOut(page);

    await page.goto('/login');
    await page.getByRole('button', { name: 'Log in with a passkey' }).click();
    await page.waitForURL('/dashboard');
});

test('changing the password logs out other browsers', async ({ as }) => {
    const laptop = await as('student');
    const library = await as('student');

    await openSecurity(laptop);
    await laptop.getByLabel('Current password').fill('password');
    await laptop.getByLabel('New password', { exact: true }).fill(password);
    await laptop.getByLabel(/^Confirm/).fill(password);
    await laptop
        .getByRole('button', { name: /save|update|change/i })
        .first()
        .click();
    await expectToast(laptop, 'Password updated.');

    await library.goto('/applications');
    await expect(library).toHaveURL(/\/login$/);
    await laptop.goto('/applications');
    await expect(laptop).toHaveURL(/\/applications$/);
});

test('a changed email address has to be verified again', async ({
    page,
    app,
}) => {
    await logIn(page, people.student);
    await page.waitForURL('/dashboard');
    await page.goto('/settings/profile');
    await page.getByLabel(/Email/).fill('amina.new@example.com');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expectToast(page, /verify your new email/);

    await page.goto('/applications');
    await expect(page).toHaveURL(/\/email\/verify$/);
    await page.goto(await app.emailedLink('/email/verify/'));
    await page.goto('/applications');
    await expect(page).toHaveURL(/\/applications$/);
});

test('someone can delete their own account', async ({ page }) => {
    await logIn(page, people.student);
    await page.waitForURL('/dashboard');
    await page.goto('/settings/profile');
    await page.locator('[data-test=delete-user-button]').click();
    await page.getByRole('dialog').locator('[name=password]').fill('wrong');
    await page.locator('[data-test=confirm-delete-user-button]').click();
    await expect(page.getByText(/password is incorrect/i)).toBeVisible();
    await page.getByRole('dialog').locator('[name=password]').fill('password');
    await page.locator('[data-test=confirm-delete-user-button]').click();
    await page.waitForURL('/');

    await logIn(page, people.student);
    await expect(page.getByText(/do not match our records/i)).toBeVisible();
});
