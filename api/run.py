"""Stateless Vercel endpoint for running the fixed local rules."""
import json
import os
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlsplit

from engine import VERSIONS, evaluate

# Public visitors must never trigger paid judge calls.
os.environ['EVAL_JUDGE'] = '0'


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        version = parse_qs(urlsplit(self.path).query).get('version', [''])[0]
        if version not in VERSIONS or self.headers.get('X-Eval') != 'run':
            self.send_error(400)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'application/x-ndjson')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()

        def emit(event):
            self.wfile.write((json.dumps(event) + '\n').encode())
            self.wfile.flush()

        result = evaluate(version, emit)
        result.pop('rows')
        emit({'summary': result})
