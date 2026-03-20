/**
 * AGENT 1 — Analyzer
 *
 * Role   : Deeply understand the input text.
 * Output : { summary, keyConcepts, tasks, deadlines, entities }
 */

const { callLLM } = require("../utils/openaiclient.js");

const SYSTEM_PROMPT = `You are the Analyzer Agent in a multi-agent cognitive workflow assistant.
Your job is to deeply understand a piece of text and extract structured information from it.

Always respond with ONLY a valid JSON object — no markdown, no explanation, no extra text.

The JSON must follow this exact schema:
{
  "summary": "A concise 1–2 sentence summary of what the text is about.",
  "keyConcepts": ["concept1", "concept2"],
  "tasks": ["task description 1", "task description 2"],
  "deadlines": [
    { "task": "related task", "deadline": "deadline string or null" }
  ],
  "entities": ["entity1 (type)", "entity2 (type)"]
}

Rules:
- keyConcepts: The 3–6 most important ideas or topics.
- tasks: Actionable items implied or stated in the text.
- deadlines: Map each task to a deadline. Use null if not mentioned.
- entities: Named things like people, meetings, projects, tools, companies, dates, places. Include the type in parentheses.
- Be exhaustive but not redundant.`;

async function analyzerAgent(text) {
  console.log("\n╔══════════════════════════════════════╗");
  console.log("║      AGENT 1: ANALYZER — START       ║");
  console.log("╚══════════════════════════════════════╝");
  console.log(`[Analyzer] Input text (${text.length} chars): "${text.substring(0, 120)}..."`);

  const userPrompt = `Analyze the following text and return structured JSON:\n\n"""${text}"""`;

  const raw = await callLLM(SYSTEM_PROMPT, userPrompt);

  let parsed;
  try {
    // Strip any accidental markdown fences
    const clean = raw.replace(/```json|```/gi, "").trim();
    parsed = JSON.parse(clean);
  } catch (err) {
    console.error("[Analyzer] Failed to parse LLM response as JSON:", raw);
    throw new Error("Analyzer agent returned invalid JSON.");
  }

  // Normalise shape
  const result = {
    summary:     parsed.summary     || "",
    keyConcepts: parsed.keyConcepts || [],
    tasks:       parsed.tasks       || [],
    deadlines:   parsed.deadlines   || [],
    entities:    parsed.entities    || [],
  };

  console.log(`[Analyzer] ✅ Extracted ${result.tasks.length} tasks, ${result.entities.length} entities.`);
  console.log("[Analyzer] Output:", JSON.stringify(result, null, 2));
  return result;
}

module.exports = { analyzerAgent };