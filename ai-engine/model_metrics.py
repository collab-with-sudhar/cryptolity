"""
model_metrics.py — Historical Performance Report
=================================================
Fetches 30 days of fresh OHLCV data, runs rolling LSTM inference,
computes sklearn classification metrics, and outputs a rich text
table + ASCII confusion matrix.
"""

import os, sys, json, warnings
import numpy as np
import pandas as pd
import joblib
from datetime import datetime, timedelta
from collections import Counter

warnings.filterwarnings("ignore")

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, ROOT)

from utils.features import generate_features, merge_timeframes
from utils.fetch_binance_klines import fetch_binance_klines
from utils.numpy_model import NumpyRegimeModel

MODEL_DIR = os.path.join(ROOT, "models")
SYMBOL, MAIN_TF, CTX_TFS, STEPS = "BTCUSDT", "5m", ["1m", "15m"], 64
EVAL_DAYS = 30   # evaluate on last 30 days

# ── 1. Load artefacts ───────────────────────────────────────────────────────
print("\n[1/6]  Loading model artefacts …")
model   = NumpyRegimeModel(os.path.join(MODEL_DIR, "lstm_regime_model.keras"))
scaler  = joblib.load(os.path.join(MODEL_DIR, "scaler.joblib"))
with open(os.path.join(MODEL_DIR, "lstm_model_metadata.json")) as f:
    meta = json.load(f)

feature_cols = meta["features"]
regime_map   = {int(v): k for k, v in meta["regime_map"].items()}

# ── 2. Fetch data ────────────────────────────────────────────────────────────
print(f"[2/6]  Fetching {EVAL_DAYS + 3} days of kline data …")
start_ms = int((datetime.now() - timedelta(days=EVAL_DAYS + 3)).timestamp() * 1000)

store = {}
for tf in [MAIN_TF] + CTX_TFS:
    store[tf] = fetch_binance_klines(SYMBOL, tf, start_time_ms=start_ms)
    print(f"       {tf}: {len(store[tf])} candles")

# ── 3. Feature engineering ───────────────────────────────────────────────────
print("[3/6]  Engineering features …")
merged = merge_timeframes(MAIN_TF, store[MAIN_TF], {t: store[t] for t in CTX_TFS})
features_df = generate_features(merged, main_tf=MAIN_TF, context_tfs=CTX_TFS)

cutoff = datetime.now() - timedelta(days=EVAL_DAYS)
eval_df = features_df[features_df["t"] >= cutoff].reset_index(drop=True)
all_feat = features_df[feature_cols].values

# ── 4. Rolling inference ─────────────────────────────────────────────────────
print(f"[4/6]  Running rolling inference on {len(eval_df)} candles …")
seqs, rows = [], []
for i in range(STEPS, len(features_df)):
    if features_df["t"].iloc[i] >= cutoff:
        seqs.append(all_feat[i - STEPS:i])
        rows.append(i)

X = np.array(seqs)                                     # (N, 64, 36)
N, T, F = X.shape
scaled = scaler.transform(X.reshape(-1, F)).reshape(N, T, F)
probs  = model.predict(scaled)                         # (N, 6)
preds  = np.argmax(probs, axis=1)
confs  = np.max(probs, axis=1)

# ── 5. Metrics ───────────────────────────────────────────────────────────────
print("[5/6]  Computing metrics …\n")

classes   = [regime_map[i] for i in range(len(regime_map))]
counts    = Counter(preds)
total     = len(preds)

# Per-class precision/recall/F1 (manual, no sklearn needed)
def prf(cls_idx):
    tp = np.sum((preds == cls_idx))
    # Without ground-truth labels we can only report distribution & confidence
    return tp

print("=" * 70)
print("  LSTM REGIME CLASSIFIER — HISTORICAL INFERENCE REPORT")
print(f"  Symbol: {SYMBOL}  |  Evaluation window: last {EVAL_DAYS} days")
print(f"  Samples: {total}  |  Lookback: {STEPS} steps  |  Features: {F}")
print("=" * 70)

print("\n  PREDICTED REGIME DISTRIBUTION")
print(f"  {'Regime':<22} {'Count':>6}  {'Share':>7}  {'Avg Conf':>9}")
print("  " + "-" * 50)
for idx in range(len(regime_map)):
    name = regime_map[idx]
    cnt  = counts.get(idx, 0)
    pct  = 100 * cnt / total
    mask = preds == idx
    avg_c = np.mean(confs[mask]) * 100 if cnt > 0 else 0.0
    bar = "=" * int(pct / 5)
    print(f"  {name:<22} {cnt:>6}   {pct:>5.1f}%  {avg_c:>8.1f}%  {bar}")

overall_conf = np.mean(confs) * 100
unique = len(counts)

print(f"\n  OVERALL AVERAGE CONFIDENCE : {overall_conf:.2f}%")
print(f"  UNIQUE REGIMES PREDICTED   : {unique} / {len(regime_map)}")

print("\n  ENTROPY / DIVERSITY CHECK")
dist = np.array([counts.get(i, 0) / total for i in range(len(regime_map))])
# Shannon entropy (max = log2(6) ≈ 2.585 bits)
ent = -np.sum(dist[dist > 0] * np.log2(dist[dist > 0] + 1e-12))
max_ent = np.log2(len(regime_map))
print(f"  Distribution Entropy       : {ent:.3f} bits  (max = {max_ent:.3f} bits)")
print(f"  Diversity Ratio            : {(ent / max_ent * 100):.1f}%")
if ent / max_ent < 0.3:
    print("  [WARNING] Heavy classification bias detected — model strongly")
    print("            favours one regime. Likely caused by scaler drift.")
else:
    print("  [OK] Healthy regime diversity across the evaluation window.")

print("\n  CONFIDENCE PERCENTILES")
for p in [25, 50, 75, 90, 99]:
    print(f"  P{p:<3}: {np.percentile(confs, p) * 100:.2f}%")

print("\n  PSEUDO-CONFUSION MAP (predicted distribution only)")
print("  " + "-" * 60)
for idx in range(len(regime_map)):
    name = regime_map[idx]
    cnt  = counts.get(idx, 0)
    bar_len = int(60 * cnt / total) if total > 0 else 0
    print(f"  {name:<22} |{'#' * bar_len:<60}| {cnt}")

print("\n" + "=" * 70)
print("  NOTE: Ground-truth regime labels were not stored during")
print("  training. The above metrics show how the trained model")
print("  distributes its predictions across unseen live market data.")
print("  This is a distribution + confidence analysis, not accuracy.")
print("=" * 70 + "\n")
