/**
 * AGENT 3 — Reporter
 *
 * Role   : Format the verified output into a clean, human-readable response
 *          ready for a frontend to display.
 * Output : { summary, tasks, deadlines, confidence, suggestions }
 */

const { callLLM } = require("../utils/openaiclient.js");

const SYSTEM_PROMPT = `You are the Reporter Agent in a multi-agent cognitive workflow assistant.
You receive verified, structured workflow data and must transform it into polished, 
human-readable text suitable for a productivity dashboard.

Always respond with ONLY a valid JSON object — no markdown, no extra text.

Schema:
{
  "summary": "One paragraph summary (2–4 sentences) that feels warm and professional.",
  "tasks": "A numbered list of tasks as a single string, each on its own line. Example: '1. Do X\\n2. Do Y'",
  "deadlines": "A clear string showing each task paired with its deadline. Use 'No deadline set' if null.",
  "confidence": <pass through the numeric confidence score>,
  "suggestions": "2–3 actionable suggestions to improve workflow or address gaps, as a single readable string."
}

Tone: Professional, concise, motivating. Like a smart executive assistant.`;

async function reporterAgent(analyzerOutput, verifierOutput, similarityResult, topPatterns) {
  console.log("\n╔══════════════════════════════════════╗");
  console.log("║      AGENT 3: REPORTER — START       ║");
  console.log("╚══════════════════════════════════════╝");
  console.log("[Reporter] Formatting final output…");

  const memoryNote = similarityResult.isSimilar
    ? `Note: This input is similar to a previous session (${Math.round(similarityResult.similarity * 100)}% match). Mention this briefly in suggestions.`
    : "";

  const patternNote = topPatterns.length > 0
    ? `Recurring patterns in this user's history: ${topPatterns.map((p) => p.pattern).join(", ")}. Reference them if relevant.`
    : "";

  const userPrompt = `
Analyzer summary:
"""${analyzerOutput.summary}"""

Verified tasks:
${JSON.stringify(verifierOutput.tasks, null, 2)}

Verified deadlines:
${JSON.stringify(verifierOutput.deadlines, null, 2)}

Confidence score: ${verifierOutput.confidence}

Verifier improvements:
${verifierOutput.improvements.join("\n")}

${memoryNote}
${patternNote}

Format this into the final Reporter JSON.`;

  const raw = await callLLM(SYSTEM_PROMPT, userPrompt);

  let parsed;
  try {
    const clean = raw.replace(/```json|```/gi, "").trim();
    parsed = JSON.parse(clean);
  } catch (err) {
    console.error("[Reporter] Failed to parse LLM response:", raw);
    throw new Error("Reporter agent returned invalid JSON.");
  }

  const result = {
    summary:     parsed.summary     || analyzerOutput.summary,
    tasks:       parsed.tasks       || verifierOutput.tasks.map((t, i) => `${i + 1}. ${t}`).join("\n"),
    deadlines:   parsed.deadlines   || "",
    confidence:  verifierOutput.confidence,
    suggestions: parsed.suggestions || "",
  };

  console.log("[Reporter] ✅ Final formatted report ready.");
  console.log("[Reporter] Output:", JSON.stringify(result, null, 2));
  return result;
}

module.exports = { reporterAgent };