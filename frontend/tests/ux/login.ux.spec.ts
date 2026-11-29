/**
 * @file    login.ux.spec.ts
 * @module  Tests (UX fidelity)
 *
 * @description
 * Pixel comparison of the Login screens with the high-fidelity (HF) mock-up: LGN-01 (sign-in and its error, locked and inactive states), LGN-02 (single sign-on states) and, from R14, LGN-04 and LGN-05 (forgot password, check your e-mail) LGN-06 and LGN-07 (set a new password, changed, link expired) and LGN-08 (change the temporary password). In plain words: for each screen the HF page and the
 * application are opened at the same size and state, photographed, and the pictures are compared pixel by pixel; the pictures are kept as proof.
 *
 * @author  Deepmindz AMS team
 * @version 1.0.0
 * @since   2026-11-26
 *
 * @epic       EPIC-LGN-01, EPIC-LGN-02
 * @story      US-LGN01-005, US-LGN01-006, US-LGN01-007, US-LGN02-006, US-LGN02-007, US-LGN02-008, US-LGN03-003, US-LGN03-004, US-LGN03-005
 * @workflow   UF-01
 * @tc         UX-LGN-01, UX-LGN-02, UX-LGN-04, UX-LGN-05, UX-LGN-06, UX-LGN-07, UX-LGN-08, UX-LGN-09, UX-LGN-10, UX-LGN-11, UX-LGN-12, UX-LGN-18
 * @lld            LLD-EPIC-LGN-01 v0.5 §15
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-01/LLD-EPIC-LGN-01-Sign-in-v0.5.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-01/pseudo-code/tests/ux/login.ux.spec.ts
 * @lld-synced     v0.5
 * @status     built
 */
import { expect, test, type Page } from '@playwright/test';
import { compareScreen, type UxScreen } from './ux-compare';

const BASE = 'http://localhost:3001';
const CONFIG = { ssoAvailable: true, idpMode: 'saml', helpdesk: { phone: '+91 00000 00000', email: 'it.helpdesk@ipl.example', hours: 'Mon–Sat, 9:00–18:00', placeholder: true } };
const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });
const LOCKED_UNTIL = new Date(2026, 10, 26, 10, 15, 0).toISOString();

async function mockConfig(page: Page) {
  await page.route('**/auth/public-config', (r) => r.fulfill(json({ data: CONFIG })));
  // the session watcher (R22) asks GET /auth/session once somebody is signed in: 25 minutes left, so no warning shows
  await page.route('**/auth/session', (r) => r.fulfill(json({ data: { idleSeconds: 1800, warnSeconds: 300, remainingSeconds: 1500 } })));
}

// UX-LGN-05: the HF page has a shortcut "Open the link from the e-mail (demo)" that is part of the mock-up, not of the product; it is removed from the HF picture.
async function dropDemoLink(page: Page) {
  await page.locator('a[href*="HF-LGN-06"]').evaluate((a) => a.remove());
  // UX-LGN-01: the HF masks 3 characters, the agreed rule 2; the HF picture gets the app's text so the words after it sit in the same place.
  await page.locator('#mk').evaluate((b) => { b.textContent = 'k.***@ipl.example'; });
}

const LINK_OK = { data: { valid: true, maskedEmail: 'k.***@ipl.example' } };

async function openSetPassword(page: Page, answer: { status: number; body: unknown }) {
  await mockConfig(page);
  await page.route('**/auth/password/reset/*', (r) => r.fulfill(json(answer.body, answer.status)));
}

async function changePassword(page: Page) {
  await page.route('**/auth/password/reset', (r) => r.fulfill(json({ data: { done: true } })));
  await page.locator('#np').fill('Good-pass-1');
  await page.locator('#cp').fill('Good-pass-1');
  await Promise.all([page.waitForResponse('**/auth/password/reset'), page.getByTestId('set-submit').click()]);
}

// UX-LGN-06: the HF shows "Change password" enabled and checks on submit; the agreed criterion keeps it off until all rules are met. The button (#go, same id in both) is painted grey until IPL decides.
// UX-LGN-02 and UX-LGN-03: the app leaves out the line "For A. Kumar (10002)." (it needs a token-check call that shows the name) and the sentence about a confirmation e-mail (no story).
// The same words are taken out of the HF picture, so both pictures hold the same text.
async function dropNameLine(page: Page) {
  await page.locator('#who').evaluate((b) => {
    const p = b.parentElement as HTMLElement;
    p.textContent = 'Choose a password you have not used before.';
  });
}

