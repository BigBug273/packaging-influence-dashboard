#!/usr/bin/env python3
"""Persistent ML prediction HTTP server — loads models once, serves predictions via HTTP."""
import json
import sys
import os
from http.server import HTTPServer, BaseHTTPRequestHandler

# Ensure predict module can be found
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from predict import predict_supervised, predict_unsupervised, get_feature_importance

class PredictionHandler(BaseHTTPRequestHandler):
    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length)
        try:
            inputs = json.loads(body.decode('utf-8'))
            if '/supervised' in self.path:
                result = predict_supervised(inputs)
            elif '/unsupervised' in self.path:
                result = predict_unsupervised(inputs)
            else:
                result = {"error": "Unknown endpoint"}
            self._send_json(200, result)
        except Exception as e:
            self._send_json(500, {"error": str(e)})

    def do_GET(self):
        if '/feature-importance' in self.path:
            try:
                result = get_feature_importance()
                self._send_json(200, result)
            except Exception as e:
                self._send_json(500, {"error": str(e)})
        else:
            self._send_json(200, {"status": "ok", "service": "ml-prediction", "models_loaded": True})

    def _send_json(self, code, data):
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def log_message(self, format, *args):
        pass  # Suppress verbose request logging

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 3030))
    print(f'ML Prediction Server starting on port {port}...')
    # Pre-load models on startup
    from predict import get_models
    get_models()
    print('Models loaded successfully!')
    server = HTTPServer(('0.0.0.0', port), PredictionHandler)
    print(f'Server ready at http://localhost:{port}')
    server.serve_forever()
