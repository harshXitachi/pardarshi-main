import { NextRequest, NextResponse } from 'next/server';
import { submitOTP, isWaitingForOTP, getBotStatus } from '@/lib/bot/otp-relay';

/**
 * POST /api/bot/otp — Submit OTP from frontend to the running bot.
 * GET  /api/bot/otp — Check if the bot is waiting for OTP.
 */
export async function POST(req: NextRequest) {
    try {
        const { otp } = await req.json();

        if (!otp || typeof otp !== 'string') {
            return NextResponse.json({ error: 'Missing OTP' }, { status: 400 });
        }

        const accepted = submitOTP(otp.trim());

        if (accepted) {
            return NextResponse.json({ success: true, message: 'OTP submitted to bot' });
        } else {
            return NextResponse.json(
                { success: false, message: 'Bot is not waiting for OTP right now' },
                { status: 409 }
            );
        }
    } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}

export async function GET() {
    return NextResponse.json({
        waitingForOTP: isWaitingForOTP(),
        botStatus: getBotStatus(),
    });
}
