import os
import sys
import numpy as np
import pandas as pd
import joblib
import json
from datetime import datetime, timedelta
import warnings

warnings.filterwarnings('ignore')

# Add project root to path
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, PROJECT_ROOT)

from utils.features import generate_features, merge_timeframes
from utils.fetch_binance_klines import fetch_binance_klines
from utils.numpy_model import NumpyRegimeModel

print("Loading Real-Time Evaluation Harness...")

# Config
MODEL_FOLDER = os.path.join(PROJECT_ROOT, "models")
SYMBOL = "BTCUSDT"
MAIN_TF = "5m"
CONTEXT_TFS = ["1m", "15m"]
TIME_STEPS = 64
DAYS_TO_EVALUATE = 10 # Let's evaluate the last 10 days

# Load Model
model_path = os.path.join(MODEL_FOLDER, "lstm_regime_model.keras")
scaler_path = os.path.join(MODEL_FOLDER, "scaler.joblib")
meta_path = os.path.join(MODEL_FOLDER, "lstm_model_metadata.json")

print("\n1. Initializing pure-NumPy inference engine...")
model = NumpyRegimeModel(model_path)
scaler = joblib.load(scaler_path)

with open(meta_path, "r") as f:
    metadata = json.load(f)
feature_cols = metadata["features"]
regime_map = {int(v): k for k, v in metadata["regime_map"].items()}

print(f"\n2. Fetching last {DAYS_TO_EVALUATE} days of real-time market data...")
start_dt = datetime.now() - timedelta(days=DAYS_TO_EVALUATE + 2) # +2 for indicator warm-up
start_ms = int(start_dt.timestamp() * 1000)

data_store = {}
for tf in [MAIN_TF] + CONTEXT_TFS:
    df = fetch_binance_klines(SYMBOL, tf, start_time_ms=start_ms)
    data_store[tf] = df
    print(f"   -> Fetched {len(df)} candles for {tf}")

print("\n3. Generating algorithmic features across all timeframes...")
main_df = data_store[MAIN_TF]
context_dfs = {tf: data_store[tf] for tf in CONTEXT_TFS}
merged_df = merge_timeframes(MAIN_TF, main_df, context_dfs)
features_df = generate_features(merged_df, main_tf=MAIN_TF, context_tfs=CONTEXT_TFS)

# Drop initial warmup
cutoff_date = datetime.now() - timedelta(days=DAYS_TO_EVALUATE)
eval_df = features_df[features_df['t'] >= cutoff_date]

print(f"\n4. Preparing Rolling Sequences (Evaluation Window: {len(eval_df)} periods)...")
final_features = features_df[feature_cols].values

sequences = []
prices = []
timestamps = []

for i in range(TIME_STEPS, len(features_df)):
    if features_df['t'].iloc[i] >= cutoff_date:
        seq = final_features[i - TIME_STEPS:i]
        sequences.append(seq)
        prices.append(features_df[f'c_{MAIN_TF}'].iloc[i])
        timestamps.append(features_df['t'].iloc[i])

sequences = np.array(sequences)

print("\n5. Scaling Sequences...")
# Reshape for scaling: (N, 64, 36) -> (N*64, 36), scale, then reshape back
orig_shape = sequences.shape
scaled_2d = scaler.transform(sequences.reshape(-1, orig_shape[2]))
X_eval = scaled_2d.reshape(orig_shape)

print(f"\n6. Running {len(X_eval)} predictions through pure-NumPy model...")
probs_batch = model.predict(X_eval)

predictions = np.argmax(probs_batch, axis=1)
confidences = np.max(probs_batch, axis=1)

print("\n=======================================================")
print("             REAL-TIME EVALUATION RESULTS")
print("=======================================================")

# Distribution of predictions
from collections import Counter
counts = Counter(predictions)

print("--- Regime Distribution ---")
for class_idx in sorted(regime_map.keys()):
    regime_name = regime_map[class_idx]
    count = counts.get(class_idx, 0)
    pct = (count / len(predictions)) * 100
    
    # Average confidence for this class
    class_confs = confidences[predictions == class_idx]
    avg_conf = np.mean(class_confs) if len(class_confs) > 0 else 0
    
    print(f"{regime_name:<20}: {count:>4} periods ({pct:>5.1f}%) | Avg Conf: {avg_conf:.1%}")

print("\n--- Model Health Diagnostics ---")
mean_conf = np.mean(confidences)
print(f"Overall Average Confidence: {mean_conf:.1%}")
if mean_conf < 0.35:
    print("[WARNING] Model lacks confidence on recent real-time data. It may be slightly overfit to the historical period.")
else:
    print("[SUCCESS] Model retains strong confidence on unseen data.")

unique_preds = len(counts)
print(f"Unique Regimes Over Last {DAYS_TO_EVALUATE} Days: {unique_preds}/6")
if unique_preds <= 2:
    print("[WARNING] High bias detected. Model is rarely switching states on real-time data.")
else:
    print("[SUCCESS] Model shows healthy dynamic state switching.")

print("\n=======================================================")
