import { GoogleGenAI, Type } from '@google/genai';
import { AnalysisResult, ChatMessage } from '../types';

/**
 * NOTE: Client-side Gemini API execution as explicitly requested for this serverless applet.
 * The GEMINI_API_KEY environment variable is injected at build/runtime.
 */
export async function analyzeRepository(
  owner: string,
  repo: string,
  readmeContent: string | null,
  treeListing: string,
  customApiKey?: string
): Promise<AnalysisResult> {
  const apiKey = (customApiKey && customApiKey.trim()) || process.env.GEMINI_API_KEY || '';

  if (!apiKey) {
    throw new Error('Gemini API key is missing. Please check your AI Studio secrets configuration.');
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const readmeText = readmeContent && readmeContent.trim() ? readmeContent : 'none found';

  const prompt = `Repo: ${owner}/${repo}
README (may be absent): ${readmeText}
File tree (filtered, truncated):
${treeListing}

Respond ONLY with JSON, no markdown fences, in this exact shape:
{
  "explainer": "2-3 sentence plain-English summary of what this repo does and who it's for",
  "stack": ["detected", "technologies", "from", "file", "names"],
  "first_pr": {
    "suggestion": "one concrete, scoped first contribution a new dev could make",
    "reasoning": "one sentence on why this is a good starting point"
  }
}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        systemInstruction: 'You are a senior developer explaining unfamiliar codebases to new contributors, concisely and plainly.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explainer: {
              type: Type.STRING,
              description: '2-3 sentence plain-English summary of what this repo does and who it is for',
            },
            stack: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Detected technologies, frameworks, and tools',
            },
            first_pr: {
              type: Type.OBJECT,
              properties: {
                suggestion: { type: Type.STRING, description: 'One concrete, scoped first contribution idea' },
                reasoning: { type: Type.STRING, description: 'One sentence explaining why it is a great starting point' },
              },
              required: ['suggestion', 'reasoning'],
            },
          },
          required: ['explainer', 'stack', 'first_pr'],
        },
      },
    });

    const rawText = response.text || '';
    // Clean potential markdown fences just in case
    const cleanedText = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    const data = JSON.parse(cleanedText) as AnalysisResult;

    // Validate result shape
    if (!data.explainer || !Array.isArray(data.stack) || !data.first_pr?.suggestion) {
      throw new Error('Received incomplete response structure from AI model');
    }

    return data;
  } catch (err: any) {
    console.error('Gemini API analysis failed:', err);
    throw new Error("Couldn't generate the summary, try again");
  }
}

export async function chatWithRepo(
  owner: string,
  repo: string,
  explainer: string,
  readmeContent: string | null,
  treeListing: string,
  history: ChatMessage[],
  newMessage: string,
  customApiKey?: string
): Promise<string> {
  const apiKey = (customApiKey && customApiKey.trim()) || process.env.GEMINI_API_KEY || '';

  if (!apiKey) {
    throw new Error('Gemini API key is missing.');
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  // Limit conversation context to last 6 messages to keep token cost flat
  const recentHistory = history.slice(-6);
  const formattedHistory = recentHistory
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n\n');

  const readmeText = readmeContent && readmeContent.trim() ? readmeContent : 'No README found.';

  const systemInstruction = `You are a specialized codebase chatbot strictly scope-bound to the GitHub repository "${owner}/${repo}".
STRICT RULES:
1. ONLY answer questions directly relevant to the repository "${owner}/${repo}", its file structure, setup, logic, or dependencies.
2. DO NOT provide general programming tutorials, unrelated code implementations, or answer questions about other software or repositories.
3. If a user asks a question that is off-topic or unrelated to "${owner}/${repo}", politely decline by saying: "I can only answer questions about ${owner}/${repo} based on its structure and README."
4. Be clear, direct, and concise in your explanations.`;

  const prompt = `[REPOSITORY CONTEXT]
Repo: ${owner}/${repo}
Generated Explainer: ${explainer}
README Content:
${readmeText}

File Tree (filtered, top entries):
${treeListing}

[CONVERSATION HISTORY (Last ${recentHistory.length} messages)]
${formattedHistory || '(No previous messages)'}

[USER QUESTION]
${newMessage}

Provide a helpful, concise answer about ${owner}/${repo}.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        systemInstruction,
      },
    });

    return response.text?.trim() || "I couldn't generate a response for that question.";
  } catch (err: any) {
    console.error('Repo chatbot error:', err);
    throw new Error("Couldn't process your question right now. Please try again.");
  }
}

