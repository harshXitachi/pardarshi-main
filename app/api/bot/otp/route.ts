import { NextRequest, NextResponse } from 'next/server';
import { submitOTP, submitCaptcha, isWaitingForOTP, isWaitingForCaptcha, getCaptchaImage, getBotStatus } from '@/lib/bot/otp-relay';

/**
 * POST /api/bot/otp — Submit OTP or CAPTCHA from frontend to the running bot.
 * GET  /api/bot/otp — Check if the bot is waiting for input.
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        // Backward compatibility
        if (body.otp && !body.type) {
            const accepted = submitOTP(body.otp.trim());
            if (accepted) return NextResponse.json({ success: true, message: 'OTP submitted to bot' });
            return NextResponse.json({ success: false, message: 'Bot is not waiting for OTP right now' }, { status: 409 });
        }

        const { type, value } = body;

        if (type === 'captcha') {
            const accepted = submitCaptcha(value.trim());
            if (accepted) return NextResponse.json({ success: true, message: 'Captcha submitted to bot' });
            return NextResponse.json({ success: false, message: 'Bot is not waiting for Captcha' }, { status: 409 });
        }

        if (type === 'otp') {
            const accepted = submitOTP(value.trim());
            if (accepted) return NextResponse.json({ success: true, message: 'OTP submitted to bot' });
            return NextResponse.json({ success: false, message: 'Bot is not waiting for OTP' }, { status: 409 });
        }

        return NextResponse.json({ error: 'Invalid interaction type' }, { status: 400 });

    } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}

export async function GET() {
    return NextResponse.json({
        waitingForOTP: isWaitingForOTP(),
        waitingForCaptcha: isWaitingForCaptcha(),
        captchaImage: getCaptchaImage(),
        botStatus: getBotStatus(),
    });
}