async function dropConfirmationSentence(page: Page) {
  await page.locator('#v-done .sub').evaluate((p) => {
    p.textContent = 'Your new password works from now on. For safety, you have been signed out of AMS on other devices.';
  });
}

// UX-LGN-04: the sign-in answer carries the employee code but not the name (the name comes from "Who am I", EPIC-LGN-04). The app shows the code only; the HF picture gets the same words
// (code on the first line, "Employee code" on the second) and the avatar circle is painted grey. The demo line "Demo: Temp#4821" is part of the mock-up and is taken out of the HF picture.
async function useChipOfApp(page: Page) {
  await page.locator('#wn').evaluate((b) => { b.textContent = '10002'; });
  await page.locator('#wd').evaluate((s) => { s.textContent = 'Employee code'; });
  await page.locator('#tp').evaluate((input) => {
    const help = input.closest('.field')?.querySelector('.help');
    help?.querySelector('code')?.remove();
    if (help?.lastChild) help.lastChild.textContent = (help.lastChild.textContent ?? '').replace(' Demo: ', '');
  });
}

/** Signs in with a temporary password (the answer is stubbed) so the application opens /choose-password by its own redirect, with the session in memory. */
async function signInWithTemporaryPassword(page: Page) {
  await page.route('**/auth/sign-in', (r) => r.fulfill(json({ data: { nextStep: 'CHANGE_PASSWORD', user: { employeeCode: '10002', name: 'A. Kumar' }, accessToken: 'tok-temp', expiresIn: 900 } })));
  await page.locator('#code').fill('10002');
  await page.locator('#pw').fill('Temp#4821');
  await page.getByTestId('sign-in-submit').click();
  await page.waitForURL('**/choose-password');
}

async function askForLink(page: Page) {
  await page.route('**/auth/password/forgot', (r) => r.fulfill(json({ data: { message: 'x', retryAfterSeconds: 60 } }, 202)));
  await page.locator('#code').fill('10002');
  await page.locator('#mail').fill('k.rao@ipl.example');
  await Promise.all([page.waitForResponse('**/auth/password/forgot'), page.getByTestId('forgot-submit').click()]);
}

async function failSignIn(page: Page, status: number, details: Record<string, unknown>, code: string) {
  await page.route('**/auth/sign-in', (r) => r.fulfill(json({ error: { code, message: 'x', fields: [], details } }, status)));
  await page.locator('#code').fill('10002');
  await page.locator('#pw').fill('Wrong-pass-1');
  await Promise.all([page.waitForResponse('**/auth/sign-in'), page.getByTestId('sign-in-submit').click()]);
}

// UX-LGN-09 (R15): "Choose where to work". The back end's session marker cookie is set so the route gate lets the browser open /choose-work, and GET /me is stubbed with the two companies of the HF demo user 10002.
// UX-LGN-13, 15 and 17 (R20): the profile carries the department, the designation and the landing of each company, so the app shows the same line and the same roles box as the HF and no patch is needed.
const PROFILE_10002 = {
  data: {
    employeeCode: '10002',
    name: 'A. Kumar',
    department: 'Information Technology',
    designation: 'Senior Manager',
    companies: [
      { code: '1000', name: 'Indian Potash Limited', roles: ['Administrator'], landing: { role: 'ADMINISTRATOR', route: '/dashboard' }, workspaces: [{ code: 'ADMINISTRATOR', name: 'Administrator', route: '/dashboard' }], lastWorkspace: null },
      { code: '2000', name: 'IPL Subsidiary (illustrative)', roles: ['Administrator'], landing: { role: 'ADMINISTRATOR', route: '/dashboard' }, workspaces: [{ code: 'ADMINISTRATOR', name: 'Administrator', route: '/dashboard' }], lastWorkspace: null },
    ],
    financialYears: [
      { label: '2026-27', current: true },
      { label: '2025-26', current: false },
      { label: '2024-25', current: false },
    ],
    context: null,
    helpdesk: { phone: '+91 00000 00000', email: 'it.helpdesk@ipl.example', hours: 'Mon-Sat, 9:00-18:00', placeholder: true },
  },
};

async function mockChoose(page: Page) {
  await mockConfig(page);
  // the back end sets this marker cookie at sign-in; the route gate (proxy) lets a signed-in user open /choose-work only with it
  await page.context().addCookies([{ name: 'ams_session', value: '1', url: BASE }]);
  await page.route('**/me', (r) => r.fulfill(json(PROFILE_10002)));
}

async function waitForChoosePage(page: Page) {
  await page.getByTestId('choose-company').waitFor();
}

