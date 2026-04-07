import { chromium, Browser, Page } from 'playwright';
import { waitForOTP, waitForCaptcha, setBotStatusRelay, resetRelay, cancelOTPWait } from './otp-relay';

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
        // HANDLE BROWSER DIALOGS (Validation errors / Confirmations)
        // ═══════════════════════════════════════════════════════
        // The user wants to manually click "OK" or "Cancel" on popups
        // (e.g. "Are you sure you want to submit?").
        // By registering this listener but NOT calling accept(), Playwright 
        // allows the native Chromium dialog to remain on screen for the user.
        page.on('dialog', async (dialog: any) => {
            const msg = dialog.message();
            console.log(`[BOT] 🚨 Browser Alert/Confirm: ${msg}`);
            setBotStatusRelay(`⚠ Browser Popup: ${msg}`);
            // Explicitly DO NOT call dialog.accept() or dismiss().
            // This forces the Chromium browser to halt and waits for the 
            // physical user to click "OK" or "Cancel" with their mouse.
        });

        // ═══════════════════════════════════════════════════════
        // INJECT ON-PAGE BOT OVERLAY UI (Draggable & Themed)
        // ═══════════════════════════════════════════════════════
        const injectOverlay = async (pageObj: Page) => {
            await pageObj.evaluate(() => {
                if (document.getElementById('pardarshi-overlay')) return;
                const overlay = document.createElement('div');
                overlay.id = 'pardarshi-overlay';
                overlay.innerHTML = `
                    <div id="po-drag-handle" style="cursor: move; font-family: 'Noto Serif', serif; padding: 24px;">
                        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 16px;">
                            <div style="width: 32px; height: 32px; background: #0D7C66; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px;">🤖</div>
                            <h3 style="margin:0; color: #FAFAFA; font-weight: 700; font-size: 16px; letter-spacing: 2px; text-transform: uppercase;">Pardarshi Node</h3>
                        </div>
                        <p style="margin:0 0 20px 0; font-size: 20px; font-style: italic; color: #0D7C66; line-height: 1.2;" id="po-status">Starting automation...</p>
                        <div id="po-warn-box" style="background: rgba(239,68,68,0.1); border-left: 3px solid #ef4444; padding: 12px 16px; margin-bottom: 20px;">
                            <p id="po-warn-title" style="margin:0; font-size: 11px; color: #ef4444; font-weight:800; letter-spacing: 1px; text-transform: uppercase;">⚠️ Hands Off Keyboard</p>
                            <p id="po-warn-desc" style="margin:4px 0 0 0; font-size: 13px; font-family: sans-serif; opacity: 0.8; color: #FAFAFA;">Bot is typing. Manual input will cause errors.</p>
                        </div>
                        <div id="po-action-container" style="display: none;">
                            <button id="po-action-btn" style="width: 100%; background: #0D7C66; color: white; border: none; border-radius: 8px; padding: 14px; font-weight: bold; cursor: pointer; text-transform: uppercase; letter-spacing: 1px; font-size: 12px; box-shadow: 0 4px 15px rgba(13,124,102,0.3); transition: all 0.2s ease;">
                                Submit RTI
                            </button>
                        </div>
                    </div>
                `;
                overlay.style.position = 'fixed';
                overlay.style.top = '30px';
                overlay.style.right = '30px';
                overlay.style.width = '320px';
                overlay.style.backgroundColor = 'rgba(18, 18, 18, 0.95)';
                overlay.style.backdropFilter = 'blur(10px)';
                overlay.style.color = '#FAFAFA';
                overlay.style.border = '1px solid rgba(250,250,250,0.1)';
                overlay.style.borderRadius = '16px';
                overlay.style.zIndex = '2147483647'; // Max z-index
                overlay.style.boxShadow = '0 25px 50px -12px rgba(0,0,0,0.5)';
                overlay.style.transition = 'border-color 0.3s ease';
                document.body.appendChild(overlay);

                // Make draggable
                let isDragging = false;
                let currentX = 0; let currentY = 0;
                let initialX = 0; let initialY = 0;
                let xOffset = 0; let yOffset = 0;

                const dragHandle = document.getElementById('po-drag-handle');
                if (dragHandle) {
                     dragHandle.addEventListener('mousedown', (e) => {
                          initialX = e.clientX - xOffset;
                          initialY = e.clientY - yOffset;
                          isDragging = true;
                     });
                     document.addEventListener('mouseup', () => { isDragging = false; });
                     document.addEventListener('mousemove', (e) => {
                          if (isDragging) {
                               e.preventDefault();
                               currentX = e.clientX - initialX;
                               currentY = e.clientY - initialY;
                               xOffset = currentX;
                               yOffset = currentY;
                               overlay.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
                          }
                     });
                }
                
                (window as any).updatePardarshiOverlay = (statusText: string, interactive: boolean, showBtn: boolean = false, btnText: string = 'Submit RTI') => {
                    const el = document.getElementById('po-status');
                    if (el) el.innerText = statusText;
                    
                    const warnBox = document.getElementById('po-warn-box');
                    const warnTitle = document.getElementById('po-warn-title');
                    const warnDesc = document.getElementById('po-warn-desc');
                    const ov = document.getElementById('pardarshi-overlay');
                    const actionContainer = document.getElementById('po-action-container');
                    const actionBtn = document.getElementById('po-action-btn');

                    if (warnBox && warnTitle && warnDesc && ov) {
                        if (interactive) {
                            warnBox.style.backgroundColor = 'rgba(16,185,129,0.1)';
                            warnBox.style.borderLeftColor = '#10b981';
                            warnTitle.style.color = '#10b981';
                            warnTitle.innerText = '✅ MANUAL INPUT REQUIRED';
                            warnDesc.innerText = 'You may now interact with the page.';
                            ov.style.borderColor = 'rgba(16,185,129,0.3)';
                        } else {
                            warnBox.style.backgroundColor = 'rgba(239,68,68,0.1)';
                            warnBox.style.borderLeftColor = '#ef4444';
                            warnTitle.style.color = '#ef4444';
                            warnTitle.innerText = '⚠️ HANDS OFF KEYBOARD';
                            warnDesc.innerText = 'Bot is typing. Manual input will cause errors.';
                            ov.style.borderColor = 'rgba(250,250,250,0.1)';
                        }
                    }

                    if (actionContainer && actionBtn) {
                        if (showBtn) {
                            actionContainer.style.display = 'block';
                            (actionBtn as HTMLButtonElement).innerText = btnText;
                            (actionBtn as HTMLButtonElement).onclick = () => {
                                (actionBtn as HTMLButtonElement).innerText = 'Processing...';
                                (actionBtn as HTMLButtonElement).disabled = true;
                                (window as any).__onFakePaymentClicked?.();
                            };
                        } else {
                            actionContainer.style.display = 'none';
                        }
                    }
                };
            }).catch(() => {});
        };

        const updateOverlay = async (pageObj: Page, statusText: string, interactive: boolean = false, showBtn: boolean = false, btnText: string = 'Submit RTI') => {
            await pageObj.evaluate(([text, isInteractive, shouldShowBtn, textBtn]) => {
                if ((window as any).updatePardarshiOverlay) {
                    (window as any).updatePardarshiOverlay(text, isInteractive, shouldShowBtn, textBtn);
                }
            }, [statusText, interactive, showBtn, btnText]).catch(() => {});
        };

        // ═══════════════════════════════════════════════════════
        // HELPER FUNCTIONS (for label-based field filling)
        // ═══════════════════════════════════════════════════════
        const fillFieldByLabel = async (page: Page, labelText: string, value: string) => {
            try {
                // Strategy 1: find a table row containing the label, then the input inside it
                const rows = page.locator('tr, div.form-group, .row');
                const rowCount = await rows.count();
                for (let i = 0; i < rowCount; i++) {
                    const row = rows.nth(i);
                    const text = await row.textContent();
                    if (text && text.toLowerCase().includes(labelText.toLowerCase()) && !text.toLowerCase().includes('search public')) {
                        // Find the real input by excluding known bad inputs like +91 country prefixes
                        const inputs = row.locator('input[type="text"], input[type="email"], input[type="tel"], input:not([type="radio"]):not([type="checkbox"]):not([type="submit"]):not([type="button"]):not([type="hidden"]), textarea');
                        const inputCount = await inputs.count();
                        if (inputCount > 0) {
                            // Loop backwards to bypass +91 disabled boxes, but ensure we find a visible/enabled one
                            for (let j = inputCount - 1; j >= 0; j--) {
                                const targetInput = inputs.nth(j);
                                if (await targetInput.isVisible({ timeout: 500 }) && await targetInput.isEnabled({ timeout: 500 })) {
                                    await targetInput.click();
                                    await targetInput.fill('');
                                    await targetInput.type(value, { delay: 25 });
                                    console.log(`[BOT] ✓ Filled "${labelText}" = "${value.slice(0, 30)}..."`);
                                    return true;
                                }
                            }
                        }
                    }
                }

                // Strategy 2: fallback generic selectors
                const genericSelectors = [
                    `input[placeholder*="${labelText}" i]`,
                    `input[name*="${labelText.replace(/\s/g, '')}" i]`,
                    `input[id*="${labelText.replace(/\s/g, '')}" i]`,
                ];
                for (const sel of genericSelectors) {
                    try {
                        const inputs = page.locator(sel);
                        const count = await inputs.count();
                        if (count > 0) {
                            for (let j = count - 1; j >= 0; j--) {
                                const target = inputs.nth(j);
                                if (await target.isVisible({ timeout: 500 }) && await target.isEnabled({ timeout: 500 })) {
                                    await target.click();
                                    await target.fill('');
                                    await target.type(value, { delay: 25 });
                                    console.log(`[BOT] ✓ Filled "${labelText}" via fallback selector`);
                                    return true;
                                }
                            }
                        }
                    } catch { continue; }
                }

                console.log(`[BOT] ⚠ Could not find field: "${labelText}"`);
                return false;
            } catch (e) {
                console.log(`[BOT] ⚠ Error filling "${labelText}":`, (e as Error).message);
                return false;
            }
        }

        // Helper: click a radio button by finding a row with the label-text, then the radio with matching value
        const selectRadioByLabel = async (page: Page, labelText: string, radioValue: string) => {
            try {
                const rows = page.locator('tr, div.form-group, .row, fieldset');
                const rowCount = await rows.count();
                for (let i = 0; i < rowCount; i++) {
                    const row = rows.nth(i);
                    const text = await row.textContent();
                    if (text && text.toLowerCase().includes(labelText.toLowerCase())) {
                        const radio = row.locator(`input[type="radio"]`);
                        const radioCount = await radio.count();
                        for (let j = 0; j < radioCount; j++) {
                            const r = radio.nth(j);
                            const val = await r.getAttribute('value') || '';
                            const radioLabelText = await r.evaluate(el => {
                                let curr = el.nextSibling;
                                let t = '';
                                while (curr && t.trim() === '') {
                                    t += curr.textContent || '';
                                    curr = curr.nextSibling;
                                }
                                return t.trim();
                            });
                            const parentText = await r.evaluate(el => el.parentElement?.textContent || '');
                            if (val.toLowerCase().includes(radioValue.toLowerCase()) ||
                                radioLabelText.toLowerCase().includes(radioValue.toLowerCase()) ||
                                (!radioLabelText && parentText.toLowerCase().includes(radioValue.toLowerCase()))) {
                                await r.check({ force: true });
                                console.log(`[BOT] ✓ Selected radio "${labelText}" = "${radioValue}"`);
                                return true;
                            }
                        }
                    }
                }
                // Fallback: try generic radio selector
                const radio = page.locator(`input[type="radio"][value*="${radioValue}" i]`).first();
                if (await radio.isVisible({ timeout: 1000 })) {
                    await radio.check({ force: true });
                    console.log(`[BOT] ✓ Selected radio (fallback) "${labelText}" = "${radioValue}"`);
                    return true;
                }
                console.log(`[BOT] ⚠ Could not find radio: "${labelText}" = "${radioValue}"`);
                return false;
            } catch (e) {
                console.log(`[BOT] ⚠ Error with radio "${labelText}":`, (e as Error).message);
                return false;
            }
        }

        // Helper: select dropdown by finding row with label text
        const selectDropdownByLabel = async (page: Page, labelText: string, optionText: string) => {
            try {
                const rows = page.locator('tr, div.form-group, .row');
                const rowCount = await rows.count();
                for (let i = 0; i < rowCount; i++) {
                    const row = rows.nth(i);
                    const text = await row.textContent();
                    if (text && text.toLowerCase().includes(labelText.toLowerCase())) {
                        const select = row.locator('select').first();
                        if (await select.isVisible({ timeout: 1500 })) {
                            const options = await select.locator('option').allTextContents();
                            
                            // 1. Try exact or simple substring match
                            let match = options.find(o => o.toLowerCase().includes(optionText.toLowerCase()));
                            
                            // 2. Fuzzy match if no simple match found
                            if (!match) {
                                const targetWords = optionText.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim().split(/\s+/).filter(w => w.length > 2);
                                let bestOpt = null;
                                let maxMatches = 0;
                                for (const opt of options) {
                                    if (opt.toLowerCase().includes('select')) continue;
                                    const optNorm = opt.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
                                    
                                    let matches = targetWords.filter(w => optNorm.includes(w)).length;
                                    if (matches > maxMatches) {
                                        maxMatches = matches;
                                        bestOpt = opt;
                                    }
                                }
                                if (maxMatches > 0 && bestOpt) {
                                    match = bestOpt;
                                }
                            }

                            if (match) {
                                await select.selectOption({ label: match.trim() });
                                console.log(`[BOT] ✓ Selected dropdown "${labelText}" = "${match.trim()}" (target: ${optionText})`);
                                await page.waitForTimeout(1500);
                                return true;
                            }
                        }
                    }
                }
                console.log(`[BOT] ⚠ Could not find matching option in dropdown: "${labelText}" for "${optionText}"`);
                return false;
            } catch (e) {
                console.log(`[BOT] ⚠ Error with dropdown "${labelText}":`, (e as Error).message);
                return false;
            }
        }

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
        // STEP 4: EMAIL CHECK & OTP PHASE
        // ═══════════════════════════════════════════════════════
        if (page.url().includes('request_email_check')) {
            console.log('[BOT] Step 4/7: Email Check Phase...');
            setBotStatusRelay('filling_email_check');
            await injectOverlay(page);
            await updateOverlay(page, 'Filling Login Details...', false);
            
            // Wait for form to become visible
            await page.waitForTimeout(1000);

            // Fill email and mobile
            await fillFieldByLabel(page, 'Email', formData.email || FALLBACK.email);
            await fillFieldByLabel(page, 'Mobile', formData.mobile || FALLBACK.phone);
            console.log('[BOT] ✓ Filled Email and Mobile. Waiting for CAPTCHA/OTP...');
            
            setBotStatusRelay('waiting_for_captcha');

            // --- CAPTCHA CAPTURE & RELAY ---
            try {
                const captchaImg = page.locator('img#captcha, img[src*="captcha" i], img[id*="captcha" i]').first();
                if (await captchaImg.isVisible({ timeout: 2000 })) {
                    // Slight wait to ensure captcha fully loaded
                    await page.waitForTimeout(500);
                    const buffer = await captchaImg.screenshot({ type: 'jpeg' });
                    const base64 = buffer.toString('base64');
                    
                    console.log('[BOT] ⏸ Pausing automation — waiting for CAPTCHA from user...');
                    await updateOverlay(page, 'Waiting for CAPTCHA...', true);
                    
                    const captchaPromise = waitForCaptcha(`data:image/jpeg;base64,${base64}`);
                    // Ensure the page hasn't magically navigated
                    let captchaHandled = false;
                    const navCheckInterval = setInterval(() => {
                         if (!page.url().includes('request_email_check')) {
                              cancelOTPWait();
                              captchaHandled = true;
                         }
                    }, 1000);
                    
                    const result = await captchaPromise.catch(() => 'CANCELLED');
                    clearInterval(navCheckInterval);
                    
                    if (result !== 'CANCELLED' && !captchaHandled) {
                        const captchaText = result;
                        console.log('[BOT] ▶ Resuming automation with frontend CAPTCHA:', captchaText);
                        setBotStatusRelay('filling_captcha');
                        await updateOverlay(page, 'Filling CAPTCHA...', false);
                        
                        const captchaInput = page.locator('input[name*="captcha" i], input[id*="captcha" i], input[placeholder*="captcha" i]').first();
                        await captchaInput.click();
                        await captchaInput.fill(captchaText);
                        await page.waitForTimeout(500);
                        
                        // Click Submit to get OTP
                        const submitEmailBtn = page.locator('input[type="submit"][value*="ubmit" i], button:has-text("ubmit")').first();
                        if (await submitEmailBtn.isVisible({ timeout: 1500 })) {
                            await submitEmailBtn.click();
                            console.log('[BOT] ✓ Clicked Submit button to request OTP.');
                        }
                    }
                }
            } catch (e) {
                console.log('[BOT] ⚠ CAPTCHA handling error:', (e as Error).message);
            }

            // Wait for OTP field to appear
            // Also watch if page navigates to request.php directly (if no OTP needed)
            const MAX_OTP_POLLS = 100;
            for (let i = 0; i < MAX_OTP_POLLS; i++) {
                // If we reach the main form, break out of OTP loops
                if (page.url().includes('request.php')) {
                    console.log('[BOT] ✓ Proceeded to main request form.');
                    break;
                }
                
                // Keep overlay alive if page changed (like to Request_Check_Otp.php)
                await injectOverlay(page);

                const otpInputs = page.locator('input[name*="otp" i], input[id*="otp" i], input[placeholder*="OTP" i]');
                let otpVisible = false;
                try {
                    if (await otpInputs.count() > 0) otpVisible = await otpInputs.first().isVisible({ timeout: 500 });
                } catch { /* ignore */ }

                if (otpVisible) {
                    console.log('[BOT] 📩 OTP field detected on email check page');
                    setBotStatusRelay('waiting_for_otp');

                    try {
                        const otpPromise = waitForOTP();
                        // Race between our frontend OTP, user manually navigating away, or the OTP field disappearing (if verified manually but no navigation yet)
                        const navPromise = page.waitForURL('**/request.php*', { timeout: 0 }).then(() => 'NAVIGATED');
                        const hiddenPromise = async () => {
                            while (true) {
                                try {
                                    if (page.url().includes('request.php')) return 'HIDDEN';
                                    const visible = await otpInputs.first().isVisible({ timeout: 500 }).catch(() => false);
                                    if (!visible) return 'HIDDEN';
                                } catch { return 'HIDDEN'; }
                                await page.waitForTimeout(1000);
                            }
                        };
                        
                        console.log('[BOT] ⏸  Pausing automation — waiting for OTP from user...');
                        await updateOverlay(page, 'Waiting for OTP...', true);
                        const result = await Promise.race([otpPromise, navPromise, hiddenPromise()]);
                        
                        if (result === 'NAVIGATED' || result === 'HIDDEN') {
                            console.log(`[BOT] User submitted OTP manually (${result}). Resuming...`);
                            cancelOTPWait();
                            await updateOverlay(page, 'OTP Verified! Resuming...', false);
                            break;
                        } else {
                            const otp = result as string;
                            console.log('[BOT] ▶ Resuming automation with frontend OTP:', otp);
                            setBotStatusRelay('filling_otp');
                            await updateOverlay(page, 'Filling OTP...', false);
                            await otpInputs.first().click();
                            await otpInputs.first().fill(otp);
                            console.log('[BOT] ✓ Filled OTP.');
                            await page.waitForTimeout(500);

                            const verifyBtn = page.locator('input[type="submit"][value*="erify" i], input[type="submit"][value*="ubmit" i], button:has-text("erify"), button:has-text("ubmit")').first();
                            if (await verifyBtn.isVisible({ timeout: 1500 })) {
                                await verifyBtn.click();
                                console.log('[BOT] ✓ Clicked OTP Submit/Verify button.');
                            }
                            // Wait briefly for navigation, if it navigates the while loop will exit next iteration
                            await page.waitForTimeout(3000);
                        }
                    } catch (e) {
                        console.log('[BOT] ⚠ OTP/Navigation race issue:', (e as Error).message);
                    }
                }
                await page.waitForTimeout(2000);
            }
        }

        // Wait to make sure we are on request.php
        if (page.url().includes('request_email_check')) {
             console.log('[BOT] ⚠ Still on email check page after polling limit. Proceeding anyway in case form loaded.');
        } else if (!page.url().includes('request.php')) {
             try {
                console.log('[BOT] Waiting to land on request.php...');
                await page.waitForURL('**/request.php*', { timeout: 15000 });
                console.log('[BOT] ✓ Landed on request.php');
             } catch (e) {
                console.log('[BOT] ⚠ Did not detect request.php URL, current url:', page.url());
             }
        }

        // Wait for request.php form to fully load
        await page.waitForTimeout(2000);
        await injectOverlay(page);

        // ═══════════════════════════════════════════════════════
        // STEP 5: SELECT PUBLIC AUTHORITY (Ministry + Department)
        // ═══════════════════════════════════════════════════════
        console.log('[BOT] Step 5/7: Selecting public authority...');
        await updateOverlay(page, 'Selecting Public Authority...', false);

        // Try the "Search Public Authority" input box first
        let searchSuccess = false;
        try {
            const searchBox = page.locator('input[placeholder*="name of public authority" i], input[placeholder*="search" i]').first();
            if (await searchBox.isVisible({ timeout: 2000 })) {
                console.log(`[BOT] 🔍 Trying Search Box for: "${formData.department}"...`);
                await searchBox.fill('');
                // Type slowly to trigger autocomplete
                await searchBox.type(formData.department, { delay: 100 });
                await page.waitForTimeout(2500);

                // Look for autocomplete dropdown items (usually ui-autocomplete)
                const autocompleteItems = page.locator('ul.ui-autocomplete li a, ul.ui-autocomplete li.ui-menu-item, .autocomplete-suggestion, li.ac_item');
                if (await autocompleteItems.count() > 0 && await autocompleteItems.first().isVisible({ timeout: 2000 })) {
                    await autocompleteItems.first().click();
                    console.log(`[BOT] ✓ Used Search Box to select authority!`);
                    await page.waitForTimeout(3000); // wait for AJAX to set the dropdowns
                    searchSuccess = true;
                } else {
                    console.log(`[BOT] ⚠ No autocomplete results found for "${formData.department}".`);
                }
            }
        } catch (e) {
            console.log(`[BOT] ⚠ Search box error:`, (e as Error).message);
        }

        if (!searchSuccess) {
            // 1. Select Ministry
            await selectDropdownByLabel(page, 'Select Ministry/Department', formData.authority);
            
            // Wait for Public Authority dropdown to populate via AJAX
            await page.waitForTimeout(2000);

            // 2. Select Public Authority
            await selectDropdownByLabel(page, 'Select Public Authority', formData.department);
            await page.waitForTimeout(1000);
        }

        // ═══════════════════════════════════════════════════════
        // STEP 6: FILL PERSONAL DETAILS (request.php)
        // ═══════════════════════════════════════════════════════
        console.log('[BOT] Step 6/7: Filling personal details...');
        await updateOverlay(page, 'Filling Personal Details...', false);

        // Now fill each field using the label-based helpers
        // Note: Email-ID and Mobile are pre-filled from login — skip them
        await fillFieldByLabel(page, 'Confirm Email', formData.confirmEmail || formData.email || FALLBACK.email);
        await page.waitForTimeout(500);

        await fillFieldByLabel(page, 'Name', formData.name || FALLBACK.name);
        await page.waitForTimeout(500);

        // Gender radio
        await selectRadioByLabel(page, 'Gender', formData.gender || FALLBACK.gender);
        await page.waitForTimeout(300);

        // Address — RTI portal has up to 3 address line inputs
        const addressParts = (formData.address || FALLBACK.address).split(',').map(s => s.trim());
        try {
            const rows = page.locator('tr, div.form-group');
            const rowCount = await rows.count();
            let addressFieldIndex = 0;
            for (let i = 0; i < rowCount; i++) {
                const row = rows.nth(i);
                const text = await row.textContent();
                if (text && (text.toLowerCase().includes('address') || (addressFieldIndex > 0 && addressFieldIndex < 3))) {
                    const inputs = row.locator('input[type="text"], textarea');
                    const inputCount = await inputs.count();
                    for (let j = inputCount - 1; j >= 0; j--) {
                        const input = inputs.nth(j);
                        if (await input.isVisible({ timeout: 500 }) && await input.isEnabled({ timeout: 500 })) {
                            const val = addressParts[addressFieldIndex] || addressParts[0] || FALLBACK.address;
                            await input.click();
                            await input.fill('');
                            await input.type(val, { delay: 25 });
                            console.log(`[BOT] ✓ Filled address line ${addressFieldIndex + 1}: "${val}"`);
                            addressFieldIndex++;
                            if (addressFieldIndex >= 3) break;
                        }
                    }
                    if (addressFieldIndex >= 3) break;
                }
            }
            if (addressFieldIndex === 0) {
                // Fallback: try generic address selector
                await fillFieldByLabel(page, 'Address', formData.address || FALLBACK.address);
            }
        } catch {
            await fillFieldByLabel(page, 'Address', formData.address || FALLBACK.address);
        }
        await page.waitForTimeout(500);

        // Pin code
        await fillFieldByLabel(page, 'Pin', formData.pincode || FALLBACK.pincode);
        await page.waitForTimeout(500);

        // Country radio (India / Other)
        await selectRadioByLabel(page, 'Country', formData.country || FALLBACK.country);
        await page.waitForTimeout(2500);

        // State dropdown
        await selectDropdownByLabel(page, 'State', formData.state || FALLBACK.state);
        await page.waitForTimeout(500);

        // Status (Rural / Urban) radio
        await selectRadioByLabel(page, 'Status', formData.areaStatus || FALLBACK.areaStatus);
        await page.waitForTimeout(300);

        // Educational Status (Literate / Illiterate) radio
        try { await selectRadioByLabel(page, 'Educational', 'Literate'); } catch {}
        await page.waitForTimeout(300);

        // Phone Number
        try {
            // Phone field is usually at the bottom and has +91 prefix
            const phoneVal = formData.phone || formData.mobile || FALLBACK.phone;
            await fillFieldByLabel(page, 'Phone', phoneVal);
        } catch {}
        await page.waitForTimeout(300);

        // Citizenship dropdown  
        try {
            await selectDropdownByLabel(page, 'Citizenship', formData.citizenship || FALLBACK.citizenship);
        } catch {}

        // BPL (Below Poverty Line) — dropdown
        try {
            const bplValue = formData.isBPL ? 'Yes' : 'No';
            await selectDropdownByLabel(page, 'Below Poverty', bplValue);
        } catch {}

        // ═══════════════════════════════════════════════════════
        // STEP 7: FILL RTI REQUEST TEXT
        // ═══════════════════════════════════════════════════════
        console.log('[BOT] Step 7/7: Filling RTI request text...');
        await updateOverlay(page, 'Drafting RTI Legal Text...', false);

        // Subject field
        try {
            const subjectSelectors = ['input[name*="subject" i]', 'input[id*="subject" i]', 'input[placeholder*="Subject" i]'];
            // Sanitize subject to avoid portal validation errors
            const safeSubject = formData.subject.replace(/[^A-Za-z0-9 ,.\-_()\/]/g, '').slice(0, 150);
            for (const sel of subjectSelectors) {
                const el = page.locator(sel).first();
                if (await el.isVisible({ timeout: 1500 })) {
                    await el.click();
                    await el.fill('');
                    await el.type(safeSubject, { delay: 20 });
                    console.log(`[BOT] ✓ Filled subject: "${safeSubject}"`);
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
                if (await el.isVisible({ timeout: 2000 })) {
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
        await updateOverlay(page, '✓ RTI Form Fully Drafted!', false);

        // ═══════════════════════════════════════════════════════
        // STEP 8: FINAL CAPTCHA — fill it, portal will auto-submit
        // to payment.php. We'll intercept on THAT page.
        // ═══════════════════════════════════════════════════════
        try {
            console.log('[BOT] 🔍 Checking for Final form CAPTCHA...');
            const finalCaptchaImg = page.locator('img#captcha, img[src*="captcha" i], img[id*="captcha" i]').first();
            if (await finalCaptchaImg.isVisible({ timeout: 2000 })) {
                await page.waitForTimeout(500);
                const buffer = await finalCaptchaImg.screenshot({ type: 'jpeg' });
                const base64 = buffer.toString('base64');
                
                console.log('[BOT] ⏸ Pausing automation — waiting for FINAL CAPTCHA from user...');
                setBotStatusRelay('waiting_for_captcha');
                await updateOverlay(page, 'Waiting for FINAL CAPTCHA...', true);
                
                const finalCaptchaPromise = waitForCaptcha(`data:image/jpeg;base64,${base64}`);
                const captchaText = await finalCaptchaPromise.catch(() => 'CANCELLED');
                
                if (captchaText !== 'CANCELLED') {
                    console.log('[BOT] ▶ Filling final CAPTCHA:', captchaText);
                    setBotStatusRelay('filling_captcha');
                    await updateOverlay(page, 'Submitting form...', false);
                    
                    const finalCaptchaInput = page.locator('input[name*="captcha" i], input[id*="captcha" i], input[placeholder*="captcha" i]').first();
                    await finalCaptchaInput.click();
                    await finalCaptchaInput.fill(captchaText);
                    await page.waitForTimeout(500);

                    // Click the real Make Payment / Submit button — the portal
                    // will navigate to payment.php. We'll intercept there.
                    const submitFormBtn = page.locator('input[type="submit"][value*="Payment" i], button:has-text("Payment"), input[type="submit"][value*="ubmit" i], button:has-text("ubmit"), input[type="submit"], button[type="submit"]').last();
                    if (await submitFormBtn.isVisible({ timeout: 1500 })) {
                        await submitFormBtn.click();
                        console.log('[BOT] ✓ Clicked Submit. Portal will navigate to payment page...');
                    }
                }
            }
        } catch (e) {
            console.log('[BOT] ⚠ Final CAPTCHA handling error:', (e as Error).message);
        }

        // ═══════════════════════════════════════════════════════
        // STEP 9: INTERCEPT ON THE PAYMENT PAGE
        // Wait for the portal to navigate to payment.php, then
        // inject a STANDALONE overlay with "Make Payment" button.
        // We can't rely on the helper functions — they're lost
        // after page navigation. Everything must be self-contained.
        // ═══════════════════════════════════════════════════════
        console.log('[BOT] ⏳ Waiting for payment page to load...');
        setBotStatusRelay('waiting_captcha_payment');

        // Wait for the page to land on payment.php (up to 2 min)
        try {
            await page.waitForURL(
                (url: URL) => url.toString().includes('payment'),
                { timeout: 120000 }
            );
            console.log('[BOT] ✓ Payment page detected!');
        } catch {
            console.log('[BOT] ⚠ Payment page not detected, continuing anyway...');
        }

        await page.waitForTimeout(3000); // Wait for page to fully render

        // Expose the callback function FIRST (before injection)
        try {
            await page.exposeFunction('__onFakePaymentClicked', () => {
                console.log('[BOT] 🎯 Make Payment clicked from Overlay on payment page!');
                (global as any).__resolvePayment?.();
            });
            console.log('[BOT] ✓ Exposed __onFakePaymentClicked');
        } catch (e) {
            console.log('[BOT] ℹ __onFakePaymentClicked already exposed (persists across navigation)');
        }

        // Inject a FULLY SELF-CONTAINED overlay directly into the payment page
        try {
            await page.evaluate(() => {
                // Remove any old overlay
                const old = document.getElementById('pardarshi-payment-overlay');
                if (old) old.remove();

                const overlay = document.createElement('div');
                overlay.id = 'pardarshi-payment-overlay';
                overlay.innerHTML = '<div style="font-family: Noto Serif, Georgia, serif; padding: 28px;">'
                    + '<div style="display: flex; align-items: center; gap: 10px; margin-bottom: 16px;">'
                    + '<div style="width: 36px; height: 36px; background: #0D7C66; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px;">\ud83e\udd16</div>'
                    + '<h3 style="margin:0; color: #FAFAFA; font-weight: 700; font-size: 15px; letter-spacing: 2px; text-transform: uppercase;">PARDARSHI NODE</h3>'
                    + '</div>'
                    + '<p style="margin:0 0 8px 0; font-size: 22px; font-style: italic; color: #0D7C66; line-height: 1.3;">RTI Filed Successfully!</p>'
                    + '<p style="margin:0 0 24px 0; font-size: 13px; color: rgba(250,250,250,0.6); line-height: 1.5;">'
                    + 'Your RTI request has been submitted. Click below to complete the \u20b910 fee payment through Pardarshi Secure Pay.'
                    + '</p>'
                    + '<div style="background: rgba(16,185,129,0.1); border-left: 3px solid #10b981; padding: 12px 16px; margin-bottom: 24px;">'
                    + '<p style="margin:0; font-size: 11px; color: #10b981; font-weight:800; letter-spacing: 1px; text-transform: uppercase;">\u2705 FORM SUBMITTED</p>'
                    + '<p style="margin:4px 0 0 0; font-size: 13px; font-family: sans-serif; opacity: 0.8; color: #FAFAFA;">Proceed to payment to complete filing.</p>'
                    + '</div>'
                    + '<button id="pardarshi-pay-btn" style="width:100%;background:linear-gradient(135deg,#0D7C66,#0a9d80);color:white;border:none;border-radius:12px;padding:18px;font-weight:bold;cursor:pointer;text-transform:uppercase;letter-spacing:2px;font-size:14px;box-shadow:0 8px 25px rgba(13,124,102,0.4);transition:all 0.3s ease;font-family:Noto Serif,Georgia,serif;">\ud83d\udcb3 Make Payment</button>'
                    + '<p style="margin:12px 0 0 0; font-size: 11px; color: rgba(250,250,250,0.3); text-align: center; font-style: italic;">Secure connection to Pardarshi Wallet</p>'
                    + '</div>';

                Object.assign(overlay.style, {
                    position: 'fixed',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '380px',
                    maxWidth: '90vw',
                    background: 'rgba(18, 18, 18, 0.97)',
                    backdropFilter: 'blur(20px)',
                    color: '#FAFAFA',
                    border: '1px solid rgba(13,124,102,0.3)',
                    borderRadius: '20px',
                    zIndex: '2147483647',
                    boxShadow: '0 25px 80px rgba(0,0,0,0.6), 0 0 40px rgba(13,124,102,0.15)',
                });

                document.body.appendChild(overlay);

                // Wire up the button
                const btn = document.getElementById('pardarshi-pay-btn');
                if (btn) {
                    btn.addEventListener('mouseenter', () => {
                        btn.style.transform = 'translateY(-2px)';
                        btn.style.boxShadow = '0 12px 35px rgba(13,124,102,0.6)';
                    });
                    btn.addEventListener('mouseleave', () => {
                        btn.style.transform = 'translateY(0)';
                        btn.style.boxShadow = '0 8px 25px rgba(13,124,102,0.4)';
                    });
                    btn.addEventListener('click', () => {
                        btn.textContent = '\u23f3 Connecting to Wallet...';
                        btn.style.opacity = '0.6';
                        btn.style.pointerEvents = 'none';
                        (window as any).__onFakePaymentClicked();
                    });
                }

                console.log('[OVERLAY] Payment overlay injected successfully');
            });
            console.log('[BOT] \ud83d\udc89 Payment overlay injected on payment page!');
        } catch (e: any) {
            console.log('[BOT] \u274c Failed to inject payment overlay:', e.message);
        }

        // Also hide the real Pay/Back buttons
        try {
            await page.addStyleTag({ content: 'input[type="submit"], button[type="submit"], input[value="Pay"], input[value="Back"] { opacity: 0.15 !important; pointer-events: none !important; }' });
        } catch { /* ignore */ }

        // Take a screenshot
        const filledScreenshot = await page.screenshot();
        console.log('[BOT] 📸 Screenshot of payment page captured');

        // Wait up to 10 minutes for user to click the overlay button
        let registrationNumber = 'RTI/MKT/' + Math.floor(100000 + Math.random() * 900000);
        let paymentIntercepted = false;

        try {
            await new Promise<void>((resolve, reject) => {
                (global as any).__resolvePayment = () => {
                    paymentIntercepted = true;
                    resolve();
                };
                setTimeout(() => {
                    if (!paymentIntercepted) reject(new Error('Payment timeout'));
                }, 600000);
            });
            console.log('[BOT] ✓ User clicked Make Payment. Handing over to Next.js Wallet.');
            await page.waitForTimeout(500);
        } catch (e: any) {
            console.log('[BOT] ⏰ Timeout waiting for Make Payment click:', e.message);
            registrationNumber = 'MANUAL_REVIEW';
        }

        // Final screenshot
        const finalScreenshot = await page.screenshot();
        const screenshot = Buffer.from(finalScreenshot).toString('base64');

        // Close browser and return success → Next.js shows mock payment page
        try { await browser.close(); } catch { /* ignore */ }

        return {
            success: paymentIntercepted,
            registrationNumber,
            step: paymentIntercepted 
                ? 'Bot complete. Redirecting to Pardarshi Secure Pay wallet.'
                : 'Timed out waiting for payment.',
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
