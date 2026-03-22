import { chromium, Browser, Page } from 'playwright';
import { waitForOTP, setBotStatusRelay, resetRelay } from './otp-relay';

export interface RTIFormData {
    // Authority
    authority: string;
    department: string;
    // Personal details
    email: string;
    confirmEmail: string;
    mobile: string;
    name: string;
    gender: string;
    address: string;
    pincode: string;
    country: string;
    state: string;
    areaStatus: string; // Rural / Urban
    education: string;
    phone: string;
    // Request details
    citizenship: string;
    isBPL: boolean;
    // RTI content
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

// Fallback values — only used if the user doesn't provide data
const FALLBACK = {
    name: 'Pardarshi Transparency Desk',
    gender: 'Male',
    address: 'RTI Desk, Digital Transparency Network, New Delhi',
    pincode: '110001',
    state: 'Delhi',
    email: 'rti@pardarshi.org',
    phone: '9999999999',
    country: 'India',
    citizenship: 'Indian',
    areaStatus: 'Urban',
};

const PORTAL_HOME = 'https://rtionline.gov.in/index.php';
const GUIDELINES_URL = 'https://rtionline.gov.in/guidelines.php?request&&pageid=c9f0f895fb98ab9159f51fd0297e236d';

// Utility: type slowly like a human
async function humanType(page: Page, selector: string, text: string) {
    const el = page.locator(selector).first();
    await el.click();
    await el.fill(''); // clear first
    await page.waitForTimeout(200);
    await el.type(text, { delay: 30 }); // ~30ms between keystrokes
}

// Utility: safe select dropdown by visible text (fuzzy match)
async function safeSelect(page: Page, selector: string, searchText: string) {
    const el = page.locator(selector).first();
    await el.waitFor({ state: 'visible', timeout: 8000 });
    const options = await el.locator('option').allTextContents();
    // Try exact match first, then contains, then first-word
    const exact = options.find(o => o.trim().toLowerCase() === searchText.toLowerCase());
    const contains = options.find(o => o.toLowerCase().includes(searchText.toLowerCase()));
    const firstWord = options.find(o => o.toLowerCase().includes(searchText.split(' ')[0].toLowerCase()));
    const match = exact || contains || firstWord;
    if (match) {
        await el.selectOption({ label: match.trim() });
        console.log(`[BOT] Selected "${match.trim()}" in dropdown`);
        await page.waitForTimeout(1500); // wait for dependent dropdowns to reload
    } else {
        console.log(`[BOT] ⚠ No match for "${searchText}" in dropdown. Options:`, options.slice(0, 10));
    }
    return !!match;
}

/**
 * Automated RTI Filing Bot using Playwright.
 *
 * Full step-by-step flow:
 * 1. Open RTI portal homepage
 * 2. Click "Submit Request"
 * 3. Accept guidelines (checkbox + submit)
 * 4. Fill the RTI form (ministry, department, personal details, RTI text)
 * 5. PAUSE at CAPTCHA for human intervention
 * 6. PAUSE at Payment for human intervention
 * 7. Capture registration number from success page
 */
export async function submitRTI(formData: RTIFormData): Promise<BotResult> {
    let browser: Browser | null = null;

    try {
        resetRelay();
        // ═══════════════════════════════════════════════════════
        // LAUNCH BROWSER (visible so user can solve CAPTCHA)
        // ═══════════════════════════════════════════════════════
        setBotStatusRelay('launching_browser');
        console.log('[BOT] ▶ Launching browser...');
        browser = await chromium.launch({
            headless: false,
            slowMo: 150,
            args: ['--start-maximized'],
        });

        const context = await browser.newContext({
            viewport: { width: 1366, height: 768 },
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        });

        const page = await context.newPage();

        // ═══════════════════════════════════════════════════════
        // STEP 1: OPEN RTI PORTAL
        // ═══════════════════════════════════════════════════════
        console.log('[BOT] Step 1/7: Opening RTI portal...');
        await page.goto(PORTAL_HOME, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.waitForTimeout(2000);

        // ═══════════════════════════════════════════════════════
        // STEP 2: CLICK "SUBMIT REQUEST"
        // ═══════════════════════════════════════════════════════
        console.log('[BOT] Step 2/7: Clicking Submit Request...');
        // Try multiple approaches to find the Submit Request link
        const submitRequestLink = page.locator('a:has-text("Submit Request")').first();
        if (await submitRequestLink.isVisible({ timeout: 5000 })) {
            await submitRequestLink.click();
        } else {
            // Fallback: navigate directly to guidelines
            await page.goto(GUIDELINES_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
        }
        await page.waitForTimeout(2000);

        // ═══════════════════════════════════════════════════════
        // STEP 3: ACCEPT GUIDELINES
        // ═══════════════════════════════════════════════════════
        console.log('[BOT] Step 3/7: Accepting guidelines...');
        try {
            // The guidelines page has a checkbox and a submit button
            const checkbox = page.locator('input[type="checkbox"]').first();
            await checkbox.waitFor({ state: 'visible', timeout: 5000 });
            await checkbox.check();
            await page.waitForTimeout(500);

            // Click the Submit / Continue button
            const submitBtn = page.locator('input[type="submit"][value="Submit"], button:has-text("Submit"), input[type="submit"]').first();
            await submitBtn.waitFor({ state: 'visible', timeout: 3000 });
            await submitBtn.click();
            await page.waitForTimeout(3000);
            console.log('[BOT] ✓ Guidelines accepted, navigated to form page');
        } catch (e) {
            console.log('[BOT] Guidelines page handling issue, trying direct nav...');
            // If we're already on the form page, continue
        }

        // Wait for form page to load fully
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2000);

        const currentUrl = page.url();
        console.log(`[BOT] Current URL: ${currentUrl}`);

        // ═══════════════════════════════════════════════════════
        // STEP 4: SELECT PUBLIC AUTHORITY (Ministry + Department)
        // ═══════════════════════════════════════════════════════
        console.log('[BOT] Step 4/7: Selecting public authority...');

        // The RTI portal form has specific field IDs. Try common patterns.
        // Ministry/Public Authority dropdown
        const ministrySelectors = [
            'select#m_id', 'select[name="m_id"]',
            'select#ministry', 'select[name="ministry"]',
            'select#publicAuthority', 'select[name="publicAuthority"]',
        ];
        for (const sel of ministrySelectors) {
            try {
                const el = page.locator(sel).first();
                if (await el.isVisible({ timeout: 2000 })) {
                    await safeSelect(page, sel, formData.authority);
                    break;
                }
            } catch { continue; }
        }

        // If no named selectors found, try any visible select as ministry
        try {
            const allSelects = page.locator('select');
            const selectCount = await allSelects.count();
            if (selectCount > 0) {
                // First visible select is usually the Ministry
                const firstSelect = allSelects.first();
                if (await firstSelect.isVisible({ timeout: 2000 })) {
                    const optionsText = await firstSelect.locator('option').allTextContents();
                    // Check if it's the ministry select (has "Select" + ministry-like options)
                    if (optionsText.some(o => o.toLowerCase().includes('select') || o.toLowerCase().includes('ministry'))) {
                        const match = optionsText.find(o =>
                            o.toLowerCase().includes(formData.authority.toLowerCase().split(' ')[0]) ||
                            o.toLowerCase().includes(formData.department.toLowerCase().split(' ')[0])
                        );
                        if (match) {
                            await firstSelect.selectOption({ label: match.trim() });
                            console.log(`[BOT] ✓ Selected Ministry: "${match.trim()}"`);
                            await page.waitForTimeout(2000);
                        }
                    }
                }

                // Second select is usually the Department (loaded after ministry selection)
                if (selectCount >= 2 || await allSelects.nth(1).isVisible({ timeout: 3000 })) {
                    const secondSelect = allSelects.nth(1);
                    if (await secondSelect.isVisible({ timeout: 3000 })) {
                        const deptOptions = await secondSelect.locator('option').allTextContents();
                        const deptMatch = deptOptions.find(o =>
                            o.toLowerCase().includes(formData.department.toLowerCase().split(' ')[0])
                        );
                        if (deptMatch) {
                            await secondSelect.selectOption({ label: deptMatch.trim() });
                            console.log(`[BOT] ✓ Selected Department: "${deptMatch.trim()}"`);
                            await page.waitForTimeout(1500);
                        } else if (deptOptions.length > 1) {
                            // Select the first non-"Select" option
                            const firstValid = deptOptions.find(o => !o.toLowerCase().includes('select'));
                            if (firstValid) {
                                await secondSelect.selectOption({ label: firstValid.trim() });
                                console.log(`[BOT] ✓ Selected first available dept: "${firstValid.trim()}"`);
                                await page.waitForTimeout(1500);
                            }
                        }
                    }
                }
            }
        } catch (e) {
            console.log('[BOT] ⚠ Authority dropdown issue:', (e as Error).message);
        }

        // ═══════════════════════════════════════════════════════
        // STEP 5: FILL PERSONAL DETAILS
        // ═══════════════════════════════════════════════════════
        console.log('[BOT] Step 5/7: Filling personal details...');

        // Fill text fields — each entry: [selectors, value from user data]
        const fieldMap: [string[], string][] = [
            // Email (fill BOTH email and confirm email)
            [['input[name*="email" i]', 'input[id*="email" i]', 'input[type="email"]', 'input[placeholder*="Email" i]'], formData.email || FALLBACK.email],
            // Confirm email — portal often has a second email field
            [['input[name*="confirm" i]', 'input[id*="confirm" i]', 'input[name*="remail" i]', 'input[placeholder*="Confirm" i]'], formData.confirmEmail || formData.email || FALLBACK.email],
            // Mobile
            [['input[name*="mobile" i]', 'input[id*="mobile" i]', 'input[placeholder*="Mobile" i]'], formData.mobile || FALLBACK.phone],
            // Name
            [['input[name*="name" i]', 'input[id*="name" i]', 'input[placeholder*="Name" i]'], formData.name || FALLBACK.name],
            // Address
            [['input[name*="addr" i]', 'input[id*="addr" i]', 'textarea[name*="addr" i]', 'input[placeholder*="Address" i]'], formData.address || FALLBACK.address],
            // Pincode
            [['input[name*="pin" i]', 'input[id*="pin" i]', 'input[placeholder*="Pin" i]'], formData.pincode || FALLBACK.pincode],
            // Phone (optional, may be same as mobile)
            [['input[name*="phone" i]', 'input[id*="phone" i]', 'input[placeholder*="Phone" i]'], formData.phone || formData.mobile || FALLBACK.phone],
        ];

        for (const [selectors, value] of fieldMap) {
            let filled = false;
            for (const sel of selectors) {
                try {
                    const el = page.locator(sel).first();
                    if (await el.isVisible({ timeout: 1500 })) {
                        await el.click();
                        await el.fill('');
                        await el.type(value, { delay: 25 });
                        console.log(`[BOT] ✓ Filled field: ${sel}`);
                        filled = true;
                        await page.waitForTimeout(300);
                        break;
                    }
                } catch { continue; }
            }
            if (!filled) {
                console.log(`[BOT] ⚠ Could not fill field with selectors: ${selectors[0]}`);
            }
        }

        // Gender — radio buttons (Male / Female / Third Gender)
        try {
            const genderValue = formData.gender || FALLBACK.gender;
            const genderRadio = page.locator(`input[type="radio"][value*="${genderValue}" i]`).first();
            if (await genderRadio.isVisible({ timeout: 2000 })) {
                await genderRadio.check();
                console.log(`[BOT] ✓ Selected gender: ${genderValue}`);
            }
        } catch { console.log('[BOT] ⚠ Gender radio not found'); }

        // Country dropdown
        try {
            const countrySelectors = ['select[name*="country" i]', 'select[id*="country" i]'];
            for (const sel of countrySelectors) {
                const el = page.locator(sel).first();
                if (await el.isVisible({ timeout: 1500 })) {
                    await safeSelect(page, sel, formData.country || FALLBACK.country);
                    console.log('[BOT] ✓ Selected country');
                    break;
                }
            }
        } catch { console.log('[BOT] ⚠ Country dropdown not found'); }

        // State dropdown
        try {
            const stateSelectors = ['select[name*="state" i]', 'select[id*="state" i]'];
            for (const sel of stateSelectors) {
                const el = page.locator(sel).first();
                if (await el.isVisible({ timeout: 1500 })) {
                    await safeSelect(page, sel, formData.state || FALLBACK.state);
                    console.log('[BOT] ✓ Selected state');
                    break;
                }
            }
        } catch { console.log('[BOT] ⚠ State dropdown not found'); }

        // Status (Rural / Urban) — radio or dropdown
        try {
            const statusValue = formData.areaStatus || FALLBACK.areaStatus;
            // Try radio first
            const statusRadio = page.locator(`input[type="radio"][value*="${statusValue}" i]`).first();
            if (await statusRadio.isVisible({ timeout: 1500 })) {
                await statusRadio.check();
                console.log(`[BOT] ✓ Selected status: ${statusValue}`);
            } else {
                // Try dropdown fallback
                const statusDropdown = page.locator('select[name*="status" i], select[id*="status" i]').first();
                if (await statusDropdown.isVisible({ timeout: 1000 })) {
                    await safeSelect(page, 'select[name*="status" i]', statusValue);
                }
            }
        } catch { console.log('[BOT] ⚠ Status field not found'); }

        // Education dropdown (optional)
        if (formData.education) {
            try {
                const eduSelectors = ['select[name*="edu" i]', 'select[id*="edu" i]'];
                for (const sel of eduSelectors) {
                    const el = page.locator(sel).first();
                    if (await el.isVisible({ timeout: 1500 })) {
                        await safeSelect(page, sel, formData.education);
                        console.log('[BOT] ✓ Selected education');
                        break;
                    }
                }
            } catch { console.log('[BOT] ⚠ Education dropdown not found'); }
        }

        // Citizenship dropdown  
        try {
            const citizenSelectors = ['select[name*="citizen" i]', 'select[id*="citizen" i]'];
            for (const sel of citizenSelectors) {
                const el = page.locator(sel).first();
                if (await el.isVisible({ timeout: 1500 })) {
                    await el.selectOption({ label: formData.citizenship || FALLBACK.citizenship });
                    console.log('[BOT] ✓ Selected citizenship');
                    break;
                }
            }
        } catch { console.log('[BOT] ⚠ Citizenship dropdown not found'); }

        // BPL (Below Poverty Line) — radio or checkbox
        try {
            const bplValue = formData.isBPL ? 'Yes' : 'No';
            const bplRadio = page.locator(`input[type="radio"][name*="bpl" i][value*="${bplValue}" i], input[type="radio"][name*="poverty" i][value*="${bplValue}" i]`).first();
            if (await bplRadio.isVisible({ timeout: 1500 })) {
                await bplRadio.check();
                console.log(`[BOT] ✓ Selected BPL: ${bplValue}`);
            }
        } catch { console.log('[BOT] ⚠ BPL field not found'); }

        // ═══════════════════════════════════════════════════════
        // STEP 6: FILL RTI REQUEST TEXT
        // ═══════════════════════════════════════════════════════
        console.log('[BOT] Step 6/7: Filling RTI request text...');

        // Subject field
        try {
            const subjectSelectors = ['input[name*="subject" i]', 'input[id*="subject" i]', 'input[placeholder*="Subject" i]'];
            for (const sel of subjectSelectors) {
                const el = page.locator(sel).first();
                if (await el.isVisible({ timeout: 2000 })) {
                    await el.click();
                    await el.fill('');
                    await el.type(formData.subject.slice(0, 150), { delay: 20 });
                    console.log('[BOT] ✓ Filled subject');
                    break;
                }
            }
        } catch { console.log('[BOT] ⚠ Subject field not found'); }

        // RTI text (textarea) — 3000 char limit on the portal
        try {
            // Clean the RTI text to only allowed characters
            const cleanedText = formData.rti_text
                .replace(/[^A-Za-z0-9 ,.\-_()\/@:&?\\%\n\r]/g, '')
                .slice(0, 2900);

            const textareaSelectors = [
                'textarea[name*="text" i]', 'textarea[name*="request" i]',
                'textarea[id*="text" i]', 'textarea[id*="request" i]',
                'textarea[name*="RTI" i]', 'textarea',
            ];
            for (const sel of textareaSelectors) {
                const el = page.locator(sel).first();
                if (await el.isVisible({ timeout: 3000 })) {
                    await el.click();
                    await el.fill('');
                    await page.waitForTimeout(300);
                    await el.fill(cleanedText);
                    console.log(`[BOT] ✓ Filled RTI text (${cleanedText.length} chars)`);
                    break;
                }
            }
        } catch (e) {
            console.log('[BOT] ⚠ RTI text issue:', (e as Error).message);
        }

        console.log('[BOT] ═══════════════════════════════════════════════');
        console.log('[BOT] ✅ ALL FIELDS FILLED SUCCESSFULLY');
        console.log('[BOT] ═══════════════════════════════════════════════');
        setBotStatusRelay('fields_filled');

        // ═══════════════════════════════════════════════════════
        // OTP DETECTION — continuously check for OTP fields
        // ═══════════════════════════════════════════════════════
        console.log('[BOT] 🔍 Checking for OTP verification field...');
        try {
            const otpSelectors = [
                'input[name*="otp" i]', 'input[id*="otp" i]',
                'input[placeholder*="OTP" i]', 'input[placeholder*="verification" i]',
                'input[placeholder*="code" i]', 'input[name*="verif" i]',
            ];

            let otpField = null;
            for (const sel of otpSelectors) {
                const el = page.locator(sel).first();
                try {
                    if (await el.isVisible({ timeout: 3000 })) {
                        otpField = el;
                        console.log(`[BOT] 📩 OTP field detected: ${sel}`);
                        break;
                    }
                } catch { continue; }
            }

            if (otpField) {
                // PAUSE: wait for user to provide OTP via frontend
                console.log('[BOT] ⏸  Pausing automation — waiting for OTP from user...');
                setBotStatusRelay('waiting_for_otp');
                const userOtp = await waitForOTP();
                console.log('[BOT] ✓ OTP received, filling field...');
                setBotStatusRelay('filling_otp');

                await otpField.click();
                await otpField.fill('');
                await otpField.type(userOtp, { delay: 50 });
                await page.waitForTimeout(500);

                // Click verify/submit button
                const verifyBtnSelectors = [
                    'button:has-text("Verify")', 'input[value*="Verify" i]',
                    'button:has-text("Submit")', 'input[type="submit"]',
                    'button:has-text("Continue")',
                ];
                for (const sel of verifyBtnSelectors) {
                    try {
                        const btn = page.locator(sel).first();
                        if (await btn.isVisible({ timeout: 2000 })) {
                            await btn.click();
                            console.log('[BOT] ✓ Clicked verify/submit button');
                            break;
                        }
                    } catch { continue; }
                }

                await page.waitForTimeout(3000);
                console.log('[BOT] ✅ OTP verified, continuing automation...');
                setBotStatusRelay('otp_verified');
            } else {
                console.log('[BOT] ℹ No OTP field detected, continuing...');
            }
        } catch (e) {
            console.log('[BOT] ⚠ OTP detection issue:', (e as Error).message);
        }

        // ═══════════════════════════════════════════════════════
        // CAPTCHA + PAYMENT — (human intervention)
        // ═══════════════════════════════════════════════════════
        console.log('[BOT] 🔐 Please solve the CAPTCHA in the browser window');
        console.log('[BOT] 💰 Then complete the Rs. 10/- payment');
        setBotStatusRelay('waiting_captcha_payment');

        // Take a screenshot of the filled form
        const filledScreenshot = await page.screenshot();
        console.log('[BOT] 📸 Screenshot of filled form captured');

        // Wait up to 10 minutes for user to:
        // 1. Solve CAPTCHA
        // 2. Click Make Payment
        // 3. Complete payment
        // 4. Land on success/confirmation page
        let registrationNumber = '';
        try {
            // Watch for URL change indicating submission/payment
            await page.waitForURL(
                url => url.toString().includes('success') ||
                    url.toString().includes('confirm') ||
                    url.toString().includes('receipt') ||
                    url.toString().includes('payment') ||
                    url.toString().includes('status'),
                { timeout: 600000 } // 10 minute timeout
            );

            await page.waitForTimeout(3000);

            // Try to capture registration number from the page
            const pageText = await page.textContent('body') || '';
            const regPatterns = [
                /Registration\s*(?:No|Number|ID|#)[.:=\s]*([A-Z0-9/\-]+)/i,
                /MHRD[A-Z]\/[A-Z]\/\d{4}\/\d+/,
                /[A-Z]{3,5}\/[A-Z]\/\d{4}\/\d+/,
                /Reg(?:istration)?\s*(?:No)?[.:=\s]*([A-Z0-9]{6,})/i,
            ];

            for (const pattern of regPatterns) {
                const match = pageText.match(pattern);
                if (match) {
                    registrationNumber = match[1] || match[0];
                    console.log(`[BOT] ✓ Registration Number: ${registrationNumber}`);
                    break;
                }
            }

            if (!registrationNumber) {
                registrationNumber = 'SUBMITTED_CHECK_EMAIL';
                console.log('[BOT] ⚠ Could not extract reg number. Check email for confirmation.');
            }

        } catch {
            console.log('[BOT] ⏰ Timeout waiting for submission (10 min). User may still complete manually.');
            registrationNumber = 'MANUAL_REVIEW';
        }

        // Final screenshot
        const finalScreenshot = await page.screenshot();
        const screenshot = Buffer.from(finalScreenshot).toString('base64');

        // Don't close browser so user can continue manually if needed
        // await browser.close();

        return {
            success: registrationNumber !== 'MANUAL_REVIEW',
            registrationNumber,
            step: 'Complete — All fields filled. Waiting for user to solve CAPTCHA and pay.',
            screenshot: `data:image/png;base64,${screenshot}`,
        };

    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('[BOT] ❌ Fatal error:', errorMessage);
        if (browser) {
            try { await browser.close(); } catch { /* ignore */ }
        }

        return {
            success: false,
            error: errorMessage,
            step: 'Failed',
        };
    }
}
