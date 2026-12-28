from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
import json,mimetypes,os,threading,traceback
from engine import ROOT,history,run,report,cases,GATE,VERSIONS

lock=threading.Lock()
class Handler(BaseHTTPRequestHandler):
    def send(self,body,kind='application/json'):
        self.send_response(200)
        self.send_header('Content-Type',kind)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path=urlsplit(self.path).path
        if path=='/data':
            runs=history()
            return self.send(json.dumps(dict(cases=cases,runs=runs,gate=GATE,versions=VERSIONS)).encode())
        if path.startswith('/report/'):
            runs=history()
            selected=[r for r in runs if str(r['id'])==path.split('/')[-1]]
            if selected:return self.send(report(selected+[r for r in runs if r['id']!=selected[0]['id']]).encode(),'text/markdown; charset=utf-8')
        name=path[1:] or 'index.html'
        if name not in ('index.html','style.css','app.js','inter.woff2','logo.svg'):return self.send_error(404)
        self.send((ROOT/'static'/name).read_bytes(),mimetypes.guess_type(name)[0] or 'application/octet-stream')

    def do_POST(self):
        v=self.path.split('/')[-1]
        if v not in VERSIONS or self.path!='/run/'+v or self.headers.get('X-Eval')!='run':return self.send_error(400)
        self.send_response(200)
        self.send_header('Content-Type','application/x-ndjson')
        self.end_headers()
        def emit(row):
            self.wfile.write((json.dumps(row)+'\n').encode())
            self.wfile.flush()
        try:
            with lock:emit({'done':run(v,emit)})
        except Exception:
            traceback.print_exc()

if __name__=='__main__':
    for version in VERSIONS:
        if not any(r['version']==version for r in history()):run(version)
    ThreadingHTTPServer((os.getenv('HOST','127.0.0.1'),int(os.getenv('PORT','3000'))),Handler).serve_forever()