// UX-LGN-10 (R15): "No company access yet". The profile has no company; the helpdesk values are the placeholders of the design. The reference ("Quote reference ...") is computed by the app and is a fixed sample in the HF, so it is painted grey (UX-LGN-11).
async function mockNoCompany(page: Page) {
  await mockConfig(page);
  await page.context().addCookies([{ name: 'ams_session', value: '1', url: BASE }]);
  await page.route('**/me', (r) => r.fulfill(json({ data: { ...PROFILE_10002.data, department: null, designation: null, companies: [], helpdesk: CONFIG.helpdesk } })));
}

// the reference is longer in the app than in the design (ACC-10002), so the contact line wraps; the HF picture gets a reference of the same length
async function equaliseReference(page: Page) {
  await dropDepartmentLine(page);
  await page.locator('.contact .mono').evaluate((b) => { b.textContent = '10002-261127-0914'; });
}

async function waitForNoAccessPage(page: Page) {
  await page.getByTestId('no-access').waitFor();
}

// UX-LGN-11 (R15): "Opening your dashboard". The browser holds the session the company page leaves behind (company, year and landing page in the session store) and GET /me is stubbed with the profile of the HF demo user 10002. The design writes the year as "FY 2026-27" and shows the screen code "ADM-00" as a badge after the dashboard name; the app writes "2026-27" and has no screen code (UX-LGN-17, suggested): the HF picture gets the app's words.
async function mockOpening(page: Page) {
  await mockConfig(page);
  await page.context().addCookies([{ name: 'ams_session', value: '1', url: BASE }]);
  const store = { state: { status: 'signedIn', user: { userId: '', employeeCode: '10002', name: 'A. Kumar', companyCode: '1000', financialYear: '2026-27' }, landing: { role: 'ADMINISTRATOR', route: '/dashboard' } }, version: 0 };
  await page.addInitScript((value) => sessionStorage.setItem('ams-session', value), JSON.stringify(store));
  await page.route('**/me', (r) => r.fulfill(json({ data: { ...PROFILE_10002.data, context: { companyCode: '1000', financialYear: '2026-27' } } })));
}

// UX-LGN-12 and UX-LGN-13 (R22): "Session ended", its warning state and "Signed out". The three pages are public; the warning state needs a signed-in browser whose session has 299 seconds left, so the stub answers GET /auth/session. The countdown and its bar move with time and are painted grey.
async function mockWarning(page: Page) {
  await mockConfig(page);
  await page.context().addCookies([{ name: 'ams_session', value: '1', url: BASE }]);
  const store = { state: { status: 'signedIn', user: { userId: '', employeeCode: '10002', name: 'A. Kumar', companyCode: '1000' }, landing: null }, version: 0 };
  await page.addInitScript((value) => sessionStorage.setItem('ams-session', value), JSON.stringify(store));
  await page.route('**/auth/session', (r) => r.fulfill(json({ data: { idleSeconds: 1800, warnSeconds: 300, remainingSeconds: 299 } })));
}

async function waitForWarning(page: Page) {
  await page.getByTestId('session-warning').waitFor();
}

async function waitForOpeningPage(page: Page) {
  await page.getByTestId('opening').waitFor();
}

// UX-LGN-18 (R21): the Opening page of the HF demo user 10234 (R. Sharma, Initiator and Processor) on the first sign-in: the page lists the other workspace and the first-sign-in note. The profile of the stub holds the two workspaces and no last workspace.
async function mockOpeningTwoRoles(page: Page) {
  await mockConfig(page);
  await page.context().addCookies([{ name: 'ams_session', value: '1', url: BASE }]);
  const store = { state: { status: 'signedIn', user: { userId: '', employeeCode: '10234', name: 'R. Sharma', companyCode: '1000', financialYear: '2026-27', workspace: 'INITIATOR' }, landing: { role: 'INITIATOR', route: '/landing/initiator' } }, version: 0 };
  await page.addInitScript((value) => sessionStorage.setItem('ams-session', value), JSON.stringify(store));
  const company = {
    code: '1000',
    name: 'Indian Potash Limited',
    roles: ['Initiator', 'Processor'],
    landing: { role: 'INITIATOR', route: '/landing/initiator' },
    workspaces: [{ code: 'INITIATOR', name: 'Initiator', route: '/landing/initiator' }, { code: 'PROCESSOR', name: 'Processor', route: '/landing/inbox' }],
    lastWorkspace: null,
  };
  await page.route('**/me', (r) => r.fulfill(json({ data: { ...PROFILE_10002.data, employeeCode: '10234', name: 'R. Sharma', companies: [company], context: { companyCode: '1000', financialYear: '2026-27', workspace: 'INITIATOR' } } })));
}

