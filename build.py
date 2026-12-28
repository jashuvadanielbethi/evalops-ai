"""Create the public Vercel assets without packaging the local run database."""
import os
import json
import shutil

from engine import ROOT, GATE, VERSIONS, cases, evaluate

if __name__ == '__main__':
    os.environ['EVAL_JUDGE'] = '0'
    output = ROOT / 'dist'
    shutil.copytree(ROOT / 'static', output, dirs_exist_ok=True)
    runs = [dict(evaluate(v), id=i) for i, v in enumerate(VERSIONS, 1)]
    payload = dict(runs=runs[::-1], cases=cases, gate=GATE, versions=VERSIONS)
    (output / 'baseline.json').write_text(json.dumps(payload), encoding='utf8')
    index = output / 'index.html'
    index.write_text(index.read_text(encoding='utf8').replace('<html ', '<html data-hosted="true" '), encoding='utf8')
    print('Dashboard built with', len(cases), 'cases and', len(runs), 'baseline evaluations')
