import sys
import os
sys.path.insert(0, os.path.abspath('..'))
import numpy as np
from utils.numpy_model import NumpyRegimeModel
print("Loading Custom Numpy Model...")
model = NumpyRegimeModel('../models/lstm_regime_model.keras')
print("Model loaded successfully!")
fake_input = np.random.randn(1, 64, 36)
preds = model.predict(fake_input)
print(f"Predictions shape: {preds.shape}")
print(f"Predictions: {preds}")
