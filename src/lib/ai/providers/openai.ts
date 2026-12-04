import "server-only";
import OpenAI from "openai";
import type { AIProvider, GenerateTextInput } from "../provider";

export class OpenAIProvider implements AIProvider {
  readonly name = "openai";
  private client: OpenAI;

  constructor(
    apiKey: string,
    readonly model: string,
    private voice: string,
  ) {
    this.client = new OpenAI({ apiKey, timeout: 60_000, maxRetries: 2 });
  }

  async generateText({ system, user, json, temperature = 0.7, maxTokens = 1800 }: GenerateTextInput): Promise<string> {
    const res = await this.client.chat.completions.create({
      model: this.model,
      temperature,
      max_tokens: maxTokens,
      response_format: json ? { type: "json_object" } : undefined,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });
    const text = res.choices[0]?.message?.content;
    if (!text) throw new Error("Empty response from the AI provider.");
    return text;
  }

  async speech(text: string): Promise<ArrayBuffer> {
    if (!this.voice) throw new Error("Voice-over not configured (OPENAI_TTS_VOICE).");
    const res = await this.client.audio.speech.create({
      model: "gpt-4o-mini-tts",
      voice: this.voice as "alloy",
      input: text.slice(0, 4000),
      response_format: "mp3",
    });
    return res.arrayBuffer();
  }
}
