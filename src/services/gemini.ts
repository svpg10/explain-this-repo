import { GoogleGenAI, Type } from '@google/genai';
import { AnalysisResult, ChatMessage } from '../types';

// Whole lines of the README's code blocks and inline code, without "$ " prompts or trailing comments
function codeLines(readme: string): Set<string> {
  const fence = /```[^\n]*\n([\s\S]*?)(?:```|$)/g;
  const prose = readme.replace(fence, '');
  const code = [
    ...[...readme.matchAll(fence)].flatMap((m) => m[1].split('\n')),
    ...[...prose.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]),
    ...(prose.match(/^(?: {4}|\t).*$/gm) || []),
  ];
  return new Set(code.map((line) => line.trim().replace(/^\$ /, '').replace(/\s+#.*$/, '')));
}

// Drops anything the model invented: commands must be code in the README, paths must be files in the tree.
export function guardGrounded(
  data: { run_commands?: unknown; key_files?: unknown },
  readmeContent: string | null,
  treeListing: string
): Pick<AnalysisResult, 'run_commands' | 'key_files'> {
  const code = codeLines(readmeContent || '');
  const run_commands = (Array.isArray(data.run_commands) ? data.run_commands : [])
    .filter((c): c is string => typeof c === 'string')
    .map((c) => c.trim())
    .filter((c) => c && code.has(c));

  const files = new Set(
    treeListing
      .split('\n')
      .filter((l) => !l.endsWith('/') && l !== '...[tree truncated]' && l !== 'File tree unavailable')
  );
  const key_files = (Array.isArray(data.key_files) ? data.key_files : [])
    .filter((f) => typeof f?.role === 'string' && files.delete(f?.path)) // delete also dedupes
    .map((f) => ({ path: f.path as string, role: f.role as string }))
    .slice(0, 5);

  return { run_commands: [...new Set(run_commands)], key_files };
}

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
    throw new Error('No Gemini key is set, so the summary cannot be written. Add your key under "Advanced: add your keys"');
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
  },
  "run_commands": ["commands to install and run it, copied verbatim from the README; [] if the README gives none"],
  "key_files": [{ "path": "3 to 5 files to read first, each path copied exactly from the file tree", "role": "one short sentence on what it does" }]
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
            run_commands: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Install and run commands copied verbatim from the README, empty if none',
            },
            key_files: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  path: { type: Type.STRING, description: 'File path exactly as listed in the file tree' },
                  role: { type: Type.STRING, description: 'One short sentence on what the file does' },
                },
                required: ['path', 'role'],
              },
              description: '3-5 files to read first',
            },
          },
          required: ['explainer', 'stack', 'first_pr', 'run_commands', 'key_files'],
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

    return { ...data, ...guardGrounded(data, readmeContent, treeListing) };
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

