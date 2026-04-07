import { NextRequest, NextResponse } from 'next/server';
import { submitRTI, RTIFormData } from '@/lib/bot/rti-bot';

/**
 * POST /api/bot/submit
 *
 * Triggers the Playwright bot to file an RTI on the government portal.
 * Accepts structured RTI data and returns the filing result.
 *
 * NOTE: This route runs Playwright which requires a real Chromium browser.
 * It will NOT work on serverless platforms like Vercel.
 * Designed for local dev or a dedicated server (VPS).
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const formData: RTIFormData = body.formData;

        if (!formData || !formData.rti_text || !formData.authority) {
            return NextResponse.json(
                { error: 'Missing required RTI form data' },
                { status: 400 }
            );
        }

        console.log('[API] Starting RTI bot submission for:', formData.subject);

        const result = await submitRTI(formData);

        return NextResponse.json(result);
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('[API] Bot submission error:', errorMessage);

        return NextResponse.json(
            { error: errorMessage, success: false, step: 'API Error' },
            { status: 500 }
        );
    }
}

// Increase timeout for bot operations (5 minutes)
export const maxDuration = 300;
