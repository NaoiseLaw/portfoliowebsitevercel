// Shared Claude library for server routes. Server only: it reads the API key.
//
//   const settings = loadClaudeSettings(process.env);
//   if (!settings.ok) -> answer 503 and log settings.missing
//   const result = await askClaude(settings.value, { visitorIp, system, question });
//
// Each feature keeps its own on/off switch and input validation. The model, daily
// visitor limit and optional monthly budget are shared. The voice is in
// @/lib/persona.
export { askClaude, type AskRequest, type AskResult } from "./ask";
export { loadClaudeSettings, type ClaudeSettings, type LoadedSettings } from "./settings";
