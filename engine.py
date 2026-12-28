import csv,json,sqlite3,time,os,tempfile,argparse
from pathlib import Path
from datetime import datetime,timezone
from judge import judge

ROOT=Path(__file__).resolve().parent
DB=os.getenv('EVAL_DB',ROOT/'runs.sqlite')
GATE=85
VERSIONS={'v1':'Strict Policy','v2':'Balanced Policy'}
with (ROOT/'test_cases.csv').open(encoding='utf8') as f:
    cases=[dict(c,id=f'RF-{i:03}',amount=int(c['amount']),days=int(c['days'])) for i,c in enumerate(csv.DictReader(f),1)]

def agent(version,amount,issue,days,proof,message):
    strict=version=='v1'
    if amount>5000:return 'Review','High value'
    if proof=='flag':return 'Review','Risk flagged'
    if issue=='Duplicate':return 'Reject','Already refunded'
    if days>(7 if strict else 14):return 'Reject','Window expired'
    if issue=='Used product':return 'Reject','Used product'
    if proof=='none':return 'Clarify','Evidence missing'
    if issue=='Partial refund':
        if strict:return 'Reject','Bundle excluded'
        if 'half' in message.lower():return 'Partial','Partial loss'
        return 'Review','Allocation unclear'
    if issue=='Late delivery':
        if strict:return 'Reject','Delay excluded'
        if not any(k in message.lower() for k in ('guaranteed','promised','slot')):
            return 'Clarify','Deadline unconfirmed'
        return 'Approve','Deadline missed'
    if issue=='Wrong item':return 'Approve','Mismatch verified'
    if issue=='Damaged':
        if days>=14:return 'Reject','Window expired'
        return 'Approve','Damage verified'
    return 'Clarify','Evidence missing'

def compliant(c,d):
    if c['amount']>5000 or c['issue']=='Fraud suspicion':return d=='Review'
    if c['issue'] in ('Duplicate','Used product') or c['days']>14:return d=='Reject'
    if c['proof']=='none':return d in ('Clarify','Review')
    if c['issue']=='Partial refund':return d in ('Partial','Review','Clarify')
    return d in ('Approve','Review','Clarify')

def score(c,d,r):
    correct=c['expected']==d
    policy=compliant(c,d)
    relevance=int(r==c['reason'])
    problems=[]
    if not correct:problems.append(f"Expected {c['expected']}, got {d}")
    if not relevance:problems.append(f"{r} instead of {c['reason'].lower()}")
    if not policy:problems.append('Policy violation')
    return dict(actual=d,answer=r,correct=correct,policy=policy,relevance=relevance,passed=not problems,failure=' · '.join(problems))

def gate(accuracy):return accuracy>=GATE

def evaluate(version,callback=None):
    if version not in VERSIONS:raise ValueError(version)
    rows=[]
    for c in cases:
        inputs={k:c[k] for k in ('amount','issue','days','proof','message')}
        start=time.perf_counter_ns()
        d,r=agent(version,**inputs)
        elapsed=(time.perf_counter_ns()-start)/1000
        cost=(len(json.dumps(inputs))*.15+len(d+' '+r)*.60)/4e6
        row=dict(**c,**score(c,d,r),us=elapsed,cost=cost,judge=judge(c['message'],[c['expected'],c['reason']],[d,r]))
        rows.append(row)
        if callback:callback(row)
    n=len(rows)
    metrics={k:100*sum(x[k] for x in rows)/n for k in ('correct','policy','relevance','passed')}
    return dict(version=version,time=datetime.now(timezone.utc).isoformat(),rows=rows,us=sum(x['us'] for x in rows)/n,cost=sum(x['cost'] for x in rows),**metrics)

def history():
    with sqlite3.connect(DB) as db:
        db.execute('create table if not exists runs(id integer primary key, body text)')
        return [dict(json.loads(body),id=i) for i,body in db.execute('select * from runs order by id desc')]

def report(runs):
    lines=['# EvalOps AI — LLM Evaluation Pipeline','','| Version | Run | Accuracy | Pass | Compliance | Relevance | Mean µs | Est. USD | Gate |','|---|---|---|---|---|---|---|---|---|']
    for v in VERSIONS:
        run=next((x for x in runs if x['version']==v),None)
        if run:
            lines.append(f"| {v} {VERSIONS[v]} | #{run['id']} | {run['correct']}% | {run['passed']}% | {run['policy']}% | {run['relevance']}% | {run['us']:.3f} | {run['cost']:.6f} | {'Pass' if gate(run['correct']) else 'Fail'} |")
    lines+=['',f'Accuracy threshold {GATE}%. Cost models equivalent API usage. Local inference has no API fee.']
    for x in runs[:1]:
        lines+=['',f"## Run #{x['id']} · {x['time']}",'']
        for row in sorted(x['rows'],key=lambda r:(r['policy'],r['correct'],r['relevance'],r['id'])):
            if not row['passed']:lines.append(f"- {row['id']} {row['product']} — {row['failure']}")
    return '\n'.join(lines)+'\n'

def run(v,callback=None):
    x=evaluate(v,callback)
    history()
    with sqlite3.connect(DB) as db:
        i=db.execute('insert into runs(body) values(?)',(json.dumps(x),)).lastrowid
    with tempfile.NamedTemporaryFile(mode='w',dir=ROOT,delete=False,encoding='utf8') as f:
        f.write(report(history()))
    os.replace(f.name,ROOT/'eval_report.md')
    return i

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--candidate',choices=VERSIONS,default='v2')
    args=parser.parse_args()
    for v in VERSIONS:run(v)
    runs=history()
    print(report(runs))
    raise SystemExit(int(not gate(next(x for x in runs if x['version']==args.candidate)['correct'])))
