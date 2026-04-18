/**
 * =============================================================================
 * API GATEWAY – Express.js Middleware Server
 * =============================================================================
 * Role:
 *   - Acts as the middleman between the Python AI Engine and the React frontend.
 *   - Polls the FastAPI `/predict` endpoint every 60 seconds.
 *   - Caches the latest successful response in memory.
 *   - Exposes GET /api/volatility-status for the frontend.
 *
 * Port: 3000
 * =============================================================================
 */

const express = require("express");
const axios = require("axios");
const cors = require("cors");

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
const PORT = 3000;
const AI_ENGINE_URL = "http://127.0.0.1:5000/predict";
const POLLING_INTERVAL_MS = 60 * 1000; // 60 seconds

// ---------------------------------------------------------------------------
// In-Memory Cache
// ---------------------------------------------------------------------------

/**
 * Cached response from the AI Engine.
 * Structure mirrors the JSON returned by the /predict endpoint:
 *   {
 *     current_volatility_pct: number,
 *     predicted_state: string,
 *     confidence: number,
 *     probabilities: object,
 *     timestamp: string (ISO 8601),
 *     last_fetched: string (ISO 8601)   ← added by this gateway
 *   }
 */
let cachedData = null;

/**
 * Tracks whether the gateway has successfully connected to the AI Engine
 * at least once. Useful for distinguishing "initializing" from "errored".
 */
let isEngineReachable = false;

// ---------------------------------------------------------------------------
// Polling Logic
// ---------------------------------------------------------------------------

/**
 * fetchFromAIEngine()
 * Sends a GET request to the Python FastAPI server and updates the cache.
 *
 * Error handling:
 *   - Network errors (ECONNREFUSED, timeout) are logged but do NOT crash
 *     the gateway. The stale cache continues to be served.
 *   - If the AI Engine returns a 503 (pipeline initializing), we log and skip.
 */
async function fetchFromAIEngine() {
  try {
    console.log(
      `[${new Date().toISOString()}] Polling AI Engine at ${AI_ENGINE_URL} …`
    );

    const response = await axios.get(AI_ENGINE_URL, {
      timeout: 30000, // 30-second timeout (model can be slow on first call)
    });

    // The AI Engine returns a tuple (body, status_code) for 503 errors,
    // but Axios will only enter this branch for 2xx responses.
    if (response.data && response.data.current_volatility_pct !== undefined) {
      cachedData = {
        ...response.data,
        last_fetched: new Date().toISOString(),
      };
      isEngineReachable = true;
      console.log(
        `[${new Date().toISOString()}] ✓ Cache updated – ` +
        `Volatility: ${cachedData.current_volatility_pct}% | ` +
        `Regime: ${cachedData.predicted_state}`
      );
    } else {
      // AI Engine returned 200 but the body indicates it's still initializing
      console.warn(
        `[${new Date().toISOString()}] ⚠ AI Engine responded but pipeline is not ready yet.`
      );
    }
  } catch (error) {
    // ----- Granular error handling -----
    if (error.code === "ECONNREFUSED") {
      console.error(
        `[${new Date().toISOString()}] ✗ AI Engine is not running at ${AI_ENGINE_URL}. ` +
        `Will retry in ${POLLING_INTERVAL_MS / 1000}s.`
      );
    } else if (error.code === "ETIMEDOUT" || error.code === "ECONNABORTED") {
      console.error(
        `[${new Date().toISOString()}] ✗ Request to AI Engine timed out. ` +
        `It may be loading historical data.`
      );
    } else if (error.response) {
      // The AI Engine returned a non-2xx status code
      console.error(
        `[${new Date().toISOString()}] ✗ AI Engine returned HTTP ${error.response.status}: ` +
        JSON.stringify(error.response.data)
      );
    } else {
      console.error(
        `[${new Date().toISOString()}] ✗ Unexpected error polling AI Engine:`,
        error.message
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Express App Setup
// ---------------------------------------------------------------------------
const app = express();

// --- CORS Middleware ---
// Allow requests from the React dev server (port 5173) and any other origin
app.use(
  cors({
    origin: "*",
    methods: ["GET"],
    allowedHeaders: ["Content-Type"],
  })
);

// --- JSON body parsing (not strictly needed for GET-only, but good practice) ---
app.use(express.json());

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

/**
 * GET /api/volatility-status
 *
 * Returns the cached volatility & regime data from the AI Engine.
 *
 * Responses:
 *   200 – Cached data available
 *   503 – No data available yet (engine still initializing or unreachable)
 */
app.get("/api/volatility-status", (req, res) => {
  if (cachedData) {
    return res.status(200).json({
      success: true,
      data: cachedData,
    });
  }

  // No cached data – return 503 with a helpful message
  return res.status(503).json({
    success: false,
    error: isEngineReachable
      ? "AI Engine is initializing. Data will be available shortly."
      : "AI Engine is not reachable. Please ensure it is running on port 5000.",
  });
});

/**
 * GET /api/health
 *
 * Health-check endpoint for monitoring / orchestration.
 */
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    ai_engine_reachable: isEngineReachable,
    has_cached_data: cachedData !== null,
    last_fetched: cachedData ? cachedData.last_fetched : null,
  });
});

// ---------------------------------------------------------------------------
// Start Server & Polling
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log("=".repeat(60));
  console.log(`  API Gateway running on http://localhost:${PORT}`);
  console.log(`  Polling AI Engine at ${AI_ENGINE_URL} every ${POLLING_INTERVAL_MS / 1000}s`);
  console.log("=".repeat(60));

  // Perform the first fetch immediately on startup
  fetchFromAIEngine();

  // Then poll at the configured interval
  setInterval(fetchFromAIEngine, POLLING_INTERVAL_MS);
});