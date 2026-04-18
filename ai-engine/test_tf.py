"""Detailed TF diagnostic – writes output to a log file."""
import sys, os

LOG = os.path.join(os.path.dirname(__file__), "tf_debug.log")

with open(LOG, "w") as f:
    f.write(f"Python: {sys.version}\n\n")

    f.write("Step 1: import tensorflow\n")
    try:
        import tensorflow as tf
        f.write(f"  OK – TensorFlow {tf.__version__}\n\n")
    except Exception as e:
        f.write(f"  FAILED: {e}\n")
        f.flush()
        sys.exit(1)

    f.write("Step 2: load_model\n")
    try:
        model = tf.keras.models.load_model("../models/lstm_regime_model.keras")
        f.write(f"  OK – input_shape={model.input_shape}\n\n")
    except Exception as e:
        f.write(f"  FAILED: {e}\n")
        f.flush()
        sys.exit(1)

    f.write("Step 3: joblib scaler\n")
    try:
        import joblib
        scaler = joblib.load("../models/scaler.joblib")
        f.write(f"  OK\n\n")
    except Exception as e:
        f.write(f"  FAILED: {e}\n")
        f.flush()
        sys.exit(1)

    f.write("Step 4: Binance fetch (5 candles)\n")
    try:
        sys.path.insert(0, os.path.abspath(".."))
        from utils.fetch_binance_klines import fetch_binance_klines
        df = fetch_binance_klines("BTCUSDT", "5m", limit=5)
        f.write(f"  OK – got {len(df)} candles\n\n")
    except Exception as e:
        f.write(f"  FAILED: {e}\n")
        f.flush()
        sys.exit(1)

    f.write("ALL CHECKS PASSED\n")

print(f"Done. Results in {LOG}")
