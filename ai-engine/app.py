"""
=============================================================================
AI ENGINE – FastAPI Server for BTC/USDT Volatility & Regime Prediction
=============================================================================
Port: 5000
=============================================================================
"""

import os
import sys
import json
import logging
import traceback
from datetime import datetime, timezone, timedelta
from contextlib import asynccontextmanager

import numpy as np
import pandas as pd
import joblib
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.background import BackgroundScheduler

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("ai-engine")

# ---------------------------------------------------------------------------
# Project root (one level above ai-engine/)
# ---------------------------------------------------------------------------
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, PROJECT_ROOT)

from utils.features import generate_features, merge_timeframes
from utils.fetch_binance_klines import fetch_binance_klines

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
MODEL_FOLDER = os.path.join(PROJECT_ROOT, "models")
SYMBOL = "BTCUSDT"
MAIN_TF = "5m"
CONTEXT_TFS = ["1m", "15m"]
TIME_STEPS = 64
HISTORY_DAYS = 200  # 200 days of history for full technical indicators
ANNUALISATION_FACTOR = np.sqrt(365 * 288)


# ===========================================================================
# Pipeline
# ===========================================================================
class LiveInferencePipeline:
    def __init__(self, model_path, scaler_path, metadata_path):
        logger.info("Initializing pipeline …")

        # 1. Load model (pure NumPy implementation, no TensorFlow!)
        from utils.numpy_model import NumpyRegimeModel
        self.model = NumpyRegimeModel(model_path)
        logger.info("✓ LSTM model loaded (NumPy Engine).")

        # 2. Load scaler
        self.scaler = joblib.load(scaler_path)
        logger.info("✓ Scaler loaded.")

        # 3. Load metadata
        with open(metadata_path, "r") as f:
            self.metadata = json.load(f)
        self.feature_cols = self.metadata["features"]
        self.regime_map = {int(v): k for k, v in self.metadata["regime_map"].items()}
        logger.info(f"✓ Metadata loaded – {len(self.feature_cols)} features.")

        # 4. Prefill data
        self.data_store = {}
        self._prefill_data()

        # 5. Result cache
        self.latest_result = None
        self.run_prediction_cycle()

    def _prefill_data(self):
        logger.info(f"Fetching {HISTORY_DAYS} days of historical data …")
        start_dt = datetime.now() - timedelta(days=HISTORY_DAYS)
        start_ms = int(start_dt.timestamp() * 1000)

        for tf in [MAIN_TF] + CONTEXT_TFS:
            logger.info(f"  Fetching {tf} …")
            df = fetch_binance_klines(SYMBOL, tf, start_time_ms=start_ms)
            self.data_store[tf] = df
            logger.info(f"  → {tf}: {len(df)} candles")

        logger.info("✓ Historical data loaded.")

    def _calculate_volatility(self, close_series):
        log_returns = np.log(close_series / close_series.shift(1)).dropna()
        if len(log_returns) < 2:
            return 0.0
        recent = log_returns.tail(20)
        vol = recent.std() * ANNUALISATION_FACTOR * 100
        return round(float(vol), 2)

    def run_prediction_cycle(self):
        logger.info("─── Prediction cycle ───")
        try:
            # Incremental refresh
            for tf in [MAIN_TF] + CONTEXT_TFS:
                last_ms = int(self.data_store[tf]["t"].iloc[-1].timestamp() * 1000)
                new = fetch_binance_klines(SYMBOL, tf, start_time_ms=last_ms)
                if not new.empty:
                    combined = pd.concat([self.data_store[tf], new], ignore_index=True)
                    self.data_store[tf] = combined.drop_duplicates(subset="t", keep="last")

            # Trim old data
            cutoff = datetime.now() - timedelta(days=HISTORY_DAYS)
            for tf in [MAIN_TF] + CONTEXT_TFS:
                self.data_store[tf] = self.data_store[tf][self.data_store[tf]["t"] >= cutoff]

            # Feature engineering
            main_df = self.data_store[MAIN_TF]
            context_dfs = {tf: self.data_store[tf] for tf in CONTEXT_TFS}
            merged_df = merge_timeframes(MAIN_TF, main_df, context_dfs)
            features_df = generate_features(merged_df, main_tf=MAIN_TF, context_tfs=CONTEXT_TFS)

            if len(features_df) < TIME_STEPS:
                logger.warning(f"Not enough data: {len(features_df)}/{TIME_STEPS}")
                return

            # Predict
            final = features_df[self.feature_cols]
            seq = final.tail(TIME_STEPS)
            scaled = self.scaler.transform(seq)
            inp = np.expand_dims(scaled, axis=0)

            probs = self.model.predict(inp)[0]
            idx = int(np.argmax(probs))
            regime = self.regime_map.get(idx, "Unknown")
            conf = round(float(probs[idx]), 4)

            probabilities = {
                name: round(float(probs[i]), 4)
                for name, i in self.metadata["regime_map"].items()
            }

            vol = self._calculate_volatility(self.data_store[MAIN_TF]["c"])

            self.latest_result = {
                "current_volatility_pct": vol,
                "predicted_state": regime,
                "confidence": conf,
                "probabilities": probabilities,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }

            logger.info(f"✓ {regime} (conf={conf:.2%}) | Vol: {vol}%")

        except Exception as e:
            logger.error(f"Prediction failed: {e}")
            traceback.print_exc()


# ===========================================================================
# App Lifespan
# ===========================================================================
pipeline = None
scheduler = None


@asynccontextmanager
async def lifespan(app):
    global pipeline, scheduler

    logger.info("🚀  Starting AI Engine …")

    model_path = os.path.join(MODEL_FOLDER, "lstm_regime_model.keras")
    scaler_path = os.path.join(MODEL_FOLDER, "scaler.joblib")
    meta_path = os.path.join(MODEL_FOLDER, "lstm_model_metadata.json")

    for f in [model_path, scaler_path, meta_path]:
        if not os.path.exists(f):
            logger.error(f"Missing: {f}")
            raise FileNotFoundError(f)

    pipeline = LiveInferencePipeline(model_path, scaler_path, meta_path)

    scheduler = BackgroundScheduler(daemon=True)
    scheduler.add_job(pipeline.run_prediction_cycle, "interval", minutes=5)
    scheduler.start()
    logger.info("✓ Scheduler started (every 5 min).")

    yield

    if scheduler:
        scheduler.shutdown(wait=False)


# ===========================================================================
# FastAPI
# ===========================================================================
app = FastAPI(title="BTC/USDT Volatility AI Engine", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/predict")
async def predict():
    if pipeline is None or pipeline.latest_result is None:
        return JSONResponse(status_code=503, content={"error": "Initializing…"})
    return pipeline.latest_result


@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "ready": pipeline is not None and pipeline.latest_result is not None,
    }


# ===========================================================================
# Entrypoint
# ===========================================================================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=5000,
        log_level="info",
    )
