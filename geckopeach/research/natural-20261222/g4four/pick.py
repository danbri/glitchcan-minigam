"""Step 1 of the choice (README.md section 5): of the voices with margin >= 0.03 the eight with the smallest strain.   python3 pick.py <scores.json>  -> name=mix, one on each line"""
import sys, json
sys.argv, a = ['x'], sys.argv; import re
exec(open(__file__.replace('pick.py', 'rounds.py')).read().split("if __name__")[0])
J = json.load(open(a[1])); print('\n'.join(f"{k}={J[k]['of'].replace(' ', '')}" for k in sorted((k for k in J if J[k]['margin'] >= .03), key=lambda k: strain(J[k]['of']))[:8]))
