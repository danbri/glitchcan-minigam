"""Shared parts of the whatisdance-human tools: film pictures, models, point names."""
import json, os
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')   # more threads spin and are 100 times slower on a busy machine
import cv2, numpy as np

COCO = ['nose','left_eye','right_eye','left_ear','right_ear','left_shoulder','right_shoulder','left_elbow','right_elbow',
        'left_wrist','right_wrist','left_hip','right_hip','left_knee','right_knee','left_ankle','right_ankle']
FEET = ['left_big_toe','left_small_toe','left_heel','right_big_toe','right_small_toe','right_heel']
FINGER = ['wrist'] + [f'{f}_{j}' for f in ('thumb','index','middle','ring','little') for j in (1, 2, 3, 4)]
NAMES65 = COCO + FEET + ['left_hand_' + f for f in FINGER] + ['right_hand_' + f for f in FINGER]
# the model gives 133 points; 23..90 are the face and are dropped at once, before anything is saved
KEEP = list(range(23)) + list(range(91, 133))
_sw = {i: i for i in range(65)}
for i, n in enumerate(NAMES65):
    m = n.replace('left', '#').replace('right', 'left').replace('#', 'right')
    _sw[i] = NAMES65.index(m)
FLIP = np.array([_sw[i] for i in range(65)])
BONES = [(5,7),(7,9),(6,8),(8,10),(5,6),(11,12),(5,11),(6,12),(11,13),(13,15),(12,14),(14,16),(0,1),(0,2),(1,3),(2,4),
         (15,19),(15,17),(16,22),(16,20)]
VIDEO_FPS = 29.97

def pictures(work): return json.load(open(f'{work}/work/pictures.json'))['pictures']

def load(work, a, b):
    """Grey film pictures a..b (inclusive), each rebuilt from the two fields of one picture."""
    P = pictures(work)[a:b + 1]; c = cv2.VideoCapture(f'{work}/src/clip.m4v'); c.set(cv2.CAP_PROP_POS_FRAMES, P[0])
    want = {f: i for i, f in enumerate(P)}; out = [None] * len(P)
    for f in range(P[0], P[-1] + 1):
        ok, im = c.read()
        if f in want: out[want[f]] = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    return np.array(out)

def session(path, threads=2):
    import onnxruntime as ort
    o = ort.SessionOptions(); o.intra_op_num_threads = threads; o.inter_op_num_threads = 1; o.log_severity_level = 3
    return ort.InferenceSession(path, o, providers=['CPUExecutionProvider'])

def detect(sess, g, thr=0.25, nms=0.6):
    """Person boxes x0 y0 x1 y1 score from YOLOX-L (raw grid output is decoded here)."""
    im = np.full((640, 640), 114, np.float32); h, w = g.shape; r = min(640 / h, 640 / w)
    im[:int(h * r), :int(w * r)] = cv2.resize(g, (int(w * r), int(h * r))) if r != 1 else g
    o = sess.run(None, {'images': np.repeat(im[None, None], 3, 1)})[0][0]
    gr, st = [], []
    for s in (8, 16, 32):
        n = 640 // s; y, x = np.mgrid[:n, :n]; gr.append(np.stack([x, y], -1).reshape(-1, 2)); st.append(np.full((n * n, 1), s))
    gr = np.concatenate(gr); st = np.concatenate(st)
    c = (o[:, :2] + gr) * st; wh = np.exp(o[:, 2:4]) * st; sc = o[:, 4] * o[:, 5]
    k = sc > thr; c, wh, sc = c[k], wh[k], sc[k]
    b = np.concatenate([c - wh / 2, wh], 1) / r
    i = cv2.dnn.NMSBoxes(b.tolist(), sc.tolist(), thr, nms) if len(b) else []
    b = b[i] if len(i) else np.zeros((0, 4)); sc = sc[i] if len(i) else np.zeros(0)
    return np.concatenate([b[:, :2], b[:, :2] + b[:, 2:], sc[:, None]], 1)

MEAN = np.array([123.675, 116.28, 103.53], np.float32); STD = np.array([58.395, 57.12, 57.375], np.float32)

def crop(g, box, flip=False, shift=(0, 0), pad=1.25):
    x0, y0, x1, y1 = box[:4]; cx, cy = (x0 + x1) / 2 + shift[0], (y0 + y1) / 2 + shift[1]; w, h = (x1 - x0) * pad, (y1 - y0) * pad
    if w / h > 288 / 384: h = w * 384 / 288
    else: w = h * 288 / 384
    s = 288 / w; M = np.array([[s, 0, 144 - cx * s], [0, s, 192 - cy * s]], np.float32)
    im = cv2.warpAffine(g, M, (288, 384), flags=cv2.INTER_CUBIC if s > 1 else cv2.INTER_AREA, borderValue=0)
    if flip: im = im[:, ::-1]
    return (np.repeat(im[..., None].astype(np.float32), 3, 2) - MEAN) / STD, s, cx, cy

def pose(sess, g, boxes, flips=(False, True), shift=(0, 0)):
    """65 kept points per box and per flip: (n, flips, 65, 3) x, y in film pixels, model score."""
    res = np.zeros((len(boxes), len(flips), 65, 3), np.float32)
    for i, b in enumerate(boxes):
        cr = [crop(g, b, f, shift) for f in flips]
        X = np.stack([c[0].transpose(2, 0, 1) for c in cr]).astype(np.float32)
        sx, sy = sess.run(None, {'input': X})
        for j, f in enumerate(flips):
            a = sx[j][KEEP]; d = sy[j][KEEP]; px = a.argmax(1) / 2.; py = d.argmax(1) / 2.; sc = np.minimum(a.max(1), d.max(1))
            if f: px = 287 - px[FLIP]; py = py[FLIP]; sc = sc[FLIP]
            _, s, cx, cy = cr[j]
            res[i, j] = np.stack([(px - 144) / s + cx, (py - 192) / s + cy, sc], 1)
    return res
