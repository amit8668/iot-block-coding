#!/usr/bin/env python3
"""Static server plus a deliberately narrow Arduino CLI build/upload API."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile
import threading
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parent
HOST = os.environ.get("IOT_BLOCK_HOST", "0.0.0.0")
PORT = int(os.environ.get("IOT_BLOCK_PORT", "8000"))
def find_arduino_cli() -> str | None:
    configured = os.environ.get("ARDUINO_CLI")
    candidates = [configured, shutil.which("arduino-cli"), str(Path.home() / "bin" / "arduino-cli")]
    return next((candidate for candidate in candidates if candidate and Path(candidate).is_file()), None)


ARDUINO_CLI = find_arduino_cli()
MAX_CODE_BYTES = 512 * 1024
BUILD_LOCK = threading.Lock()
BOARDS = {
    "esp32": "esp32:esp32:esp32",
    "esp8266": "esp8266:esp8266:nodemcuv2",
}


def run_cli(arguments: list[str], timeout: int = 120) -> subprocess.CompletedProcess[str]:
    if not ARDUINO_CLI:
        raise RuntimeError(
            "Arduino CLI is not installed on the server. Install arduino-cli, "
            "restart server.py, then install the ESP32/ESP8266 board core."
        )
    return subprocess.run(
        [ARDUINO_CLI, *arguments],
        cwd=ROOT,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        timeout=timeout,
        check=False,
    )


def detected_ports() -> list[dict[str, object]]:
    result = run_cli(["board", "list", "--format", "json"], timeout=20)
    if result.returncode != 0:
        raise RuntimeError(result.stdout.strip() or "Unable to list serial ports.")
    payload = json.loads(result.stdout or "{}")
    entries = payload.get("detected_ports", payload if isinstance(payload, list) else [])
    ports: list[dict[str, object]] = []
    for entry in entries:
        port = entry.get("port", entry)
        address = port.get("address") or port.get("label")
        if not address:
            continue
        # Built-in ttyS ports are not USB development boards and make the
        # selector needlessly ambiguous on Linux lab machines.
        if os.name != "nt" and not (address.startswith("/dev/ttyUSB") or address.startswith("/dev/ttyACM")):
            continue
        matches = entry.get("matching_boards") or []
        properties = port.get("properties") or {}
        description = (
            properties.get("product")
            or properties.get("PRODUCT")
            or properties.get("serialNumber")
            or properties.get("SERIAL_NUMBER")
            or ""
        )
        label = address + (f" — {description}" if description and description != address else "")
        ports.append({
            "address": address,
            "label": label,
            "protocol": port.get("protocol") or "serial",
            "board": matches[0].get("name", "") if matches else "",
            "fqbn": matches[0].get("fqbn", "") if matches else "",
            "accessible": os.access(address, os.R_OK | os.W_OK),
        })
    return ports


def upload_help(output: str, port: str) -> str:
    lower = output.lower()
    suggestions: list[str] = []
    if "permission denied" in lower or "access is denied" in lower:
        suggestions.append(
            "Serial permission denied. On Linux run: sudo usermod -aG dialout $USER, "
            "then sign out and sign in again."
        )
    if "busy" in lower or "resource temporarily unavailable" in lower:
        suggestions.append("Close Arduino Serial Monitor and any program currently using the selected port.")
    if "failed to connect" in lower or "no serial data received" in lower or "connecting..." in lower:
        suggestions.append(
            "Confirm the selected port is the ESP32. If it is, hold the BOOT button, click Upload, "
            "and release BOOT when writing begins."
        )
    if "no such file" in lower or "cannot open" in lower:
        suggestions.append("The port changed or disconnected. Reconnect the USB cable and click Ports.")
    if not suggestions:
        suggestions.append(f"Check that {port} is the ESP32 port, use a data-capable USB cable, and retry.")
    return "\n\nSuggested fix:\n- " + "\n- ".join(suggestions)


class Handler(SimpleHTTPRequestHandler):
    server_version = "IoTBlockLab/1.0"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_json(self, status: int, payload: dict) -> None:
        data = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            self.wfile.write(data)
        except BrokenPipeError:
            pass

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/status":
            self.send_json(HTTPStatus.OK, {
                "ok": True,
                "cliAvailable": bool(ARDUINO_CLI),
                "cliPath": ARDUINO_CLI or "",
                "boards": BOARDS,
            })
            return
        if path == "/api/ports":
            try:
                self.send_json(HTTPStatus.OK, {"ok": True, "ports": detected_ports()})
            except Exception as error:
                self.send_json(HTTPStatus.SERVICE_UNAVAILABLE, {"ok": False, "error": str(error)})
            return
        super().do_GET()

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        if path not in ("/api/compile", "/api/upload"):
            self.send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Unknown API endpoint."})
            return
        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            if content_length <= 0 or content_length > MAX_CODE_BYTES:
                raise ValueError("Sketch is empty or too large.")
            request = json.loads(self.rfile.read(content_length))
            code = request.get("code", "")
            board = request.get("board", "")
            port = request.get("port", "")
            if not isinstance(code, str) or not code.strip():
                raise ValueError("No Arduino code was supplied.")
            if board not in BOARDS:
                raise ValueError("Unsupported board selection.")
            if path == "/api/upload":
                available = {item["address"] for item in detected_ports()}
                if not port or port not in available:
                    raise ValueError("Select a currently connected serial port.")
            result = self.build(code, BOARDS[board], port if path == "/api/upload" else None)
            self.send_json(HTTPStatus.OK if result["ok"] else HTTPStatus.BAD_REQUEST, result)
        except subprocess.TimeoutExpired:
            self.send_json(HTTPStatus.REQUEST_TIMEOUT, {"ok": False, "error": "Arduino operation timed out."})
        except (ValueError, RuntimeError, json.JSONDecodeError) as error:
            self.send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(error)})
        except Exception as error:
            self.send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": f"Server error: {error}"})

    def build(self, code: str, fqbn: str, port: str | None) -> dict:
        with BUILD_LOCK, tempfile.TemporaryDirectory(prefix="iot-block-build-") as temp:
            sketch_dir = Path(temp) / "IoTBlockSketch"
            build_dir = Path(temp) / "build"
            sketch_dir.mkdir()
            build_dir.mkdir()
            (sketch_dir / "IoTBlockSketch.ino").write_text(code, encoding="utf-8")
            compile_result = run_cli([
                "compile", "--fqbn", fqbn, "--output-dir", str(build_dir), str(sketch_dir)
            ])
            output = compile_result.stdout
            if compile_result.returncode != 0:
                return {"ok": False, "stage": "compile", "output": output, "error": "Compilation failed."}
            if port is None:
                return {"ok": True, "stage": "compile", "output": output}
            upload_result = run_cli([
                "upload", "--port", port, "--fqbn", fqbn,
                "--input-dir", str(build_dir), str(sketch_dir)
            ])
            output += "\n" + upload_result.stdout
            if upload_result.returncode:
                output += upload_help(upload_result.stdout, port)
            return {
                "ok": upload_result.returncode == 0,
                "stage": "upload",
                "output": output,
                "error": "Upload failed." if upload_result.returncode else "",
            }


if __name__ == "__main__":
    print(f"IoT Block Lab: http://127.0.0.1:{PORT}")
    print("Arduino CLI:", ARDUINO_CLI or "not found")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
