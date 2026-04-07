export type AIAction = 'draft' | 'analyze' | 'appeal' | 'structure';

interface AIResponse {
    result: string;
    error?: string;
}

export async function callAI(action: AIAction, prompt: string): Promise<string> {
    const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, prompt }),
    });

    const data: AIResponse = await response.json();

    if (!response.ok || data.error) {
        throw new Error(data.error || 'AI request failed');
    }

    return data.result;
}
