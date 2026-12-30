"""The sharp closing of the folds (corner.mjs) into the voice part of a sentence of load() of model.py."""
import os; from model import *
def add(d, folder, loud=2.):
    if folder: c = np.pad(np.fromfile(f"{folder}/{d['kind']}/{d['id']}.cor", np.int16)[LATE:], (0, LATE)); x = d['x'].copy(); x[0] = np.clip(np.round(x[0] + loud * c.astype(float)), -32767, 32767); d['x'] = x
    return d
