"""Server tĩnh để chạy Habit Tracker trên laptop.

Vì sao không dùng thẳng `python -m http.server`?
Trên Windows, Python đọc MIME type từ registry; nhiều máy map .js -> text/plain,
khi đó trình duyệt từ chối chạy ES module (màn hình trắng). Ở đây ép đúng MIME.

Chạy:  python server.py            -> chỉ laptop (http://localhost:5173)
       python server.py --lan      -> cho iPhone cùng Wi-Fi xem thử (không offline được)
"""
import argparse
import functools
import http.server
import os
import socket
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".css": "text/css",
        ".html": "text/html",
        ".json": "application/json",
        ".webmanifest": "application/manifest+json",
        ".png": "image/png",
        ".svg": "image/svg+xml",
    }

    def end_headers(self):
        # Không cache khi dev -> sửa code chỉ cần F5.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def lan_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))  # không gửi gói tin, chỉ để lấy IP card mạng
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=5173)
    parser.add_argument("--lan", action="store_true", help="mở cho máy khác cùng Wi-Fi")
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()

    host = "0.0.0.0" if args.lan else "127.0.0.1"
    handler = functools.partial(Handler, directory=ROOT)
    try:
        httpd = http.server.ThreadingHTTPServer((host, args.port), handler)
    except OSError as e:
        raise SystemExit(f"Không mở được cổng {args.port} ({e}). Thử: python server.py --port 5174")

    url = f"http://localhost:{args.port}"
    print(f"Habit Tracker đang chạy: {url}")
    if args.lan:
        print(f"Trên iPhone (cùng Wi-Fi) mở Safari: http://{lan_ip()}:{args.port}")
    print("Tắt: Ctrl+C")
    if not args.no_browser:
        webbrowser.open(url)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nĐã tắt server.")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
