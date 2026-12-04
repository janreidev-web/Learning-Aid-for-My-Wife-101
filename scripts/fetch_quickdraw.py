"""Fetch recognized Quick, Draw! simplified doodle strokes for 8 animal classes
and prepare clean binary training datasets for Math OCR and Animal Sketch CNNs.
"""
import json
import os
import random
import urllib.parse
import urllib.request
import numpy as np
from PIL import Image, ImageDraw

OUT_DIR = os.path.join("scripts", "dataset_cache")
os.makedirs(OUT_DIR, exist_ok=True)

ANIMALS = [
    ("lion", "lion"),
    ("bird", "bird"),
    ("fish", "fish"),
    ("butterfly", "butterfly"),
    ("frog", "frog"),
    ("cat", "cat"),
    ("elephant", "elephant"),
    ("sea turtle", "turtle"),
]
SAMPLES_PER_ANIMAL = 1200


def render_strokes_to_grid(strokes, size=32, line_width=2.6):
    """Render normalized strokes [[xs, ys], ...] into centered grayscale [0, 1] grid."""
    pts_x, pts_y = [], []
    for stroke in strokes:
        xs, ys = stroke[0], stroke[1]
        pts_x.extend(xs)
        pts_y.extend(ys)
    if not pts_x or not pts_y:
        return np.zeros((size, size), dtype=np.float32)

    min_x, max_x = min(pts_x), max(pts_x)
    min_y, max_y = min(pts_y), max(pts_y)
    w = max(max_x - min_x, 1e-3)
    h = max(max_y - min_y, 1e-3)

    # Render on 2x supersampled canvas for crisp anti-aliased strokes
    hi = size * 2
    pad = hi * 0.14
    scale = (hi - 2 * pad) / max(w, h)
    ox = (hi - w * scale) * 0.5 - min_x * scale
    oy = (hi - h * scale) * 0.5 - min_y * scale

    img = Image.new("L", (hi, hi), 0)
    draw = ImageDraw.Draw(img)
    lw = max(2, int(round(line_width * 2)))
    for stroke in strokes:
        xs, ys = stroke[0], stroke[1]
        if len(xs) == 1:
            x, y = xs[0] * scale + ox, ys[0] * scale + oy
            r = lw * 0.5
            draw.ellipse((x - r, y - r, x + r, y + r), fill=255)
        else:
            coords = [(x * scale + ox, y * scale + oy) for x, y in zip(xs, ys)]
            draw.line(coords, fill=255, width=lw, joint="curve")

    img = img.resize((size, size), Image.Resampling.BILINEAR)
    arr = np.asarray(img, dtype=np.float32) / 255.0
    return arr


def fetch_animal_dataset():
    X_list, y_list = [], []
    labels = [display for _, display in ANIMALS]
    for idx, (qd_name, display_name) in enumerate(ANIMALS):
        cache_path = os.path.join(OUT_DIR, f"animal_{display_name}.npy")
        if os.path.exists(cache_path):
            arr = np.load(cache_path)
            X_list.extend(arr)
            y_list.extend([idx] * len(arr))
            print(f"Loaded cached {len(arr)} '{display_name}' sketches", flush=True)
            continue

        url = f"https://storage.googleapis.com/quickdraw_dataset/full/simplified/{urllib.parse.quote(qd_name)}.ndjson"
        print(f"Streaming {SAMPLES_PER_ANIMAL} samples for '{qd_name}' ({display_name})...", flush=True)
        class_grids = []
        req = urllib.request.Request(url, headers={"User-Agent": "LikhaLab-Trainer/1.0"})
        with urllib.request.urlopen(req, timeout=60) as resp:
            for raw_line in resp:
                rec = json.loads(raw_line.decode("utf-8"))
                if not rec.get("recognized", True):
                    continue
                strokes = rec.get("drawing", [])
                lw = random.uniform(1.8, 3.2)
                grid = render_strokes_to_grid(strokes, size=32, line_width=lw)
                class_grids.append(grid)
                if len(class_grids) >= SAMPLES_PER_ANIMAL:
                    break
        class_arr = np.stack(class_grids).astype(np.float32)
        np.save(cache_path, class_arr)
        X_list.extend(class_arr)
        y_list.extend([idx] * len(class_arr))
        print(f"  -> collected {len(class_arr)} {display_name} sketches", flush=True)

    X = np.stack(X_list).astype(np.float32)
    y = np.array(y_list, dtype=np.int32)
    rng = np.random.default_rng(42)
    perm = rng.permutation(len(y))
    X, y = X[perm], y[perm]
    X.tofile(os.path.join(OUT_DIR, "animals_X.f32"))
    y.tofile(os.path.join(OUT_DIR, "animals_y.i32"))
    with open(os.path.join(OUT_DIR, "animals_labels.json"), "w", encoding="utf-8") as f:
        json.dump(labels, f)
    print(f"Saved animals raw binary: X={X.shape}, y={y.shape}", flush=True)


