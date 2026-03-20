/**
 * MemoryManager — persistent in-memory store with JSON file backup.
 *
 * Stores:
 *   - previousInputs  : raw text history
 *   - extractedTasks  : all tasks ever seen
 *   - detectedPatterns: recurring keywords / entities
 */

const fs = require("fs");
const path = require("path");

const MEMORY_FILE = process.env.MEMORY_FILE || path.join(__dirname, "memory.json");

// ─── In-memory state ─────────────────────────────────────────────────────────
let memoryStore = {
  previousInputs: [],   // [{ id, text, timestamp, hash }]
  extractedTasks: [],   // [{ task, source, timestamp }]
  detectedPatterns: {}, // { keyword: count }
  sessionCount: 0,
};

// ─── Persistence helpers ──────────────────────────────────────────────────────
function loadFromFile() {
  try {
    if (fs.existsSync(MEMORY_FILE)) {
      const raw = fs.readFileSync(MEMORY_FILE, "utf8");
      memoryStore = JSON.parse(raw);
      console.log(`[Memory] Loaded ${memoryStore.previousInputs.length} previous sessions from disk.`);
    }
  } catch (err) {
    console.warn("[Memory] Could not load from file, starting fresh:", err.message);
  }
}

function saveToFile() {
  try {
    const dir = path.dirname(MEMORY_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(MEMORY_FILE, JSON.stringify(memoryStore, null, 2), "utf8");
  } catch (err) {
    console.warn("[Memory] Could not persist to file:", err.message);
  }
}

// ─── Simple text similarity (Jaccard on words) ────────────────────────────────
function similarity(a, b) {
  const setA = new Set(a.toLowerCase().split(/\s+/));
  const setB = new Set(b.toLowerCase().split(/\s+/));
  const intersection = [...setA].filter((w) => setB.has(w)).length;
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** Check if the incoming text is similar to any previously seen input.
 *  Returns { isSimilar: bool, similarity: number, matchedEntry?: object }
 */
function checkSimilarity(text) {
  let best = { isSimilar: false, similarity: 0, matchedEntry: null };
  for (const entry of memoryStore.previousInputs) {
    const score = similarity(text, entry.text);
    if (score > best.similarity) {
      best = { isSimilar: score > 0.35, similarity: score, matchedEntry: entry };
    }
  }
  return best;
}

/** Save a processed session to memory. */
function saveSession({ id, text, tasks, entities, confidence }) {
  memoryStore.sessionCount += 1;

  // Store the input
  memoryStore.previousInputs.push({
    id,
    text,
    timestamp: new Date().toISOString(),
  });

  // Store tasks
  for (const task of tasks || []) {
    if (!memoryStore.extractedTasks.find((t) => t.task === task)) {
      memoryStore.extractedTasks.push({ task, source: id, timestamp: new Date().toISOString() });
    }
  }

  // Update patterns (entity / keyword frequency)
  for (const entity of entities || []) {
    const key = entity.toLowerCase();
    memoryStore.detectedPatterns[key] = (memoryStore.detectedPatterns[key] || 0) + 1;
  }

  // Trim to last 50 inputs to avoid unbounded growth
  if (memoryStore.previousInputs.length > 50) {
    memoryStore.previousInputs = memoryStore.previousInputs.slice(-50);
  }

  saveToFile();
}

/** Return top recurring patterns (entities seen > 1 time). */
function getTopPatterns(limit = 5) {
  return Object.entries(memoryStore.detectedPatterns)
    .filter(([, count]) => count > 1)
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([pattern, count]) => ({ pattern, count }));
}

function getSessionCount() {
  return memoryStore.sessionCount;
}

// Bootstrap
loadFromFile();

module.exports = { checkSimilarity, saveSession, getTopPatterns, getSessionCount };