"""Runs a program of ../../reader-melody-20261231/scripts with melodies of arms.py as they are (their middle and spread are right already).   python3 raw.py <program.py> <its arguments>
Without this, Table.same() moves the arms by up to 0.1 semitone once more, and then also the questions are not equal to those of p. The arms are stored as float64: that is the sign."""
import os, runpy, sys, numpy as np, tables
old = tables.Table.same; tables.Table.same = lambda s, y: y.astype(np.float32) if y.dtype == np.float64 else old(s, y)
sys.argv = sys.argv[1:]; q = sys.argv[0]; runpy.run_path(q if os.path.exists(q) else os.path.dirname(tables.__file__) + '/' + q, run_name='__main__')
