/**
 * tools/calendarTool.js
 * ═══════════════════════════════════════════════════════════════════
 * CALENDAR TOOL — Cognitive Workflow Assistant
 *
 * Simulates calendar event creation when a meeting or scheduled
 * activity is detected in the pipeline's reported output.
 * ═══════════════════════════════════════════════════════════════════
 */

// ─── Detection config ─────────────────────────────────────────────────────────

const MEETING_KEYWORDS = [
  "meeting",
  "call",
  "discussion",
  "review",
  "sync",
  "standup",
  "conference",
  "interview",
  "session",
  "demo",
  "presentation",
  "catch-up",
  "catchup",
  "huddle",
  "workshop",
  "webinar",
  "briefing",
  "check-in",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Checks whether the combined text of summary + tasks + deadlines
 * contains any meeting / scheduling keyword.
 */
function detectsMeeting(summary = "", tasks = "", deadlines = "") {
  const haystack = `${summary} ${tasks} ${deadlines}`.toLowerCase();
  return MEETING_KEYWORDS.some((kw) => haystack.includes(kw));
}

/**
 * Extracts the most relevant meeting keyword found in the text
 * and builds a short, human-readable event title from the summary.
 *
 * e.g. "Team review session for Q4 roadmap" → "Q4 Roadmap Review"
 */
function buildTitle(summary = "") {
  // Try to find a keyword that appears in the summary for a richer title
  const lower = summary.toLowerCase();
  const found = MEETING_KEYWORDS.find((kw) => lower.includes(kw));
  const type  = found ? found.charAt(0).toUpperCase() + found.slice(1) : "Event";

  // Use first ~6 meaningful words of summary as context
  const words = summary
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 4)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return words ? `${type}: ${words}` : `Scheduled ${type}`;
}

/**
 * Resolves the best event date.
 * Prefers the first parseable deadline string; falls back to today.
 */
function resolveEventDate(deadlines = "") {
  if (!deadlines || deadlines.trim() === "" || deadlines === "No deadlines set") {
    return new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year:    "numeric",
      month:   "long",
      day:     "numeric",
    });
  }

  // Extract the first line of the deadlines string as the nearest one
  const firstLine = deadlines.split("\n")[0].trim();
  return firstLine || new Date().toLocaleDateString();
}

/**
 * Builds a concise event description from the tasks string.
 */
function buildDescription(tasks = "") {
  if (!tasks || tasks.trim() === "") {
    return "Refer to workflow analysis for agenda items.";
  }

  const preview = tasks
    .split("\n")
    .slice(0, 3)           // show at most 3 tasks in the description
    .join("\n")
    .trim();

  const total = (tasks.match(/^\d+\./gm) || []).length;
  const note  = total > 3 ? `\n…and ${total - 3} more task(s).` : "";

  return `Agenda / action items:\n${preview}${note}`;
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * createCalendarEvent(data)
 *
 * Inspects the reporter output for scheduling intent and returns a
 * mock calendar event object, or null if none is detected.
 *
 * @param  {{ summary: string, tasks: string, deadlines: string }} data
 * @returns {{ title: string, date: string, description: string } | null}
 */
function createCalendarEvent(data) {
  const { summary = "", tasks = "", deadlines = "" } = data ?? {};

  // Guard — nothing to work with
  if (!summary && !tasks && !deadlines) {
    console.log("📅 [calendarTool] No data provided — skipping event creation.");
    return null;
  }

  // Detection gate
  if (!detectsMeeting(summary, tasks, deadlines)) {
    console.log("📅 [calendarTool] No meeting-related content detected — skipping.");
    return null;
  }

  // Build the event
  const event = {
    title:       buildTitle(summary),
    date:        resolveEventDate(deadlines),
    description: buildDescription(tasks),
    createdAt:   new Date().toISOString(),
    source:      "Cognitive Workflow Assistant (simulated)",
  };

  console.log("📅 Calendar event created:", event.title, "→", event.date);

  return event;
}

module.exports = { createCalendarEvent };