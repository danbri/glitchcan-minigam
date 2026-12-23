#!/bin/bash
# Order of work. D: scratch folder with js/ (dump.mjs), bdl/ (tools/ceiling-ref.py), tract.so. The fits write D/fit/<tag>/<id>.{wav,pkl,log}.
#   fit.py js.json <wav> <prefix> --cond a|b|c|d --iters 250 --lr .055      main fits, start neutral
#   ... --start random --seed 1                                            restarts
#   ... --iters 1200                                                       long fits
#   selfjs: target = first 3.3 s of the engine's own render (mkself.py); selfa: target = the fit's own render of space a
#   ... --cond a --live                                                    voice constants of the live man, no equaliser
#   ... --cond a --sm 3                                                    20 times more cost on acceleration (slow articulators)
# then measure.py, score.py, td_export.py + td_render.mjs + td_compare.py
