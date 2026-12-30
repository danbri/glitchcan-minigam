"""The sound of our forms as numbers, with the same program as for the readers (collect.one).   python3 heard.py <out.pkl> <texts.json {id: text}> <folder with form/id.wav> <forms ...>    JOBS"""
import json, os, pickle, subprocess, sys; from multiprocessing import Pool; from collect import one, H
if __name__ == '__main__':
    out, texts, d, *N = sys.argv[1:]; T = json.load(open(texts)); P = json.loads(subprocess.run(['node', H + '/say.mjs'], input=json.dumps(T), capture_output=True, text=True, check=True).stdout); J = [(i, n, T[i], P[i], open(f'{d}/{n}/{i}.wav', 'rb').read()) for n in N for i in T if os.path.exists(f'{d}/{n}/{i}.wav')]
    with Pool(int(os.environ.get('JOBS', 2))) as p: R = [r for r in p.imap(one, J, chunksize=4) if r]
    pickle.dump(R, open(out, 'wb')); print(len(R), 'of', len(J))
