import { chromium, Browser, Page } from 'playwright';

export interface RTIFormData {
    authority: string;
    state: string;
    department: string;
    subject: string;
    rti_text: string;
    documents_requested: string[];
    location_description: string;
    time_period: string;
}

export interface BotResult {
    success: boolean;
    registrationNumber?: string;
    error?: string;
    step: string;
    screenshot?: string;
}

// Proxy applicant identity — protects user identity
const PROXY_APPLICANT = {
    name: 'Pardarshi Transparency Desk',
    gender: 'Male',
    address: 'RTI Desk, Digital Transparency Network, New Delhi',
    pincode: '110001',
    email: 'rti@pardarshi.org',
    phone: '9999999999',
    citizenship: 'Indian',
    isBPL: false,
};

const RTI_PORTAL_URL = 'https://rtionline.gov.in/request/request.php';

/**
 * Automated RTI Filing Bot using Playwright.
 *
 * This bot navigates the RTI Online portal (rtionline.gov.in),
 * fills all form fields using structured RTI data from the AI pipeline,
 * and pauses at the CAPTCHA step for human intervention.
 *
 * The bot uses a proxy applicant identity to protect the user's privacy.
 */
export async function submitRTI(formData: RTIFormData): Promise<BotResult> {
    let browser: Browser | null = null;

    try {
        // Launch visible browser (headful) so user can solve CAPTCHA
        browser = await chromium.launch({
            headless: false,
            slowMo: 300, // Slow down to mimic human behavior
        });

        const context = await browser.newContext({
            viewport: { width: 1366, height: 768 },
            userAgent:
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        });

        const page = await context.newPage();

        // ── STEP 1: Navigate to RTI Portal ──────────────────────
        console.log('[BOT] Step 1: Navigating to RTI Online portal...');
        await page.goto(RTI_PORTAL_URL, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(2000);

        // ── STEP 2: Accept guidelines if shown ────────────────────
        console.log('[BOT] Step 2: Accepting portal guidelines...');
        try {
            const checkbox = page.locator('input[type="checkbox"]').first();
            if (await checkbox.isVisible({ timeout: 3000 })) {
                await checkbox.check();
            }
            const submitBtn = page.locator('input[type="submit"], button[type="submit"]').first();
            if (await submitBtn.isVisible({ timeout: 2000 })) {
                await submitBtn.click();
                await page.waitForTimeout(2000);
            }
        } catch {
            console.log('[BOT] No initial guidelines page, continuing...');
        }

        // ── STEP 3: Fill Public Authority ──────────────────────────
        console.log('[BOT] Step 3: Selecting public authority...');
        try {
            // Select Ministry/Authority from dropdown
            const ministrySelect = page.locator('select[name="m_id"], select[id*="ministry"], select[id*="Ministry"]').first();
            if (await ministrySelect.isVisible({ timeout: 5000 })) {
                // Try fuzzy matching authority name to dropdown options
                const options = await ministrySelect.locator('option').allTextContents();
                const match = options.find(
                    opt => opt.toLowerCase().includes(formData.authority.toLowerCase().split(' ')[0])
                );
                if (match) {
                    await ministrySelect.selectOption({ label: match });
                    await page.waitForTimeout(1500);
                }
            }

            // Select Department sub-dropdown if available
            const deptSelect = page.locator('select[name="d_id"], select[id*="department"], select[id*="Department"]').first();
            if (await deptSelect.isVisible({ timeout: 3000 })) {
                const deptOptions = await deptSelect.locator('option').allTextContents();
                const deptMatch = deptOptions.find(
                    opt => opt.toLowerCase().includes(formData.department.toLowerCase().split(' ')[0])
                );
                if (deptMatch) {
                    await deptSelect.selectOption({ label: deptMatch });
                    await page.waitForTimeout(1000);
                }
            }
        } catch (e) {
            console.log('[BOT] Authority selection had issue, continuing...', e);
        }

        // ── STEP 4: Fill Applicant Details ────────────────────────
        console.log('[BOT] Step 4: Filling proxy applicant details...');
        try {
            await fillField(page, 'name', PROXY_APPLICANT.name);
            await fillField(page, 'address', PROXY_APPLICANT.address);
            await fillField(page, 'pincode', PROXY_APPLICANT.pincode);
            await fillField(page, 'email', PROXY_APPLICANT.email);
            await fillField(page, 'phone', PROXY_APPLICANT.phone);
            await fillField(page, 'mobile', PROXY_APPLICANT.phone);

            // Select citizenship
            const citizenSelect = page.locator('select[name*="citizen"], select[id*="citizen"]').first();
            if (await citizenSelect.isVisible({ timeout: 2000 })) {
                await citizenSelect.selectOption({ label: 'Indian' });
            }

            // Gender radio
            const genderRadio = page.locator('input[value="Male"], input[value="male"]').first();
            if (await genderRadio.isVisible({ timeout: 2000 })) {
                await genderRadio.check();
            }
        } catch (e) {
            console.log('[BOT] Some applicant fields not found, continuing...', e);
        }

        // ── STEP 5: Fill RTI Text ─────────────────────────────────
        console.log('[BOT] Step 5: Filling RTI request text...');
        try {
            const rtiTextArea = page.locator('textarea[name*="text"], textarea[name*="request"], textarea[id*="text"], textarea').first();
            if (await rtiTextArea.isVisible({ timeout: 5000 })) {
                await rtiTextArea.fill(formData.rti_text);
            }

            // Subject field if present
            const subjectField = page.locator('input[name*="subject"], input[id*="subject"]').first();
            if (await subjectField.isVisible({ timeout: 2000 })) {
                await subjectField.fill(formData.subject);
            }
        } catch (e) {
            console.log('[BOT] RTI text filling issue:', e);
        }

        // ── STEP 6: CAPTCHA — PAUSE FOR HUMAN INTERVENTION ───────
        console.log('[BOT] ══════════════════════════════════════════════');
        console.log('[BOT] CAPTCHA DETECTED — Please solve the CAPTCHA manually in the browser window.');
        console.log('[BOT] After solving CAPTCHA and completing payment, the bot will capture the result.');
        console.log('[BOT] ══════════════════════════════════════════════');

        // Wait for up to 5 minutes for human to solve CAPTCHA + payment
        // The bot watches for the confirmation page to appear
        let registrationNumber = '';
        try {
            await page.waitForURL('**/success**', { timeout: 300000 }); // 5 min timeout
            // Try to capture the registration number from the success page
            const pageContent = await page.textContent('body');
            const regMatch = pageContent?.match(/[A-Z]{5}\/[A-Z]\/\d{4}\/\d+|Registration\s*(?:No|Number|ID)[.:\s]*([A-Z0-9/\-]+)/i);
            registrationNumber = regMatch?.[1] || regMatch?.[0] || 'PENDING';
        } catch {
            // If no success page appears in 5 minutes, take a screenshot and continue
            console.log('[BOT] Timeout waiting for submission confirmation.');
            registrationNumber = 'MANUAL_REVIEW';
        }

        const screenshotBuffer = await page.screenshot();
        const screenshot = Buffer.from(screenshotBuffer).toString('base64');

        await browser.close();

        return {
            success: registrationNumber !== 'MANUAL_REVIEW',
            registrationNumber,
            step: 'Complete — Form filled and submitted',
            screenshot: `data:image/png;base64,${screenshot}`,
        };

    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('[BOT] Fatal error:', errorMessage);
        if (browser) await browser.close();

        return {
            success: false,
            error: errorMessage,
            step: 'Failed',
        };
    }
}

/** Helper: fill a form field by searching for name/id patterns */
async function fillField(page: Page, fieldHint: string, value: string) {
    const selectors = [
        `input[name*="${fieldHint}"]`,
        `input[id*="${fieldHint}"]`,
        `input[placeholder*="${fieldHint}"]`,
        `textarea[name*="${fieldHint}"]`,
    ];

    for (const sel of selectors) {
        const el = page.locator(sel).first();
        try {
            if (await el.isVisible({ timeout: 1000 })) {
                await el.fill(value);
                return;
            }
        } catch {
            continue;
        }
    }
}
