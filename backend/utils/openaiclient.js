/**
 * utils/openaiClient.js
 * ═══════════════════════════════════════════════════════════════════
 * SHARED AI CLIENT — Cognitive Workflow Assistant
 *
 * Single reusable OpenAI interface consumed by all three agents.
 * Swap model or settings here once — all agents benefit instantly.
 * ═══════════════════════════════════════════════════════════════════
 */

require("dotenv").config();
const OpenAI = require("openai");

// ─── Client initialisation ────────────────────────────────────────────────────

const MODEL        = "gpt-4o-mini";
const MAX_TOKENS   = 1500;
const TEMPERATURE  = 0.3; // Low = consistent, structured JSON output

let openaiInstance = null;

function getClient() {
  if (openaiInstance) return openaiInstance;

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "[openaiClient] OPENAI_API_KEY is not set. " +
      "Add it to your .env file before starting the server."
    );
  }

  openaiInstance = new OpenAI({ apiKey });
  return openaiInstance;
}

// ─── Core call ────────────────────────────────────────────────────────────────

/**
 * callOpenAI(prompt, systemPrompt?)
 *
 * Sends a user prompt (plus an optional system prompt) to the OpenAI
 * Chat Completions API and returns the plain text response.
 *
 * @param  {string}  prompt        — the user-side message
 * @param  {string}  [systemPrompt] — optional system instruction
 * @returns {Promise<string>}       — raw text from the model
 */
async function callOpenAI(prompt, systemPrompt = null) {
  const client = getClient();

  // Build message array
  const messages = [];

  if (systemPrompt) {
    messages.push({ role: "system", content: systemPrompt });
  }

  messages.push({ role: "user", content: prompt });

  try {
    console.log(`[openaiClient] Calling ${MODEL} (${messages.length} message(s))…`);

    const response = await client.chat.completions.create({
      model:       MODEL,
      max_tokens:  MAX_TOKENS,
      temperature: TEMPERATURE,
      messages,
    });

    const text = response.choices?.[0]?.message?.content ?? "";

    console.log(
      `[openaiClient] ✅ Response received — ` +
      `${response.usage?.total_tokens ?? "?"} tokens used.`
    );

    return text;

  } catch (err) {
    // Surface the most useful error details without crashing the caller
    const status  = err.status  ?? "N/A";
    const code    = err.code    ?? "unknown";
    const message = err.message ?? "Unexpected error";

    console.error(
      `[openaiClient] ❌ API call failed — ` +
      `status: ${status} | code: ${code} | message: ${message}`
    );

    // Re-throw so the pipeline can catch it at the correct stage
    throw new Error(`OpenAI API error (${status}): ${message}`);
  }
}

// ─── Convenience wrapper — JSON mode ─────────────────────────────────────────

/**
 * callOpenAIJSON(prompt, systemPrompt?)
 *
 * Same as callOpenAI but strips markdown code fences and parses the
 * result as JSON. Throws if the model returns invalid JSON.
 *
 * @param  {string}  prompt
 * @param  {string}  [systemPrompt]
 * @returns {Promise<object>}
 */
async function callOpenAIJSON(prompt, systemPrompt = null) {
  const raw   = await callOpenAI(prompt, systemPrompt);
  const clean = raw.replace(/```json|```/gi, "").trim();

  try {
    return JSON.parse(clean);
  } catch {
    console.error("[openaiClient] ❌ Failed to parse model response as JSON:", raw);
    throw new Error("Model returned invalid JSON. Raw response logged above.");
  }
}

module.exports = { callOpenAI, callOpenAIJSON, MODEL };