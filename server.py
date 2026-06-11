import http.server
import socketserver
import urllib.request
import urllib.parse
import os
import sys

PORT = 8000
DIRECTORY = os.path.abspath(os.path.dirname(__file__))

class ProxyHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def end_headers(self):
        # Add CORS headers to all responses
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Accept')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        parsed_path = urllib.parse.urlparse(self.path)
        if parsed_path.path == '/proxy':
            query = urllib.parse.parse_qs(parsed_path.query)
            target_url = query.get('url', [None])[0]
            if not target_url:
                self.send_response(400)
                self.send_header('Content-type', 'text/plain')
                self.end_headers()
                self.wfile.write(b"Missing url parameter")
                return

            print(f"[Proxy] Fetching: {target_url}")
            try:
                # Set up the request with standard browser User-Agent
                req = urllib.request.Request(
                    target_url,
                    headers={
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                        'Accept': 'application/xml, text/xml, application/rss+xml, application/json, */*'
                    }
                )
                with urllib.request.urlopen(req, timeout=10) as response:
                    content = response.read()
                    status_code = response.getcode()
                    
                    self.send_response(status_code)
                    # Copy headers from target (except security/CORS ones we want to control)
                    for key, val in response.getheaders():
                        kl = key.lower()
                        if kl not in ['access-control-allow-origin', 'content-security-policy', 'x-frame-options', 'transfer-encoding', 'content-encoding']:
                            self.send_header(key, val)
                    
                    self.end_headers()
                    self.wfile.write(content)
            except Exception as e:
                print(f"[Proxy Error] {str(e)}")
                self.send_response(502)
                self.send_header('Content-type', 'text/plain')
                self.end_headers()
                self.wfile.write(f"Proxy request failed: {str(e)}".encode('utf-8'))
            return
        
        # Otherwise, fall back to default handler for static files
        super().do_GET()

if __name__ == '__main__':
    # Force output buffering off so console logs show up immediately
    try:
        sys.stdout.reconfigure(line_buffering=True)
        sys.stderr.reconfigure(line_buffering=True)
    except AttributeError:
        # Fallback for older python versions
        pass
    
    # Allow port reuse
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), ProxyHandler) as httpd:
        print(f"[Server] Running at http://localhost:{PORT}")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n[Server] Shutting down...")
            sys.exit(0)
