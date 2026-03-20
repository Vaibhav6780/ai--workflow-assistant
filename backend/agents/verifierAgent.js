/**
 * AGENT 2 — Verifier
 *
 * Role   : Validate and improve the Analyzer's output.
 * Output : { tasks, deadlines, confidence, improvements }
 */

const { callLLM } = require("../utils/openaiclient.js");
const memory = require("../memory/memoryManager");

const SYSTEM_PROMPT = `You are the Verifier Agent in a multi-agent cognitive workflow assistant.
You receive structured output from the Analyzer Agent and must:
1. Remove duplicate or trivial tasks.
2. Rewrite vague tasks to be clear and actionable (verb + object).
3. Predict missing deadlines using context clues (e.g., "by end of week", "next Monday").
4. Assign a confidence score (0–100) reflecting how structured and clear the data is.

Always respond with ONLY a valid JSON object — no markdown, no explanation.

Schema:
{
  "tasks": ["refined task 1", "refined task 2"],
  "deadlines": [
    { "task": "refined task", "deadline": "predicted or confirmed deadline string", "predicted": true/false }
  ],
  "confidence": 85,
  "improvements": ["description of change made 1", "description of change 2"]
}

Confidence scoring guide:
- 90–100 : Very clear, well-structured text with explicit tasks and deadlines.
- 70–89  : Mostly clear, some tasks needed inference.
- 50–69  : Moderate ambiguity, several deadlines predicted.
- 30–49  : High ambiguity, many inferences required.
- 0–29   : Very vague, minimal structure found.`;

// Heuristic confidence boost rules (applied on top of LLM score)
function applyHeuristicBoosts(score, analyzerOutput, similarityResult) {
  let adjusted = score;

  // Boost if memory recognises a similar pattern
  if (similarityResult.isSimilar) {
    adjusted = Math.min(100, adjusted + Math.round(similarityResult.similarity * 15));
    console.log(`[Verifier] +${Math.round(similarityResult.similarity * 15)} confidence — similar past input found.`);
  }

  // Penalise for very few tasks
  if (analyzerOutput.tasks.length === 0) {
    adjusted = Math.max(0, adjusted - 20);
    console.log("[Verifier] -20 confidence — no tasks extracted.");
  }

  // Boost for clear entities
  if (analyzerOutput.entities.length >= 3) {
    adjusted = Math.min(100, adjusted + 5);
    console.log("[Verifier] +5 confidence — rich entity set.");
  }

  return Math.round(adjusted);
}

async function verifierAgent(analyzerOutput, originalText, similarityResult) {
  console.log("\n╔══════════════════════════════════════╗");
  console.log("║      AGENT 2: VERIFIER — START       ║");
  console.log("╚══════════════════════════════════════╝");
  console.log(`[Verifier] Validating ${analyzerOutput.tasks.length} tasks…`);

  const userPrompt = `
Original input text:
"""${originalText}"""

Analyzer output to verify and improve:
${JSON.stringify(analyzerOutput, null, 2)}

Return the refined, verified JSON.`;

  const raw = await callLLM(SYSTEM_PROMPT, userPrompt);

  let parsed;
  try {
    const clean = raw.replace(/```json|```/gi, "").trim();
    parsed = JSON.parse(clean);
  } catch (err) {
    console.error("[Verifier] Failed to parse LLM response:", raw);
    throw new Error("Verifier agent returned invalid JSON.");
  }

  // Apply heuristic adjustments to confidence
  const finalConfidence = applyHeuristicBoosts(
    parsed.confidence || 50,
    analyzerOutput,
    similarityResult
  );

  const result = {
    tasks:        parsed.tasks        || analyzerOutput.tasks,
    deadlines:    parsed.deadlines    || analyzerOutput.deadlines,
    confidence:   finalConfidence,
    improvements: parsed.improvements || [],
  };

  console.log(`[Verifier] ✅ Final confidence: ${result.confidence}/100`);
  console.log(`[Verifier] Improvements made: ${result.improvements.length}`);
  console.log("[Verifier] Output:", JSON.stringify(result, null, 2));
  return result;
}

module.exports = { verifierAgent };