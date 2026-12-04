import "server-only";
import { OpenAIProvider } from "./providers/openai";

export interface GenerateTextInput {
  system: string;
  user: string;
  json?: boolean;
  temperature?: number;
  maxTokens?: number;
}

/** Provider-agnostic interface. Add Anthropic, Mistral, a local model… by implementing it. */
export interface AIProvider {
  readonly name: string;
  readonly model: string;
  generateText(input: GenerateTextInput): Promise<string>;
  /** Optional text-to-speech for voice-over. Returns audio bytes (mp3). */
  speech?(text: string): Promise<ArrayBuffer>;
}

export class AIConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AIConfigError";
  }
}

export function getAIProvider(): AIProvider {
  const name = (process.env.AI_PROVIDER ?? "openai").toLowerCase();
  switch (name) {
    case "openai": {
      const key = process.env.OPENAI_API_KEY;
      if (!key) throw new AIConfigError("AI configuration required: set OPENAI_API_KEY on the server.");
      return new OpenAIProvider(key, process.env.OPENAI_MODEL || "gpt-4o-mini", process.env.OPENAI_TTS_VOICE || "");
    }
    default:
      throw new AIConfigError(`Unknown AI_PROVIDER "${name}". Supported: openai.`);
  }
}
