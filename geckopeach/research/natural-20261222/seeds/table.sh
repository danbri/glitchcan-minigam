#!/bin/bash
# table.sh <scores.json> <out.txt>: all comparisons of README.md, both references
: > $2; for r in 0 1; do for q in "v1,v2 c1,c2" "k8,v1,v2,v3 c0,c1,c2,c3" "k8,v1,v2,v3 d0,d1,c2,d3" "v1,v2 k2" "v1,v2,v3 k2" "v1,v2 y574" "v1,v2,v3 y574" "v1,v2,v3 k8" "d0,d1,c2,d3 k2" "k8,v1,v2,v3 c0a,c1a,c2a,c3a" "c2 c2a" "d0,d1,d3 c0a,c1a,c3a" "k8 y574" "k8 k2"; do set -- $1 $2 $q; echo "## reference $r: $3 minus $4"; python3 stats.py $1 $3 $4 --ref $r 2>/dev/null; done >> $2; done