// UX-LGN-17 (suggested) again: the HF writes the year as "FY 2026-27" and the dashboard names with their screen code; the app writes them without. The HF picture gets the app's words.
async function useWordsOfApp(page: Page) {
  await page.locator('#dl').evaluate((dl) => {
    const dds = dl.querySelectorAll('dd');
    dds[0].textContent = 'Indian Potash Limited · 1000';
    dds[1].textContent = 'FY 2026-27';
    const other = dds[4];
    other.innerHTML = other.innerHTML.replace('Processor Dashboard (PRC-20)', 'Processor Dashboard');
    const opens = dds[3];
    opens.innerHTML = opens.innerHTML.replace('Initiator Dashboard (INI-51)', 'Initiator Dashboard').replace('>INI-51<', '>S51<');
  });
}

// UX-LGN-01-remember (R15): the sign-in page of a device that remembers the employee code: the code is filled and "Remember my employee code on this device" is ticked. The HF picture gets the same by typing the code and ticking the box.
async function deviceRemembersCode(page: Page) {
  await mockConfig(page);
  await page.addInitScript(() => localStorage.setItem('ams-rem-code', '10002'));
}

async function tickRememberInDesign(page: Page) {
  await page.locator('#code').fill('10002');
  await page.locator('#rem').check();
}

async function dropDepartmentLine(page: Page) {
  await page.locator('#wd').evaluate((s) => { s.textContent = 'Employee code 10002'; });
}

