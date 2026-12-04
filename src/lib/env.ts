/**
 * Integration configuration status. Used to show an explicit
 * "configuration required" state instead of faking a working integration.
 * Never return secret values from here — only booleans.
 */
export function supabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function aiConfigured(): boolean {
  const provider = (process.env.AI_PROVIDER ?? "openai").toLowerCase();
  if (provider === "openai") return Boolean(process.env.OPENAI_API_KEY);
  return false;
}

export function voiceConfigured(): boolean {
  return aiConfigured() && (process.env.AI_PROVIDER ?? "openai") === "openai" && Boolean(process.env.OPENAI_TTS_VOICE);
}

export interface IntegrationStatus {
  supabase: boolean;
  ai: boolean;
  aiProvider: string;
  aiModel: string;
  voice: boolean;
  socialNetworks: false; // no direct posting: export + human validation only
}

export function integrationStatus(): IntegrationStatus {
  return {
    supabase: supabaseConfigured(),
    ai: aiConfigured(),
    aiProvider: process.env.AI_PROVIDER ?? "openai",
    aiModel: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    voice: voiceConfigured(),
    socialNetworks: false,
  };
}
