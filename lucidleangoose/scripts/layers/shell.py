"""Coarse cage of the head: fewer triangles between points that all are points of the face mesh. python3 shell.py in.json out.json <triangles>. Used by head-sdf.mjs."""
import sys, json, numpy as np, pymeshlab as ml
from scipy.spatial import cKDTree
d = json.load(open(sys.argv[1])); p = np.array(d['points']).reshape(-1, 3); t = np.array(d['triangles']).reshape(-1, 3); fixed = np.array(d['fixed'], bool)
q = ml.MeshSet(verbose=False); q.add_mesh(ml.Mesh(p, t, v_scalar_array=fixed.astype(float))); q.compute_selection_by_condition_per_face(condselect='(q0<0.5)&&(q1<0.5)&&(q2<0.5)')
free = int(q.current_mesh().selected_face_number()); q.meshing_decimation_quadric_edge_collapse(targetfacenum=max(200, int(sys.argv[3])-(len(t)-free)), selected=True, preserveboundary=True, preservenormal=True, preservetopology=True, optimalplacement=False, qualitythr=.4)
m = q.current_mesh(); v = m.vertex_matrix(); dist, i = cKDTree(p).query(v); print('free', free, 'fixed', len(t)-free, 'cage triangles', m.face_number(), 'points', len(v), 'greatest move of a point', dist.max())
json.dump(i[m.face_matrix()].ravel().tolist(), open(sys.argv[2], 'w'))
