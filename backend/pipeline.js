/**
 * pipeline.js
 * ═══════════════════════════════════════════════════════════════════
 * CORE ORCHESTRATOR — Cognitive Workflow Assistant
 *
 * Multi-agent reasoning pipeline:
 *   Input → Analyzer → Verifier → Reporter → Memory → Tools → Response
 * ═══════════════════════════════════════════════════════════════════
 */

const { analyzerAgent  } = require("./agents/analyzerAgent");
const { verifierAgent  } = require("./agents/verifierAgent");
const { reporterAgent  } = require("./agents/reporterAgent");
const memoryManager      = require("./memory/memoryManager");
const { createCalendarEvent } = require("./tools/calendarTool");
const { createReminder      } = require("./tools/reminderTool");

// ─── Logging helpers ──────────────────────────────────────────────────────────

const STAGES = {
  PIPELINE:  "PIPELINE",
  ANALYZER:  "ANALYZER",
  VERIFIER:  "VERIFIER",
  REPORTER:  "REPORTER",
  MEMORY:    "MEMORY",
  TOOLS:     "TOOLS",
};

function log(stage, message, data = null) {
  const timestamp = new Date().toISOString();
  const prefix    = `[${timestamp}] [${stage.padEnd(8)}]`;
  console.log(`${prefix} ${message}`);
  if (data !== null) {
    console.log(`${" ".repeat(prefix.length)} ↳`, JSON.stringify(data, null, 2));
  }
}

function logDivider(label = "") {
  const line = "═".repeat(60);
  console.log(`\n${line}`);
  if (label) console.log(`  ${label}`);
  console.log(`${line}\n`);
}

// ─── Validation helpers ───────────────────────────────────────────────────────

function validateAnalyzerOutput(output) {
  if (!output || typeof output !== "object") throw new Error("Analyzer returned no output.");
  if (typeof output.summary !== "string")     throw new Error("Analyzer: missing 'summary'.");
  if (!Array.isArray(output.tasks))           throw new Error("Analyzer: 'tasks' must be an array.");
  if (!Array.isArray(output.deadlines))       throw new Error("Analyzer: 'deadlines' must be an array.");
  if (!Array.isArray(output.entities))        throw new Error("Analyzer: 'entities' must be an array.");
}

function validateVerifierOutput(output) {
  if (!output || typeof output !== "object")  throw new Error("Verifier returned no output.");
  if (!Array.isArray(output.tasks))           throw new Error("Verifier: 'tasks' must be an array.");
  if (!Array.isArray(output.deadlines))       throw new Error("Verifier: 'deadlines' must be an array.");
  if (typeof output.confidence !== "number")  throw new Error("Verifier: 'confidence' must be a number.");
  if (output.confidence < 0 || output.confidence > 100) {
    throw new Error("Verifier: 'confidence' must be between 0 and 100.");
  }
}

function validateReporterOutput(output) {
  if (!output || typeof output !== "object")    throw new Error("Reporter returned no output.");
  if (typeof output.summary     !== "string")   throw new Error("Reporter: missing 'summary'.");
  if (typeof output.tasks       !== "string")   throw new Error("Reporter: 'tasks' must be a formatted string.");
  if (typeof output.deadlines   !== "string")   throw new Error("Reporter: 'deadlines' must be a formatted string.");
  if (typeof output.confidence  !== "number")   throw new Error("Reporter: 'confidence' must be a number.");
  if (typeof output.suggestions !== "string")   throw new Error("Reporter: missing 'suggestions'.");
}

// ─── Meeting / time entity detection ─────────────────────────────────────────

const MEETING_KEYWORDS = [
  "meeting", "sync", "standup", "call", "conference",
  "interview", "session", "demo", "presentation", "review",
  "am", "pm", "today", "tomorrow", "monday", "tuesday",
  "wednesday", "thursday", "friday", "saturday", "sunday",
  "next week", "this week", "eod", "noon", "midnight",
];

function hasMeetingOrTimeEntity(entities = [], text = "") {
  const haystack = [
    ...entities.map((e) => (typeof e === "string" ? e : JSON.stringify(e))),
    text,
  ]
    .join(" ")
    .toLowerCase();

  return MEETING_KEYWORDS.some((kw) => haystack.includes(kw));
}

// ─── MAIN PIPELINE ────────────────────────────────────────────────────────────

/**
 * processWithAgents(text)
 *
 * Orchestrates the full multi-agent pipeline and returns a structured
 * response ready for the frontend.
 *
 * @param  {string} text  — raw user input
 * @returns {Promise<object>} final workflow response
 */
