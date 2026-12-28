import { createHandler } from "./handler.mjs";

function projectKey(name: string, legacy: string) {
  return JSON.parse(Deno.env.get(name) || "{}").default || Deno.env.get(legacy);
}

Deno.serve(createHandler({
  url: Deno.env.get("SUPABASE_URL"),
  publicKey: projectKey("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY"),
  secret: projectKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"),
  origin: Deno.env.get("CHAT_ORIGIN"),
  model: Deno.env.get("GEMINI_MODEL"),
  apiKey: Deno.env.get("GEMINI_API_KEY"),
}));
