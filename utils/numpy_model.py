import zipfile
import tempfile
import json
import os
import atexit
import shutil
import numpy as np
import h5py

def sigmoid(x):
    # Clip for stability
    x = np.clip(x, -500, 500)
    return 1.0 / (1.0 + np.exp(-x))

def tanh(x):
    return np.tanh(x)

def softmax(x):
    e_x = np.exp(x - np.max(x))
    return e_x / e_x.sum(axis=-1, keepdims=True)

def relu(x):
    return np.maximum(0, x)

class NumpyRegimeModel:
    """
    A pure NumPy implementation of the Keras LSTM model.
    Bypasses TensorFlow entirely to avoid DLL/AVX crashes on older CPUs.
    """
    def __init__(self, keras_model_path):
        self.units = 80
        
        # We need to extract the zip to read h5 weights
        # We'll use a temporary folder for thread safety
        self.tmp_dir = tempfile.mkdtemp()
        atexit.register(lambda: shutil.rmtree(self.tmp_dir, ignore_errors=True))
        
        tmp_h5 = os.path.join(self.tmp_dir, "model.weights.h5")
        with zipfile.ZipFile(keras_model_path, 'r') as z:
            z.extract('model.weights.h5', self.tmp_dir)
            
        with h5py.File(tmp_h5, 'r') as f:
            # 1. LSTM weights
            self.W_lstm = f['layers']['lstm']['cell']['vars']['0'][:]
            self.U_lstm = f['layers']['lstm']['cell']['vars']['1'][:]
            self.b_lstm = f['layers']['lstm']['cell']['vars']['2'][:]
            
            # 2. Dense 1 weights (ReLU)
            self.W_dense1 = f['layers']['dense']['vars']['0'][:]
            self.b_dense1 = f['layers']['dense']['vars']['1'][:]
            
            # 3. Dense 2 weights (Softmax)
            self.W_dense2 = f['layers']['dense_1']['vars']['0'][:]
            self.b_dense2 = f['layers']['dense_1']['vars']['1'][:]

    def predict(self, x):
        """
        x is expected to be shape (batch_size, time_steps, features)
        Returns shape (batch_size, num_classes)
        """
        if len(x.shape) == 2:
            x = np.expand_dims(x, axis=0)
            
        batch_size, time_steps, features = x.shape
        
        out_batch = []
        for b in range(batch_size):
            h_t = np.zeros(self.units)
            c_t = np.zeros(self.units)
            
            # LSTM Forward Pass
            for t in range(time_steps):
                x_t = x[b, t, :]
                
                # Compute all 4 gates at once
                z = np.dot(x_t, self.W_lstm) + np.dot(h_t, self.U_lstm) + self.b_lstm
                
                # Split into i, f, c, o (Keras concatenates them in this exact order)
                i_g = z[0:self.units]
                f_g = z[self.units:2*self.units]
                c_g = z[2*self.units:3*self.units]
                o_g = z[3*self.units:]
                
                i = sigmoid(i_g)
                f = sigmoid(f_g + 1.0) # Keras unit_forget_bias=True adds 1.0 to forget gate bias
                c_cand = tanh(c_g)
                o = sigmoid(o_g)
                
                c_t = f * c_t + i * c_cand
                h_t = o * tanh(c_t)
            
            # The final h_t is fed into the Dense layers
            dense1_out = relu(np.dot(h_t, self.W_dense1) + self.b_dense1)
            dense2_out = np.dot(dense1_out, self.W_dense2) + self.b_dense2
            probs = softmax(dense2_out)
            out_batch.append(probs)
            
        return np.array(out_batch)