async function processWithAgents(text) {
  // ── Initialise state ──────────────────────────────────────────────────────
  let analyzed      = null;
  let verified      = null;
  let reported      = null;
  let calendarEvent = null;
  let reminder      = null;
  let currentStage  = "INIT";

  logDivider("🧠  COGNITIVE WORKFLOW PIPELINE — START");
  log(STAGES.PIPELINE, "Starting AI pipeline...");
  log(STAGES.PIPELINE, `Input length: ${text.length} characters.`);

  try {

    // ══════════════════════════════════════════════════════════════════════════
    // STEP 1 — ANALYZER AGENT
    // Deeply understands the raw input and extracts structured data.
    // ══════════════════════════════════════════════════════════════════════════
    currentStage = "ANALYZER";
    logDivider("Step 1 · Analyzer Agent");

    analyzed = await analyzerAgent(text);
    validateAnalyzerOutput(analyzed);

    log(STAGES.ANALYZER, "Analyzer completed", {
      tasksFound:    analyzed.tasks.length,
      deadlineCount: analyzed.deadlines.length,
      entityCount:   analyzed.entities.length,
    });


    // ══════════════════════════════════════════════════════════════════════════
    // STEP 2 — VERIFIER AGENT
    // Cleans, deduplicates, improves deadlines, and scores confidence.
    // ══════════════════════════════════════════════════════════════════════════
    currentStage = "VERIFIER";
    logDivider("Step 2 · Verifier Agent");

    verified = await verifierAgent(analyzed);
    validateVerifierOutput(verified);

    log(STAGES.VERIFIER, "Verifier completed", {
      cleanedTasks:  verified.tasks.length,
      confidence:    `${verified.confidence}/100`,
    });


    // ══════════════════════════════════════════════════════════════════════════
    // STEP 3 — REPORTER AGENT
    // Formats the verified data into human-readable frontend output.
    // ══════════════════════════════════════════════════════════════════════════
    currentStage = "REPORTER";
    logDivider("Step 3 · Reporter Agent");

    reported = await reporterAgent(verified);
    validateReporterOutput(reported);

    log(STAGES.REPORTER, "Reporter completed", {
      summaryLength:     reported.summary.length,
      suggestionsLength: reported.suggestions.length,
    });


    // ══════════════════════════════════════════════════════════════════════════
    // STEP 4 — MEMORY INTEGRATION
    // Persist this session; check for similar historical inputs.
    // ══════════════════════════════════════════════════════════════════════════
    currentStage = "MEMORY";
    logDivider("Step 4 · Memory Integration");

    // Save current session
    memoryManager.save({
      input:      text,
      summary:    reported.summary,
      tasks:      verified.tasks,
      deadlines:  verified.deadlines,
      confidence: verified.confidence,
      timestamp:  new Date().toISOString(),
    });

    // Check for similar past inputs
    const similar = memoryManager.findSimilar(text);

    if (similar) {
      log(STAGES.MEMORY, "Similar input found in memory — boosting confidence and adding note.", {
        matchedAt: similar.timestamp,
      });

      // Append memory note to suggestions
      reported.suggestions = [
        reported.suggestions,
        "💡 This input is similar to previous entries — patterns recognised from your history.",
      ]
        .filter(Boolean)
        .join(" ");

      // Slight confidence boost (cap at 100)
      reported.confidence = Math.min(100, reported.confidence + 5);
      verified.confidence = reported.confidence;

      log(STAGES.MEMORY, `Confidence adjusted to ${reported.confidence}/100 after memory boost.`);
    } else {
      log(STAGES.MEMORY, "No similar input found. Fresh session stored.");
    }

    log(STAGES.MEMORY, "Memory updated");


    // ══════════════════════════════════════════════════════════════════════════
    // STEP 5 — TOOL EXECUTION
    // Simulate real-world integrations: Calendar and Reminder tools.
    // ══════════════════════════════════════════════════════════════════════════
    currentStage = "TOOLS";
    logDivider("Step 5 · Tool Execution");

    // ── Calendar Tool ────────────────────────────────────────────────────────
    if (hasMeetingOrTimeEntity(analyzed.entities, text)) {
      log(STAGES.TOOLS, "Meeting or time entity detected — creating calendar event.");
      calendarEvent = createCalendarEvent(reported);
      log(STAGES.TOOLS, "Calendar event created.", { calendarEvent });
    } else {
      log(STAGES.TOOLS, "No meeting/time entity found — skipping calendar event.");
      calendarEvent = null;
    }

    // ── Reminder Tool ────────────────────────────────────────────────────────
    log(STAGES.TOOLS, "Generating task reminders.");
    reminder = createReminder(reported);
    log(STAGES.TOOLS, "Reminder created.", { reminder });

    log(STAGES.TOOLS, "Tools executed");


    // ══════════════════════════════════════════════════════════════════════════
    // STEP 6 — FINAL RESPONSE
    // Assemble and return the structured response for the frontend.
    // ══════════════════════════════════════════════════════════════════════════
    logDivider("✅  PIPELINE COMPLETE");

    const finalResponse = {
      summary:     reported.summary,
      tasks:       reported.tasks,
      deadlines:   reported.deadlines,
      confidence:  reported.confidence,
      suggestions: reported.suggestions,
      actions: {
        calendarEvent: calendarEvent ?? "No meeting detected — calendar event not created.",
        reminder:      reminder      ?? "No reminders generated.",
      },
    };

    log(STAGES.PIPELINE, "Final response assembled. Pipeline finished successfully.");
    console.log("\n");

    return finalResponse;

  } catch (err) {
    // ── Structured error handling ─────────────────────────────────────────
    logDivider(`❌  PIPELINE ERROR — Stage: ${currentStage}`);
    log(STAGES.PIPELINE, `Error in stage [${currentStage}]: ${err.message}`);
    console.error(err);

    throw new Error(
      `Pipeline failed at stage "${currentStage}": ${err.message}`
    );
  }
}

module.exports = { processWithAgents };