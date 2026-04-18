import zipfile
import json
import h5py

filepath = '../models/lstm_regime_model.keras'
out = {}
with zipfile.ZipFile(filepath, 'r') as z:
    config = json.loads(z.read('config.json'))
    out['layers'] = config['config']['layers']

out['weights'] = {}
with h5py.File('temp_weights/model.weights.h5', 'r') as f:
    def add_attrs(name, obj):
        if isinstance(obj, h5py.Dataset):
            out['weights'][name] = obj.shape
    f.visititems(add_attrs)

with open('weights_struct.json', 'w') as f:
    json.dump(out, f, indent=2)
