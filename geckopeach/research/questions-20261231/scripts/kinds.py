"""The kind of a question from its words. kind(words, ends) -> plain, short, say (a statement with a question mark), tag, choice, polite (please or a name after it), wh, . (no question)"""
import re
WH = set('who whom whose what which where when why how'.split()); HELP = set("is are was were am do does did have has had can could will would shall should may might must ain".split())
LEAD = set('and but so then well oh ah now or yes no please why what'.split()); PRE = set('in on at to for from with by of about under'.split()); PRO = set('i you he she it we they there not'.split())
root = lambda w: re.sub(r"n?'.*", '', w.lower()); root = (lambda f: lambda w: {'ca': 'can', 'wo': 'will', 'sha': 'shall', 'does': 'does'}.get(f(w), f(w)))(root)
def start(t):
    k = 0
    while k < len(t) - 1 and t[k] in LEAD and not (t[k] in WH and t[k + 1] in HELP): k += 1
    if t[k] in WH or (t[k] in PRE and k + 1 < len(t) and t[k + 1] in WH): return 'wh'
    return 'yn' if t[k] in HELP and k + 1 < len(t) else ''
def kind(words, ends):
    if ends[-1] != '?': return '.'
    t = [root(w) for w in words]; P = []; a = 0
    for i, e in enumerate(ends):
        if e: P.append(t[a:i + 1]); a = i + 1
    l = P[-1]; S = [start(p) for p in P]
    if len(P) > 1 and l[0] in HELP and 1 < len(l) < 5 and all(w in PRO for w in l[1:]) and 'yn' not in S[:-1]: return 'tag'
    q = S[-1] or next((s for s in S[::-1] if s), '')
    if q == 'wh': return 'wh'
    if q == 'yn':
        if 'or' in t[1:] and t[-2:] != ['or', 'not']: return 'choice'
        if len(P) > 1 and S[-1] == '' and len(l) <= 3: return 'polite'
        return 'plain' if len(t) > 2 or S[-1] else 'short'
    return 'short' if len(t) <= 3 else 'say'
