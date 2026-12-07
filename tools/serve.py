#!/usr/bin/env python3
"""Local static server for testing Rose's EATS:  python tools/serve.py [port]   (default 8773, serves this folder)

`python -m http.server` keeps a listen queue of only 5 connections. The test suites open many at once (the photo check
sends 12 parallel requests, the browser adds its own), so connections overflowed the queue and were dropped: a photo
"did not respond" or a script never loaded ("migrate is not defined"), which looked like app failures. This server is the
same standard-library file server with a deep queue and one thread per connection. Test use only; GitHub Pages serves
the real site."""
import contextlib, functools, http.server, os, socket, sys


class Server(http.server.ThreadingHTTPServer):
    """Listens on IPv6 and IPv4 at once (like `python -m http.server`): browsers try localhost as ::1 first, and an
    IPv4-only server made every request wait about 2 seconds for that attempt to fail."""
    address_family = socket.AF_INET6
    request_queue_size = 512
    daemon_threads = True
    allow_reuse_address = True

    def server_bind(self):
        with contextlib.suppress(Exception):
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        super().server_bind()


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    # v5.24.2: WebKit opens speculative connections that may never send a request; without a limit such a connection
    # could leave the server waiting indefinitely (seen during WebKit runs). Idle connections now close after 20 s.
    timeout = 20

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8773
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    with Server(("::", port), functools.partial(Handler, directory=root)) as s:
        print(f"serving {root} on http://localhost:{port}/", flush=True)
        s.serve_forever()
