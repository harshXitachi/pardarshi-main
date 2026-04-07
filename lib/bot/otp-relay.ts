/**
 * OTP Relay — a simple in-memory event bridge between:
 *   - The Playwright bot (waits for OTP)
 *   - The API route (receives OTP from frontend)
 *
 * Uses a Promise that the bot awaits and the API resolves.
 */

let otpResolver: ((otp: string) => void) | null = null;
let otpNeeded = false;
let currentStatus = 'idle';

let captchaResolver: ((text: string) => void) | null = null;
let captchaNeeded = false;
let captchaBase64: string | null = null;

/** Called by the bot when it detects an OTP field. Returns a Promise that resolves with the OTP. */
export function waitForOTP(): Promise<string> {
    otpNeeded = true;
    currentStatus = 'waiting_for_otp';
    return new Promise<string>((resolve) => {
        otpResolver = resolve;
    });
}

/** Called by the bot when it detects a CAPTCHA. Returns a Promise that resolves with the solved text. */
export function waitForCaptcha(base64Image: string): Promise<string> {
    captchaNeeded = true;
    captchaBase64 = base64Image;
    currentStatus = 'waiting_for_captcha';
    return new Promise<string>((resolve) => {
        captchaResolver = resolve;
    });
}

/** Cancel pending interactions (e.g. if page navigates manually) */
export function cancelOTPWait() {
    if (otpResolver) {
        otpResolver('CANCELLED');
        otpResolver = null;
    }
    if (captchaResolver) {
        captchaResolver('CANCELLED');
        captchaResolver = null;
    }
    otpNeeded = false;
    captchaNeeded = false;
    captchaBase64 = null;
    currentStatus = 'idle';
}

/** Called by the API route when the user submits their OTP from the frontend. */
export function submitOTP(otp: string): boolean {
    if (otpResolver) {
        otpResolver(otp);
        otpResolver = null;
        otpNeeded = false;
        currentStatus = 'otp_received';
        return true;
    }
    return false;
}

/** Called by the API route when the user submits their CAPTCHA from the frontend. */
export function submitCaptcha(text: string): boolean {
    if (captchaResolver) {
        captchaResolver(text);
        captchaResolver = null;
        captchaNeeded = false;
        captchaBase64 = null;
        currentStatus = 'captcha_received';
        return true;
    }
    return false;
}

/** Check if the bot is currently waiting for input. */
export function isWaitingForOTP(): boolean {
    return otpNeeded;
}

export function isWaitingForCaptcha(): boolean {
    return captchaNeeded;
}

export function getCaptchaImage(): string | null {
    return captchaBase64;
}

/** Get the current bot status. */
export function getBotStatus(): string {
    return currentStatus;
}

/** Update the bot status (called by the bot at each step). */
export function setBotStatusRelay(status: string) {
    currentStatus = status;
}

/** Reset everything (called when a new filing starts). */
export function resetRelay() {
    otpResolver = null;
    otpNeeded = false;
    captchaResolver = null;
    captchaNeeded = false;
    captchaBase64 = null;
    currentStatus = 'idle';
}
