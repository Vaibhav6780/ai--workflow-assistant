/**
 * server.js — Express entry point for the Cognitive Workflow Assistant.
 *
 * Routes:
 *   POST /analyze        — main pipeline
 *   GET  /health         — health check
 *   GET  /memory/stats   — memory statistics
 */

require("dotenv").config();

const express = require("express");
const cors    = require("cors");
const { processWithAgents } = require("./pipeline");
const memory                = require("./memory/memoryManager");

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Request logger
app.use((req, res, next) => {
  console.log(`[Server] ${req.method} ${req.path} — ${new Date().toISOString()}`);
  next();
});

// ─── Routes ───────────────────────────────────────────────────────────────────

/**
 * GET /health
 * Simple health check for deployment / monitoring.
 */
app.get("/health", (req, res) => {
  res.json({
    status:    "ok",
    service:   "Cognitive Workflow Assistant",
    version:   "1.0.0",
    timestamp: new Date().toISOString(),
    sessions:  memory.getSessionCount(),
  });
});

/**
 * GET /memory/stats
 * Returns memory statistics — top patterns, session count.
 */
app.get("/memory/stats", (req, res) => {
  res.json({
    sessionCount: memory.getSessionCount(),
    topPatterns:  memory.getTopPatterns(10),
  });
});

/**
 * POST /analyze
 * Body: { text: string }
 *
 * Runs the full multi-agent pipeline and returns the final response.
 */
app.post("/analyze", async (req, res) => {
  const { text } = req.body;

  // ── Validation ──────────────────────────────────────────────────────────
  if (!text || typeof text !== "string") {
    return res.status(400).json({
      error: "Bad Request",
      message: 'Request body must include a "text" field (string).',
    });
  }

  const trimmed = text.trim();
  if (trimmed.length < 5) {
    return res.status(400).json({
      error: "Bad Request",
      message: "Text is too short to analyze. Provide at least a sentence.",
    });
  }

  if (trimmed.length > 10000) {
    return res.status(400).json({
      error: "Bad Request",
      message: "Text exceeds maximum length of 10,000 characters.",
    });
  }

  // ── Pipeline ─────────────────────────────────────────────────────────────
  try {
    const result = await processWithAgents(trimmed);
    return res.status(200).json(result);
  } catch (err) {
    console.error("[Server] Pipeline error:", err.message);

    // Surface LLM provider errors gracefully
    if (err.status === 401 || err.message?.includes("API key")) {
      return res.status(500).json({
        error: "AI Provider Error",
        message: "Invalid or missing API key. Check your .env file.",
      });
    }

    return res.status(500).json({
      error:   "Internal Server Error",
      message: err.message || "An unexpected error occurred in the pipeline.",
    });
  }
});

// ─── 404 catch-all ────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: "Not Found", message: `Route ${req.path} does not exist.` });
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log("\n╔═══════════════════════════════════════════════════════╗");
  console.log("║   🧠 Cognitive Workflow Assistant — Server Started     ║");
  console.log("╠═══════════════════════════════════════════════════════╣");
  console.log(`║   Listening on  http://localhost:${PORT}                  ║`);
  console.log("║   POST /analyze — run the multi-agent pipeline         ║");
  console.log("║   GET  /health  — service health check                 ║");
  console.log("║   GET  /memory/stats — memory & pattern stats          ║");
  console.log("╚═══════════════════════════════════════════════════════╝\n");
});

module.exports = app;