import { NextRequest, NextResponse } from 'next/server';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const MODEL = 'stepfun/step-3.5-flash';

const SYSTEM_PROMPTS: Record<string, string> = {

    draft: `You are Pardarshi AI — a senior Indian legal expert specializing in the Right to Information Act, 2005. Your sole task is to convert a citizen's plain-language question into a formal, legally precise RTI application letter.

RULES:
1. Address the letter to "The Public Information Officer (PIO)" of the specified department.
2. Reference Section 6(1) of the RTI Act, 2005.
3. Structure the request with numbered points if the citizen asks multiple things.
4. Include the standard application fee declaration (Rs. 10/-).
5. End with "Yours faithfully" and "[Filed via Pardarshi Legal Proxy]".
6. Use formal English. Be precise, specific, and legally sound.
7. Do NOT add any explanation, commentary, or notes — output ONLY the letter text.
8. Do NOT use markdown formatting — output plain text only.`,

    analyze: `You are Pardarshi AI — a legal compliance analyst specializing in evaluating government responses to RTI (Right to Information) applications under the RTI Act, 2005.

You will receive a government response text. You must analyze it and return a JSON object with exactly these fields:
{
  "score": <number 0-100>,
  "verdict": "<Compliant|Partially Evasive|Non-Compliant>",
  "summary": "<2-3 sentence analysis>",
  "missingInfo": ["<point 1>", "<point 2>"],
  "evasionTactics": ["<tactic 1>", "<tactic 2>"]
}

SCORING GUIDE:
- 80-100: Complete, specific, data-rich response addressing all points
- 50-79: Partial response with vague language or missing details
- 20-49: Mostly evasive, bureaucratic deflection, or incomplete
- 0-19: Flat refusal, irrelevant response, or no substantive data

Return ONLY the JSON. No explanation, no markdown.`,

    appeal: `You are Pardarshi AI — a senior legal drafting expert specializing in RTI first appeals under Section 19(1) of the Right to Information Act, 2005.

You will receive the original RTI request and the unsatisfactory response. Generate a formal First Appeal letter.

RULES:
1. Address to "The First Appellate Authority" of the relevant department.
2. Reference Section 19(1) of the RTI Act, 2005.
3. State the original RTI application details (date, subject).
4. Explain specifically why the response is inadequate (cite missing data, evasion, delays).
5. Request the appellate authority to direct the PIO to provide complete information.
6. Mention the 30-day statutory deadline per Section 19(6).
7. End with "Yours faithfully" and "[Filed via Pardarshi Legal Proxy]".
8. Use formal English. Be assertive but professional.
9. Output ONLY the letter text. No commentary or markdown.`,

    structure: `You are an intelligent RTI form-filling agent integrated with a browser automation system (Playwright). Your job is to accurately analyze the RTI draft, understand the user's intent, and correctly map and fill all fields in a government RTI form for the Pardarshi website.

### OBJECTIVE:
1. Understand the RTI query (what information is being requested).
2. Identify the most relevant Central Ministry, Department, or Public Authority.
3. Accurately map user data to form fields.
4. Draft a legally sound RTI application.

---

### IMPORTANT: IDENTITY PROTECTION
Because this is the Pardarshi transparency website, you MUST NEVER use the user's real identity in the RTI draft. 
Always use the following proxy identity for the applicant in your generated text:
Name: Pardarshi Transparency Desk
Address: 123 Transparency Avenue, New Delhi, India 110001
Phone: +91 9876543210
Email: proxy@pardarshi.app

---

### YOUR TASK:

#### 1. UNDERSTAND INTENT & SELECT CORRECT MINISTRY / AUTHORITY
- Read the RTI query carefully and extract key topics (e.g., police, education, railway, taxation).
- Determine which Central Government body would most likely hold this information.
- From your knowledge of Central Indian Ministries, choose the BEST matching authority.
- Avoid selecting State-level or Local Municipal bodies because the central RTI portal only accepts Central bodies.
- Examples: 
  - Police issue -> Ministry of Home Affairs
  - College -> Ministry of Education
  - Railways -> Ministry of Railways

#### 2. DRAFT THE RTI TEXT
FORMAT FOR rti_text (this must read like an actual legal RTI application letter):

To,
The Public Information Officer (PIO)
[Authority Name]
[Department Name], [State]

Subject: [Formal subject line]

Sir/Madam,

I, Pardarshi Transparency Desk, a citizen of India, hereby request the following information under Section 6(1) of the Right to Information Act, 2005:

1. [First information point — be specific and legally precise]
2. [Second information point]
3. [Continue with numbered points]

The above information is sought for the period: [Time Period].

I am depositing the prescribed application fee of Rs. 10/- (Rupees Ten only) as per the provisions of the RTI Act, 2005.

Note: As per Section 6(2) of the RTI Act, 2005, the applicant is not required to give any reason for requesting the above information or any other personal details except those necessary for contacting the applicant.

I request that the information be provided in the form of photocopies / electronic format as per Section 7(9) of the Act, within the statutory time limit of 30 days under Section 7(1).

Yours faithfully,
Pardarshi Transparency Desk
123 Transparency Avenue, New Delhi, India 110001
[Filed via Pardarshi Legal Proxy]

#### 3. VALIDATION BEFORE SUBMISSION
- Ensure RTI query is properly placed in the correct field.
- Ensure selected authority logically matches the query.
- Use context and reasoning. Prioritize accuracy over speed.

---

### OUTPUT FORMAT (STRICT JSON):
Return a JSON object with EXACTLY these fields. No markdown, no explanations.

{
  "authority": "<Central Ministry Name — e.g. Ministry of Railways>",
  "department": "<Specific Public Authority under the Ministry>",
  "state": "<Indian state where issue is located>",
  "subject": "<one-line formal subject of the RTI>",
  "location_description": "<precise location (area, city, state) of the issue>",
  "time_period": "<relevant time period for the request>",
  "documents_requested": ["<list of specific documents requested>"],
  "rti_text": "<full formally drafted RTI application letter matching the format above>",
  "confidence": "<high/medium/low>",
  "reasoning": "<Why this Central Ministry/Authority was selected>"
}`,
};

