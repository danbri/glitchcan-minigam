"""Text normalisation and word error rate, shared by every judge (same rules as tools/whisper-score.py,
so numbers stay comparable). normalise(): lower case, apostrophes removed (it's > its), other punctuation
to spaces, digits to words, a few written forms to spoken ones (mr > mister), British and American spellings
of common words folded to one form.
API: normalise(s) -> [words]; edits(ref_words, hyp_words) -> int; wer(ref, hyp) -> float (edits / ref words,
can exceed 1); corpus_wer(refs, hyps) -> total edits / total reference words."""
import re

ONES = ('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen '
        'sixteen seventeen eighteen nineteen').split()
TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
# Written forms a recogniser may output for words a reference spells out (LibriSpeech writes MISTER).
ABBREV = {'mr': 'mister', 'mrs': 'missus', 'dr': 'doctor', 'ok': 'okay', 'st': 'saint'}
# British > American spelling for words a judge may spell either way (Harvard sentences, LibriSpeech).
SPELLING = {'colour': 'color', 'favour': 'favor', 'honour': 'honor', 'labour': 'labor', 'neighbour': 'neighbor',
            'grey': 'gray', 'centre': 'center', 'theatre': 'theater', 'travelled': 'traveled',
            'travelling': 'traveling', 'jewellery': 'jewelry', 'defence': 'defense', 'cheque': 'check',
            'storey': 'story', 'plough': 'plow', 'tonne': 'ton', 'whisky': 'whiskey'}

def num2words(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ('' if n % 10 == 0 else ' ' + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + ' hundred' + ('' if n % 100 == 0 else ' ' + num2words(n % 100))
    if n < 10000 and n % 1000 == 0: return ONES[n // 1000] + ' thousand'
    return ' '.join(ONES[int(d)] for d in str(n))

def normalise(s):
    s = s.lower().replace('’', "'").replace("'", '')
    s = re.sub(r'(\d),(\d)', r'\1\2', s)
    s = re.sub(r'\d+', lambda m: ' ' + num2words(int(m.group())) + ' ', s)
    s = re.sub(r'[^a-z ]+', ' ', s)
    out = []
    for w in s.split():
        w = ABBREV.get(w, w)
        out.extend(SPELLING.get(w, w).split())
    return out

def edits(ref, hyp):
    """Levenshtein distance over word lists (substitutions, insertions, deletions; each cost 1)."""
    d = list(range(len(hyp) + 1))
    for i, r in enumerate(ref, 1):
        p, d[0] = d[0], i
        for j, h in enumerate(hyp, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (r != h))
    return d[len(hyp)]

def wer(ref, hyp):
    r = normalise(ref)
    return edits(r, normalise(hyp)) / max(1, len(r))

def corpus_wer(refs, hyps):
    e = n = 0
    for r, h in zip(refs, hyps):
        rw = normalise(r); e += edits(rw, normalise(h)); n += len(rw)
    return e / max(1, n)
