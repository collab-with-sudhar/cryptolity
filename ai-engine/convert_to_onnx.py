"""Convert the Keras model to ONNX format so we can use onnxruntime (no TF needed)."""
import os, sys

# We need tf2onnx + tensorflow for the one-time conversion
# After conversion, the server only needs onnxruntime (no TF)

print("Step 1: Import TensorFlow for conversion …")
os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"  # Suppress oneDNN warnings

import tensorflow as tf
import tf2onnx

MODEL_PATH = "../models/lstm_regime_model.keras"
ONNX_PATH = "../models/lstm_regime_model.onnx"

print("Step 2: Load Keras model …")
model = tf.keras.models.load_model(MODEL_PATH)
print(f"  Input shape: {model.input_shape}")

print("Step 3: Convert to ONNX …")
spec = (tf.TensorSpec(model.input_shape, tf.float32, name="input"),)
model_proto, _ = tf2onnx.convert.from_keras(model, input_signature=spec, opset=13)

print(f"Step 4: Save to {ONNX_PATH} …")
with open(ONNX_PATH, "wb") as f:
    f.write(model_proto.SerializeToString())

print(f"\n✅ Conversion done! ONNX model saved to: {ONNX_PATH}")