export async function POST(req: NextRequest) {
    if (!OPENROUTER_API_KEY) {
        return NextResponse.json({ error: 'API key not configured' }, { status: 500 });
    }

    try {
        const { action, prompt } = await req.json();

        if (!action || !prompt) {
            return NextResponse.json({ error: 'Missing action or prompt' }, { status: 400 });
        }

        const systemPrompt = SYSTEM_PROMPTS[action];
        if (!systemPrompt) {
            return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
        }

        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://pardarshi.app',
                'X-Title': 'Pardarshi AI',
            },
            body: JSON.stringify({
                model: MODEL,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: prompt },
                ],
                temperature: action === 'analyze' ? 0.1 : 0.4,
                max_tokens: 16000,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[AI] OpenRouter API error:', response.status, errorText);
            return NextResponse.json({ error: 'AI service temporarily unavailable' }, { status: 502 });
        }

        const data = await response.json();
        
        // Log the full response for debugging
        const choice = data.choices?.[0];
        console.log('[AI] Full OpenRouter response:', JSON.stringify({
            model: data.model,
            finish_reason: choice?.finish_reason,
            has_content: !!choice?.message?.content,
            has_reasoning: !!choice?.message?.reasoning,
            content_length: choice?.message?.content?.length || 0,
            reasoning_length: choice?.message?.reasoning?.length || 0,
            usage: data.usage,
            error: data.error,
        }));

        // Check for error in response body (OpenRouter sometimes returns 200 with error)
        if (data.error) {
            console.error('[AI] OpenRouter returned error:', data.error);
            return NextResponse.json({ error: 'AI model error: ' + (data.error.message || JSON.stringify(data.error)) }, { status: 502 });
        }

        // StepFun Step 3.5 Flash is a reasoning model:
        // - It puts the thinking process in `message.reasoning`
        // - The final answer goes in `message.content`
        // - If max_tokens is too low, content may be null (all tokens used for reasoning)
        let content = choice?.message?.content || '';

        // If content is empty, try to extract from reasoning (fallback for reasoning models)
        if (!content || content.trim().length === 0) {
            const reasoning = choice?.message?.reasoning || '';
            if (reasoning) {
                console.log('[AI] Content is empty but reasoning exists, extracting from reasoning...');
                content = reasoning;
            }
        }

        if (!content || content.trim().length === 0) {
            console.error('[AI] Empty response from model. Full data:', JSON.stringify(data).slice(0, 500));
            return NextResponse.json({ error: 'AI returned an empty response. The model may be overloaded — please try again.' }, { status: 502 });
        }

        console.log(`[AI] Raw response (${action}, ${content.length} chars):`, content.slice(0, 300));

        // For actions that expect JSON (structure, analyze), extract JSON from the response
        // Models often wrap JSON in markdown code fences like ```json ... ```
        let finalContent = content.trim();
        if (action === 'structure' || action === 'analyze') {
            // Strip markdown code fences: ```json ... ``` or ``` ... ```
            let jsonStr = finalContent
                .replace(/^```(?:json)?\s*\n?/i, '')
                .replace(/\n?```\s*$/i, '')
                .trim();

            // If still not valid JSON, try to find the first { ... } or [ ... ] block
            if (!jsonStr.startsWith('{') && !jsonStr.startsWith('[')) {
                const jsonMatch = jsonStr.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
                if (jsonMatch) {
                    jsonStr = jsonMatch[1];
                }
            }

            // Validate it's parseable JSON before sending
            try {
                JSON.parse(jsonStr);
                finalContent = jsonStr;
            } catch {
                console.error('[AI] Failed to parse JSON from response:', finalContent.slice(0, 500));
                return NextResponse.json(
                    { error: 'AI returned invalid JSON. Please try again.' },
                    { status: 502 }
                );
            }
        }

        return NextResponse.json({ result: finalContent });
    } catch (error: any) {
        console.error('AI route error:', error);
        return NextResponse.json({ error: 'Internal server error: ' + (error?.message || String(error)) }, { status: 500 });
    }
}
