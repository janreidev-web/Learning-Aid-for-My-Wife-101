"""Fast BLAS-accelerated NumPy CNN trainer that exports exact TensorFlow.js LayersModel artifacts
(model.json + weights.bin + labels.json) loadable directly by tf.loadLayersModel() in the browser.
"""
import json
import os
import time
import numpy as np

CACHE_DIR = os.path.join("scripts", "dataset_cache")


def im2col_3x3(x, pad=1):
    # x: (N, H, W, C) -> cols: (N*H*W, 9*C)
    N, H, W, C = x.shape
    xp = np.pad(x, ((0, 0), (pad, pad), (pad, pad), (0, 0)), mode="constant")
    s0, s1, s2, s3 = xp.strides
    patches = np.lib.stride_tricks.as_strided(
        xp, shape=(N, H, W, 3, 3, C), strides=(s0, s1, s2, s1, s2, s3)
    )
    return patches.reshape(N * H * W, 9 * C), (N, H, W, C)


def col2im_3x3(dcols, shape, pad=1):
    N, H, W, C = shape
    dxp = np.zeros((N, H + 2 * pad, W + 2 * pad, C), dtype=np.float32)
    patches = dcols.reshape(N, H, W, 3, 3, C)
    for ky in range(3):
        for kx in range(3):
            dxp[:, ky : ky + H, kx : kx + W, :] += patches[:, :, :, ky, kx, :]
    return dxp[:, pad : pad + H, pad : pad + W, :]


class Conv2DSame:
    def __init__(self, in_c, out_c, rng):
        scale = np.sqrt(2.0 / (9 * in_c))
        self.W = (rng.standard_normal((3, 3, in_c, out_c)) * scale).astype(np.float32)
        self.b = np.zeros((out_c,), dtype=np.float32)
        self.mW = np.zeros_like(self.W)
        self.vW = np.zeros_like(self.W)
        self.mb = np.zeros_like(self.b)
        self.vb = np.zeros_like(self.b)

    def forward(self, x):
        cols, shape = im2col_3x3(x, pad=1)
        N, H, W, _ = shape
        W_mat = self.W.reshape(-1, self.W.shape[-1])
        out = cols @ W_mat + self.b
        out = out.reshape(N, H, W, -1)
        mask = out > 0
        out = np.where(mask, out, 0.0)
        self.cache = (cols, shape, mask)
        return out

    def backward(self, dout):
        cols, shape, mask = self.cache
        dout = np.where(mask, dout, 0.0)
        out_c = self.W.shape[-1]
        dout_flat = dout.reshape(-1, out_c)
        self.dW = (cols.T @ dout_flat).reshape(self.W.shape)
        self.db = dout_flat.sum(axis=0)
        W_mat = self.W.reshape(-1, out_c)
        dcols = dout_flat @ W_mat.T
        return col2im_3x3(dcols, shape, pad=1)


