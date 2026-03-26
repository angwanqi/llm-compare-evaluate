import { GoogleGenAI, Type } from "@google/genai";

export interface LLMResult {
  text: string;
  latency: number;
  cost: number;
  model: string;
  error?: string;
}

// Pricing per 1M tokens (approximate for demonstration)
const PRICING = {
  "gemini-3-flash-preview": { input: 0.1, output: 0.4 },
  "gpt-4o": { input: 5.0, output: 15.0 },
  "claude-4-5-sonnet": { input: 3.0, output: 15.0 },
};

export async function callGemini(prompt: string): Promise<LLMResult> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  const start = Date.now();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    const latency = Date.now() - start;
    
    // Estimate tokens (approx 4 chars per token)
    const inputTokens = prompt.length / 4;
    const outputTokens = (response.text || "").length / 4;
    const cost = (inputTokens * PRICING["gemini-3-flash-preview"].input + outputTokens * PRICING["gemini-3-flash-preview"].output) / 1000000;

    return {
      text: response.text || "",
      latency,
      cost,
      model: "Gemini 3 Flash",
    };
  } catch (error: any) {
    return { text: "", latency: 0, cost: 0, model: "Gemini 3 Flash", error: error.message };
  }
}

export async function callGPT4(prompt: string): Promise<LLMResult> {
  const start = Date.now();
  try {
    const res = await fetch("/api/gpt4", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    const cost = (data.usage.prompt_tokens * PRICING["gpt-4o"].input + data.usage.completion_tokens * PRICING["gpt-4o"].output) / 1000000;

    return {
      text: data.text,
      latency: data.latency,
      cost,
      model: "GPT-4o",
    };
  } catch (error: any) {
    return { text: "", latency: 0, cost: 0, model: "GPT-4o", error: error.message };
  }
}

export async function callClaude(prompt: string): Promise<LLMResult> {
  const start = Date.now();
  try {
    const res = await fetch("/api/claude", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    const cost = (data.usage.input_tokens * PRICING["claude-4-5-sonnet"].input + data.usage.output_tokens * PRICING["claude-4-5-sonnet"].output) / 1000000;

    return {
      text: data.text,
      latency: data.latency,
      cost,
      model: "Claude 4.5 Sonnet",
    };
  } catch (error: any) {
    return { text: "", latency: 0, cost: 0, model: "Claude 4.5 Sonnet", error: error.message };
  }
}

export async function evaluateResults(prompt: string, results: LLMResult[]): Promise<any> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  const evaluationPrompt = `
    You are an expert LLM evaluator. Compare the following outputs for the given prompt.
    Prompt: "${prompt}"

    Outputs:
    ${results.map(r => `Model: ${r.model}\nOutput: ${r.text}\n---`).join('\n')}

    Score each output on Instruction Following, Reasoning Quality, and Conciseness.
    Provide a brief justification for each score.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: evaluationPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            evaluations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  modelName: { type: Type.STRING },
                  instructionFollowing: { type: Type.NUMBER },
                  reasoningQuality: { type: Type.NUMBER },
                  conciseness: { type: Type.NUMBER },
                  justification: { type: Type.STRING }
                },
                required: ["modelName", "instructionFollowing", "reasoningQuality", "conciseness", "justification"]
              }
            }
          },
          required: ["evaluations"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    // Convert array back to object keyed by model name for easier frontend access
    const resultObj: any = {};
    if (parsed.evaluations) {
      parsed.evaluations.forEach((e: any) => {
        resultObj[e.modelName] = e;
      });
    }
    return resultObj;
  } catch (e) {
    console.error("Evaluation failed", e);
    return null;
  }
}