# --- Math OCR synthetic handwritten stroke templates ---
MATH_LABELS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "+", "-", "x", "div", "="]


def jitter_polyline(pts, amp=2.2):
    out = []
    dx_off = random.uniform(-amp, amp)
    dy_off = random.uniform(-amp, amp)
    for i, (x, y) in enumerate(pts):
        jx = x + dx_off + random.gauss(0, amp * 0.55)
        jy = y + dy_off + random.gauss(0, amp * 0.55)
        out.append((jx, jy))
    return out


def affine_pts(pts, narrow_bias=False):
    cx, cy = 50.0, 50.0
    ang = math.radians(random.uniform(-18, 18))
    sx = random.uniform(0.55, 1.18) if narrow_bias else random.uniform(0.68, 1.16)
    sy = random.uniform(0.84, 1.18)
    sh = random.uniform(-0.16, 0.16)
    ca, sa = math.cos(ang), math.sin(ang)
    out = []
    for x, y in pts:
        px = (x - cx) * sx + (y - cy) * sh
        py = (y - cy) * sy
        rx = px * ca - py * sa + cx
        ry = px * sa + py * ca + cy
        out.append((rx, ry))
    return out


import math


def make_arc(cx, cy, rx, ry, a0, a1, n=16):
    return [(cx + rx * math.cos(a0 + (a1 - a0) * i / (n - 1)), cy + ry * math.sin(a0 + (a1 - a0) * i / (n - 1))) for i in range(n)]


