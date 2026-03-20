/**
 * tools/reminderTool.js
 * ═══════════════════════════════════════════════════════════════════
 * REMINDER TOOL — Cognitive Workflow Assistant
 *
 * Converts the reporter's formatted task + deadline strings into a
 * concise, human-readable reminder message ready for display or push.
 * ═══════════════════════════════════════════════════════════════════
 */

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Parses the reporter's tasks string (numbered list) into an array
 * of plain task strings.
 *
 * Handles formats like:
 *   "1. Prepare slides\n2. Review PR\n3. Send report"
 *   "- Prepare slides\n- Review PR"
 *   "Prepare slides, Review PR"     ← comma-separated fallback
 */
function parseTasks(tasksStr = "") {
  if (!tasksStr || tasksStr.trim() === "") return [];

  // Prefer line-by-line parsing
  const lines = tasksStr
    .split("\n")
    .map((l) => l.replace(/^[\d]+[.)]\s*|^[-•*]\s*/u, "").trim())
    .filter((l) => l.length > 0);

  if (lines.length > 0) return lines;

  // Fallback: comma-separated
  return tasksStr.split(",").map((t) => t.trim()).filter(Boolean);
}

/**
 * Parses the reporter's deadlines string and builds a lookup map of
 * { taskFragment → deadlineLabel }.
 *
 * Expects lines like:
 *   "1. Prepare slides → EOD Friday"
 *   "2. Review PR      — No deadline set"
 */
function parseDeadlines(deadlinesStr = "") {
  const map = {};
  if (!deadlinesStr || deadlinesStr.trim() === "") return map;

  const lines = deadlinesStr.split("\n").filter(Boolean);

  for (const line of lines) {
    // Split on common deadline separators
    const parts = line.split(/→|—|:|-{2,}/);
    if (parts.length >= 2) {
      const taskPart     = parts[0].replace(/^[\d]+[.)]\s*/u, "").trim().toLowerCase();
      const deadlinePart = parts.slice(1).join(" ").trim();
      if (taskPart && deadlinePart) {
        map[taskPart] = deadlinePart;
      }
    }
  }

  return map;
}

/**
 * Finds the best deadline label for a given task string by looking
 * for a partial match in the deadline map keys.
 */
function findDeadline(task = "", deadlineMap = {}) {
  const taskLower = task.toLowerCase();

  // Exact match first
  if (deadlineMap[taskLower]) return deadlineMap[taskLower];

  // Partial match — task contains a key or key contains part of task
  for (const [key, value] of Object.entries(deadlineMap)) {
    if (taskLower.includes(key) || key.includes(taskLower.slice(0, 12))) {
      return value;
    }
  }

  return null;
}

/**
 * Formats a single task line for the reminder message.
 * Appends the deadline if one is found.
 *
 * e.g. "1. Prepare slides (Due: EOD Friday)"
 */
function formatTaskLine(index, task, deadline) {
  const deadlineTag =
    deadline && !/no deadline/i.test(deadline)
      ? ` (Due: ${deadline})`
      : "";

  return `${index}. ${task}${deadlineTag}`;
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * createReminder(data)
 *
 * Converts the reporter output into a human-readable reminder string.
 *
 * @param  {{ tasks: string, deadlines: string }} data
 * @returns {string}  formatted reminder message
 */
function createReminder(data) {
  const { tasks: tasksStr = "", deadlines: deadlinesStr = "" } = data ?? {};

  // Parse raw strings
  const tasks       = parseTasks(tasksStr);
  const deadlineMap = parseDeadlines(deadlinesStr);

  // ── No tasks case ──────────────────────────────────────────────────────────
  if (tasks.length === 0) {
    console.log("⏰ [reminderTool] No tasks found — returning empty reminder.");
    console.log("⏰ Reminder generated");
    return "No pending tasks.";
  }

  // ── Build reminder lines ───────────────────────────────────────────────────
  const taskLines = tasks.map((task, i) => {
    const deadline = findDeadline(task, deadlineMap);
    return formatTaskLine(i + 1, task, deadline);
  });

  const plural  = tasks.length === 1 ? "task" : "tasks";
  const header  = `You have ${tasks.length} ${plural} pending:`;
  const body    = taskLines.join("\n");
  const reminder = `${header}\n${body}`;

  console.log(`⏰ [reminderTool] Generated reminder for ${tasks.length} task(s).`);
  console.log("⏰ Reminder generated");

  return reminder;
}

module.exports = { createReminder };