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

/** Called by the bot when it detects an OTP field. Returns a Promise that resolves with the OTP. */
export function waitForOTP(): Promise<string> {
    otpNeeded = true;
    currentStatus = 'waiting_for_otp';
    return new Promise<string>((resolve) => {
        otpResolver = resolve;
    });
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

/** Check if the bot is currently waiting for OTP input. */
export function isWaitingForOTP(): boolean {
    return otpNeeded;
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
    currentStatus = 'idle';
}