def sample_math_strokes(label):
    v = random.random()
    strokes = []
    if label == "0":
        rx = random.uniform(18, 28)
        ry = random.uniform(30, 38)
        a0 = random.uniform(-math.pi, math.pi)
        strokes.append(make_arc(50, 50, rx, ry, a0, a0 + random.uniform(1.88, 2.08) * math.pi, 24))
    elif label == "1":
        if v < 0.65:
            # Simple vertical / slightly slanted stick 1
            dx = random.uniform(-6, 6)
            strokes.append([(50 + dx, 14), (50 - dx, 86)])
        elif v < 0.90:
            # Flag serif + stem 1 (stem goes straight down from peak, no wide right tail)
            strokes.append([(36, 28), (52, 14), (52, 86)])
        else:
            # Classic serif + flat base 1 (base extends symmetrically left and right of straight stem)
            strokes.append([(38, 26), (50, 14), (50, 86)])
            strokes.append([(34, 86), (66, 86)])
    elif label == "2":
        # Cover wide arches, narrow arches, drooping tails, upward tails, sharp & rounded corners!
        arch_rx = random.uniform(11, 24)
        arch_ry = random.uniform(12, 21)
        arch_cx = random.uniform(40, 52)
        arch_cy = random.uniform(26, 36)
        a_start = random.uniform(math.pi * 0.85, math.pi * 1.25)
        a_end = random.uniform(math.pi * 1.95, math.pi * 2.25)
        bl_x = random.uniform(24, 34)
        bl_y = random.uniform(76, 86)
        br_x = random.uniform(66, 82)
        br_y = bl_y + random.uniform(-8, 12)  # supports upward, flat, AND drooping tails!
        top_arc = make_arc(arch_cx, arch_cy, arch_rx, arch_ry, a_start, a_end, 14)
        if v < 0.72:
            strokes.append(top_arc + [(bl_x, bl_y), (br_x, br_y)])
        else:
            # Slightly looped / rounded bottom-left corner 2
            strokes.append(top_arc + [(bl_x, bl_y), (bl_x + 12, bl_y - 6), (br_x, br_y)])
    elif label == "3":
        if v < 0.45:
            strokes.append(make_arc(48, 32, random.uniform(16, 22), 17, math.pi * 1.1, math.pi * 2.55, 14) + make_arc(48, 67, random.uniform(18, 24), 18, -math.pi * 0.55, math.pi * 0.9, 14))
        elif v < 0.75:
            strokes.append([(28, 18), (70, 18), (46, 46)] + make_arc(49, 66, 22, 19, -math.pi * 0.48, math.pi * 0.92, 16))
        else:
            strokes.append(make_arc(45, 32, 24, 17, -math.pi * 0.78, math.pi * 0.48, 12) + make_arc(46, 66, 25, 18, -math.pi * 0.48, math.pi * 0.86, 12))
    elif label == "4":
        if v < 0.60:
            strokes.append([(32, 16), (26, 56), (72, 56)])
            strokes.append([(60, 16), (60, 86)])
        else:
            strokes.append([(60, 14), (24, 58), (74, 58)])
            strokes.append([(60, 14), (60, 86)])
    elif label == "5":
        if v < 0.65:
            strokes.append([(70, 16), (32, 16), (28, 46)] + make_arc(50, 64, 22, 20, -math.pi * 0.65, math.pi * 0.85, 16))
        else:
            strokes.append([(32, 16), (28, 46)] + make_arc(50, 64, 22, 20, -math.pi * 0.65, math.pi * 0.85, 16))
            strokes.append([(30, 16), (72, 16)])
    elif label == "6":
        strokes.append([(62, 14), (38, 34), (28, 64)] + make_arc(50, 66, 20, 19, math.pi * 0.9, math.pi * 2.95, 18))
    elif label == "7":
        strokes.append([(26, 18), (72, 18), (42, 86)])
        if v < 0.35:
            strokes.append([(38, 52), (64, 52)])
    elif label == "8":
        if v < 0.6:
            strokes.append(make_arc(50, 32, 18, 16, 0, 2 * math.pi, 16))
            strokes.append(make_arc(50, 66, 21, 18, 0, 2 * math.pi, 16))
        else:
            strokes.append(make_arc(50, 32, 19, 16, math.pi * 0.5, math.pi * 2.4, 16) + make_arc(50, 66, 21, 18, -math.pi * 0.5, math.pi * 1.4, 16))
    elif label == "9":
        strokes.append(make_arc(50, 34, 20, 18, 0, 2 * math.pi, 18) + [(70, 34), (64, 86)])
    elif label == "+":
        strokes.append([(50, 20), (50, 80)])
        strokes.append([(20, 50), (80, 50)])
    elif label == "-":
        strokes.append([(18, 50), (82, 50)])
    elif label == "x":
        strokes.append([(24, 24), (76, 76)])
        strokes.append([(76, 24), (24, 76)])
    elif label == "div":
        strokes.append([(18, 50), (82, 50)])
        strokes.append([(50, 24), (50, 26)])
        strokes.append([(50, 74), (50, 76)])
    elif label == "=":
        strokes.append([(20, 37), (80, 37)])
        strokes.append([(20, 63), (80, 63)])

    # Convert to QuickDraw-like [[xs], [ys]] after affine + jitter
    out = []
    narrow_bias = label in ("0", "2", "3", "4", "5", "6", "7", "8", "9")
    for s in strokes:
        s2 = affine_pts(jitter_polyline(s, amp=2.2), narrow_bias=narrow_bias)
        out.append([[p[0] for p in s2], [p[1] for p in s2]])
    return out


def build_math_dataset():
    X_list, y_list = [], []
    SAMPLES_PER_CLASS = 1600

    for idx, label in enumerate(MATH_LABELS):
        for _ in range(SAMPLES_PER_CLASS):
            st = sample_math_strokes(label)
            lw = random.uniform(1.6, 3.2)
            grid = render_strokes_to_grid(st, size=28, line_width=lw)
            X_list.append(grid)
            y_list.append(idx)

    X = np.stack(X_list).astype(np.float32)
    y = np.array(y_list, dtype=np.int32)
    rng = np.random.default_rng(123)
    perm = rng.permutation(len(y))
    X, y = X[perm], y[perm]
    X.tofile(os.path.join(OUT_DIR, "math_X.f32"))
    y.tofile(os.path.join(OUT_DIR, "math_y.i32"))
    with open(os.path.join(OUT_DIR, "math_labels.json"), "w", encoding="utf-8") as f:
        json.dump(MATH_LABELS, f)
    print(f"Saved math raw binary: X={X.shape}, y={y.shape}", flush=True)


if __name__ == "__main__":
    import sys
    build_math_dataset()
    if "--math-only" not in sys.argv:
        fetch_animal_dataset()