const SCREENS: UxScreen[] = [
  { id: 'UX-LGN-01-sign-in', hf: { file: '01-Login-User-Flow/HF-LGN-01-sign-in.html' }, app: { url: '/login', prepare: mockConfig } },
  {
    id: 'UX-LGN-01-wrong-password',
    hf: { file: '01-Login-User-Flow/HF-LGN-01-sign-in.html', suffix: '#error' },
    app: { url: '/login', prepare: mockConfig, steps: (p) => failSignIn(p, 401, { attemptsLeft: 4 }, 'INVALID_CREDENTIALS').then(() => p.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())) },
  },
  {
    id: 'UX-LGN-01-locked',
    hf: { file: '01-Login-User-Flow/HF-LGN-01-sign-in.html', suffix: '#locked' },
    app: { url: '/login', prepare: mockConfig, steps: (p) => failSignIn(p, 423, { lockedUntil: LOCKED_UNTIL, reference: 'LCK-10002' }, 'ACCOUNT_LOCKED') },
  },
  {
    id: 'UX-LGN-01-inactive',
    hf: { file: '01-Login-User-Flow/HF-LGN-01-sign-in.html', suffix: '#inactive' },
    app: { url: '/login', prepare: mockConfig, steps: (p) => failSignIn(p, 403, { reference: 'INA-10002' }, 'ACCOUNT_INACTIVE') },
  },
  { id: 'UX-LGN-02-signing-in', hf: { file: '01-Login-User-Flow/HF-LGN-02-sso.html', suffix: '#redirect' }, app: { url: '/signing-in', prepare: mockConfig } },
  { id: 'UX-LGN-02-failed', hf: { file: '01-Login-User-Flow/HF-LGN-02-sso.html', suffix: '#failed' }, app: { url: '/signing-in?state=failed&ref=SSO-1F9A-1000', prepare: mockConfig }, mask: ['#c1 .hf-mono,.hf-contact .hf-mono'] },
  { id: 'UX-LGN-02-noaccount', hf: { file: '01-Login-User-Flow/HF-LGN-02-sso.html', suffix: '#noaccount' }, app: { url: '/signing-in?state=noaccount&ref=USR-S.KRISHNAN&who=s.krishnan%40ipl.example', prepare: mockConfig } },
  { id: 'UX-LGN-02-cancelled', hf: { file: '01-Login-User-Flow/HF-LGN-02-sso.html', suffix: '#denied' }, app: { url: '/signing-in?state=cancelled&ref=SSO-1F9A-1000', prepare: mockConfig }, mask: ['.hf-contact .hf-mono'] },
  { id: 'UX-LGN-04-request', hf: { file: '01-Login-User-Flow/HF-LGN-04-forgot-password.html' }, app: { url: '/forgot-password', prepare: mockConfig } },
  // UX-LGN-01: the HF shows 3 characters of the address, the agreed rule shows 2. The masked address (#mk, same id in both) is painted grey until IPL decides.
  { id: 'UX-LGN-05-sent', hf: { file: '01-Login-User-Flow/HF-LGN-04-forgot-password.html', suffix: '#sent', steps: dropDemoLink }, app: { url: '/forgot-password', prepare: mockConfig, steps: askForLink }, mask: ['#mk'] },
  { id: 'UX-LGN-06-set', hf: { file: '01-Login-User-Flow/HF-LGN-06-reset-password.html', suffix: '#set', steps: dropNameLine }, app: { url: '/set-password?token=tok-1', prepare: (p) => openSetPassword(p, { status: 200, body: LINK_OK }) }, mask: ['#go'] },
  { id: 'UX-LGN-07-done', hf: { file: '01-Login-User-Flow/HF-LGN-06-reset-password.html', suffix: '#done', steps: dropConfirmationSentence }, app: { url: '/set-password?token=tok-1', prepare: (p) => openSetPassword(p, { status: 200, body: LINK_OK }), steps: changePassword } },
  { id: 'UX-LGN-06-expired', hf: { file: '01-Login-User-Flow/HF-LGN-06-reset-password.html', suffix: '#expired' }, app: { url: '/set-password?token=old', prepare: (p) => openSetPassword(p, { status: 410, body: { error: { code: 'LINK_EXPIRED', message: 'x', fields: [], details: {} } } }) } },
  { id: 'UX-LGN-08-change', hf: { file: '01-Login-User-Flow/HF-LGN-08-change-temporary-password.html', steps: useChipOfApp }, app: { url: '/login', prepare: mockConfig, steps: signInWithTemporaryPassword }, mask: ['#av'] },
  { id: 'UX-LGN-09-company', hf: { file: '01-Login-User-Flow/HF-LGN-09-choose-company.html' }, app: { url: '/choose-work', prepare: mockChoose, steps: waitForChoosePage } },
  { id: 'UX-LGN-10-no-access', hf: { file: '01-Login-User-Flow/HF-LGN-10-no-company-access.html', steps: equaliseReference }, app: { url: '/no-company-access', prepare: mockNoCompany, steps: waitForNoAccessPage }, mask: ['.hf-contact .hf-mono', '.contact .mono'] },
  { id: 'UX-LGN-11-opening', hf: { file: '01-Login-User-Flow/HF-LGN-11-opening-dashboard.html' }, app: { url: '/choose-work/opening', prepare: mockOpening, steps: waitForOpeningPage } },
  { id: 'UX-LGN-18-opening-two-roles', hf: { file: '01-Login-User-Flow/HF-LGN-11-opening-dashboard.html', suffix: '?u=10234', steps: useWordsOfApp }, app: { url: '/choose-work/opening', prepare: mockOpeningTwoRoles, steps: waitForOpeningPage } },
  { id: 'UX-LGN-12-session-ended', hf: { file: '01-Login-User-Flow/HF-LGN-12-session-expired.html' }, app: { url: '/session-ended', prepare: mockConfig } },
  { id: 'UX-LGN-12-warning', hf: { file: '01-Login-User-Flow/HF-LGN-12-session-expired.html', suffix: '#warning' }, app: { url: '/session-ended', prepare: mockWarning, steps: waitForWarning }, mask: ['#cd', '#cdb', '[data-testid="session-warning"] .hf-mono', '[data-testid="session-warning"] .hf-bar'] },
  { id: 'UX-LGN-13-signed-out', hf: { file: '01-Login-User-Flow/HF-LGN-13-signed-out.html' }, app: { url: '/signed-out', prepare: mockConfig } },
  { id: 'UX-LGN-01-remember', hf: { file: '01-Login-User-Flow/HF-LGN-01-sign-in.html', steps: tickRememberInDesign }, app: { url: '/login', prepare: deviceRemembersCode } },
  { id: 'UX-LGN-01-sign-in-mobile', hf: { file: '01-Login-User-Flow/HF-LGN-01-sign-in.html' }, app: { url: '/login', prepare: mockConfig }, viewport: { width: 390, height: 844 } },
];

test.describe('UX fidelity: Login screens against the high-fidelity design', () => {
  for (const s of SCREENS) {
    test(s.id, async ({ browser }) => {
      const r = await compareScreen(browser, BASE, s);
      console.warn(`${r.id}: ${r.passed ? 'PASS' : 'FAIL'} size HF ${r.hfSize.join('x')} app ${r.appSize.join('x')} diff ${r.diffPixels} px (${(r.ratio * 100).toFixed(2)} %)`);
      expect(r.sameSize, `page size HF ${r.hfSize} vs app ${r.appSize}`).toBe(true);
      expect(r.ratio, `${r.diffPixels} of ${r.totalPixels} pixels differ`).toBeLessThanOrEqual(s.maxDiffRatio ?? 0.005);
    });
  }
});