class MaxPool2x2:
    def forward(self, x):
        N, H, W, C = x.shape
        x_reshaped = x.reshape(N, H // 2, 2, W // 2, 2, C).transpose(0, 1, 3, 2, 4, 5)
        flat = x_reshaped.reshape(N, H // 2, W // 2, 4, C)
        idx = np.argmax(flat, axis=3)
        out = np.max(flat, axis=3)
        self.cache = (x.shape, idx)
        return out

    def backward(self, dout):
        (N, H, W, C), idx = self.cache
        dflat = np.zeros((N, H // 2, W // 2, 4, C), dtype=np.float32)
        n_i, h_i, w_i, c_i = np.meshgrid(
            np.arange(N), np.arange(H // 2), np.arange(W // 2), np.arange(C), indexing="ij"
        )
        dflat[n_i, h_i, w_i, idx, c_i] = dout
        dx = dflat.reshape(N, H // 2, W // 2, 2, 2, C).transpose(0, 1, 3, 2, 4, 5).reshape(N, H, W, C)
        return dx


class Dense:
    def __init__(self, in_f, out_f, rng, relu=True):
        scale = np.sqrt(2.0 / in_f) if relu else np.sqrt(1.0 / in_f)
        self.W = (rng.standard_normal((in_f, out_f)) * scale).astype(np.float32)
        self.b = np.zeros((out_f,), dtype=np.float32)
        self.relu = relu
        self.mW = np.zeros_like(self.W)
        self.vW = np.zeros_like(self.W)
        self.mb = np.zeros_like(self.b)
        self.vb = np.zeros_like(self.b)

    def forward(self, x):
        z = x @ self.W + self.b
        if self.relu:
            mask = z > 0
            out = np.where(mask, z, 0.0)
            self.cache = (x, mask)
            return out
        self.cache = (x, None)
        return z

    def backward(self, dout):
        x, mask = self.cache
        if self.relu:
            dout = np.where(mask, dout, 0.0)
        self.dW = x.T @ dout
        self.db = dout.sum(axis=0)
        return dout @ self.W.T


def adam_step(layers, lr, step, wd=1e-4):
    b1, b2, eps = 0.9, 0.999, 1e-8
    for layer in layers:
        for param, grad, m, v in [
            (layer.W, layer.dW + wd * layer.W, layer.mW, layer.vW),
            (layer.b, layer.db, layer.mb, layer.vb),
        ]:
            m[:] = b1 * m + (1 - b1) * grad
            v[:] = b2 * v + (1 - b2) * (grad * grad)
            mh = m / (1 - b1 ** step)
            vh = v / (1 - b2 ** step)
            param -= lr * mh / (np.sqrt(vh) + eps)


def export_tfjs(out_dir, size, num_classes, labels, convs, denses):
    os.makedirs(out_dir, exist_ok=True)
    # Build exact Keras-style TF.js LayersModel topology
    layers_cfg = []
    weights_specs = []
    weight_arrays = []

    for i, c in enumerate(convs):
        cname = f"conv2d_{i + 1}"
        cfg = {
            "class_name": "Conv2D",
            "config": {
                "name": cname,
                "trainable": True,
                "dtype": "float32",
                "filters": int(c.W.shape[-1]),
                "kernel_size": [3, 3],
                "strides": [1, 1],
                "padding": "same",
                "data_format": "channels_last",
                "dilation_rate": [1, 1],
                "activation": "relu",
                "use_bias": True,
            },
        }
        if i == 0:
            cfg["config"]["batch_input_shape"] = [None, size, size, 1]
        layers_cfg.append(cfg)
        layers_cfg.append(
            {
                "class_name": "MaxPooling2D",
                "config": {
                    "name": f"max_pooling2d_{i + 1}",
                    "trainable": True,
                    "pool_size": [2, 2],
                    "padding": "valid",
                    "strides": [2, 2],
                    "data_format": "channels_last",
                },
            }
        )
        weights_specs.append({"name": f"{cname}/kernel", "shape": list(c.W.shape), "dtype": "float32"})
        weights_specs.append({"name": f"{cname}/bias", "shape": list(c.b.shape), "dtype": "float32"})
        weight_arrays.append(np.ascontiguousarray(c.W, dtype="<f4"))
        weight_arrays.append(np.ascontiguousarray(c.b, dtype="<f4"))

    layers_cfg.append(
        {
            "class_name": "Flatten",
            "config": {"name": "flatten_1", "trainable": True, "data_format": "channels_last"},
        }
    )

    for j, d in enumerate(denses):
        dname = f"dense_{j + 1}"
        act = "relu" if j < len(denses) - 1 else "softmax"
        layers_cfg.append(
            {
                "class_name": "Dense",
                "config": {
                    "name": dname,
                    "trainable": True,
                    "units": int(d.W.shape[1]),
                    "activation": act,
                    "use_bias": True,
                },
            }
        )
        weights_specs.append({"name": f"{dname}/kernel", "shape": list(d.W.shape), "dtype": "float32"})
        weights_specs.append({"name": f"{dname}/bias", "shape": list(d.b.shape), "dtype": "float32"})
        weight_arrays.append(np.ascontiguousarray(d.W, dtype="<f4"))
        weight_arrays.append(np.ascontiguousarray(d.b, dtype="<f4"))

    model_json = {
        "format": "layers-model",
        "generatedBy": "LikhaLab NumPy-to-TFJS Exporter",
        "convertedBy": None,
        "modelTopology": {
            "keras_version": "2.15.0",
            "backend": "tensorflow",
            "model_config": {
                "class_name": "Sequential",
                "config": {"name": "sequential_1", "layers": layers_cfg},
            },
        },
        "weightsManifest": [{"paths": ["weights.bin"], "weights": weights_specs}],
    }

    with open(os.path.join(out_dir, "weights.bin"), "wb") as wf:
        for arr in weight_arrays:
            wf.write(arr.tobytes())
    with open(os.path.join(out_dir, "model.json"), "w", encoding="utf-8") as mf:
        json.dump(model_json, mf)
    with open(os.path.join(out_dir, "labels.json"), "w", encoding="utf-8") as lf:
        json.dump({"labels": labels, "inputSize": size}, lf)
    print(f"Exported TF.js model to {out_dir}")


def train_cnn(prefix, size, conv_channels, hidden_units, epochs, lr, out_dir):
    X = np.fromfile(os.path.join(CACHE_DIR, f"{prefix}_X.f32"), dtype=np.float32).reshape(-1, size, size, 1)
    y = np.fromfile(os.path.join(CACHE_DIR, f"{prefix}_y.i32"), dtype=np.int32)
    with open(os.path.join(CACHE_DIR, f"{prefix}_labels.json"), "r", encoding="utf-8") as f:
        labels = json.load(f)

    split = int(len(y) * 0.85)
    X_tr, y_tr = X[:split], y[:split]
    X_va, y_va = X[split:], y[split:]

    rng = np.random.default_rng(7)
    convs, pools = [], []
    in_c = 1
    spatial = size
    for out_c in conv_channels:
        convs.append(Conv2DSame(in_c, out_c, rng))
        pools.append(MaxPool2x2())
        in_c = out_c
        spatial //= 2

    flat_dim = spatial * spatial * in_c
    d1 = Dense(flat_dim, hidden_units, rng, relu=True)
    d2 = Dense(hidden_units, len(labels), rng, relu=False)
    denses = [d1, d2]
    all_param_layers = convs + denses

    def forward_all(xb):
        h = xb
        for c, p in zip(convs, pools):
            h = p.forward(c.forward(h))
        flat_shape = h.shape
        h = h.reshape(h.shape[0], -1)
        h = d1.forward(h)
        logits = d2.forward(h)
        return logits, flat_shape

    def eval_acc(Xe, ye):
        correct = 0
        for i in range(0, len(ye), 256):
            logits, _ = forward_all(Xe[i : i + 256])
            preds = np.argmax(logits, axis=1)
            correct += int((preds == ye[i : i + 256]).sum())
        return correct / len(ye)

    step = 0
    batch_size = 128
    print(f"\n=== Training {prefix} CNN ({len(y)} samples, {len(labels)} classes) ===")
    for ep in range(1, epochs + 1):
        t0 = time.time()
        perm = rng.permutation(len(y_tr))
        total_loss = 0.0
        for i in range(0, len(y_tr), batch_size):
            idx = perm[i : i + batch_size]
            xb = X_tr[idx]
            yb = y_tr[idx]
            logits, flat_shape = forward_all(xb)
            logits_shift = logits - logits.max(axis=1, keepdims=True)
            exp_l = np.exp(logits_shift)
            probs = exp_l / exp_l.sum(axis=1, keepdims=True)
            loss = -np.log(probs[np.arange(len(yb)), yb] + 1e-8).mean()
            total_loss += loss * len(yb)

            dlogits = probs.copy()
            dlogits[np.arange(len(yb)), yb] -= 1.0
            dlogits /= len(yb)

            dh = d2.backward(dlogits)
            dh = d1.backward(dh)
            dh = dh.reshape(flat_shape)
            for c, p in reversed(list(zip(convs, pools))):
                dh = c.backward(p.backward(dh))

            step += 1
            adam_step(all_param_layers, lr, step)

        tr_acc = eval_acc(X_tr[:2000], y_tr[:2000])
        va_acc = eval_acc(X_va, y_va)
        print(
            f"[{prefix} Epoch {ep}/{epochs}] loss={total_loss/len(y_tr):.4f} train_acc={tr_acc*100:.1f}% val_acc={va_acc*100:.1f}% ({time.time()-t0:.1f}s)",
            flush=True,
        )

    export_tfjs(out_dir, size, len(labels), labels, convs, denses)


if __name__ == "__main__":
    import sys
    train_cnn("math", 28, [12, 24], 64, epochs=12, lr=0.0025, out_dir=os.path.join("public", "models", "math-ocr"))
    if "--math-only" not in sys.argv:
        train_cnn("animals", 32, [16, 32, 48], 64, epochs=14, lr=0.002, out_dir=os.path.join("public", "models", "animal-sketch"))
