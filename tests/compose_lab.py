"""Run the Compose networking example in a disposable, unpublished Linux lab."""

import http.client
import ipaddress
from pathlib import Path
import socket
import ssl
import struct
import subprocess
import tempfile
import time
import uuid

ROOT = Path(__file__).resolve().parents[1]
ZONE = "gateway.lab.test"


def command(args, capture=True):
    return subprocess.run(args, text=True, capture_output=capture, check=True).stdout


def network_address(ctr):
    raw = command(["docker", "inspect", "--format",
                   "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}", ctr])
    return str(ipaddress.IPv4Address(raw.strip()))


def read_exact(conn, size):
    out = bytearray()
    while len(out) < size:
        chunk = conn.recv(size - len(out))
        if not chunk:
            raise ValueError("short DNS response")
        out.extend(chunk)
    return bytes(out)


def skip_name(packet, offset):
    while packet[offset]:
        length = packet[offset]
        if length & 0xc0 == 0xc0:
            return offset + 2
        if length > 63:
            raise ValueError("unexpected DNS label")
        offset += length + 1
    return offset + 1


def query(address, name, tcp):
    ident = 37
    question = b"".join(bytes([len(word)]) + word.encode() for word in name.split(".")) + b"\0"
    payload = struct.pack("!HHHHHH", ident, 0, 1, 0, 0, 0) + question + struct.pack("!HH", 1, 1)
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM if tcp else socket.SOCK_DGRAM) as conn:
        conn.settimeout(2)
        conn.connect((address, 1053))
        if tcp:
            conn.sendall(struct.pack("!H", len(payload)) + payload)
            reply = read_exact(conn, struct.unpack("!H", read_exact(conn, 2))[0])
        else:
            conn.sendall(payload)
            reply = conn.recv(512)
    rid, flags, _, count, _, _ = struct.unpack("!HHHHHH", reply[:12])
    assert rid == ident and flags & 0x8000 and flags & 0x0400, "expected authoritative reply"
    if name == ZONE:
        assert flags & 15 == 0 and count == 1, "expected one A answer"
        answer = skip_name(reply, skip_name(reply, 12) + 4)
        kind, record_class, _, size = struct.unpack("!HHIH", reply[answer:answer + 10])
        assert (kind, record_class, size) == (1, 1, 4), "expected an Internet A record"
        assert reply[answer + 10:answer + 14] == socket.inet_aton("192.0.2.45"), "unexpected A record"
    else:
        assert flags & 15 == 3 and count == 0, "expected NXDOMAIN"


def https_request(ip, context, path):
    with socket.create_connection((ip, 8443), timeout=3) as tcp:
        with context.wrap_socket(tcp, server_hostname=ZONE) as conn:
            conn.sendall(f"GET {path} HTTP/1.1\r\nHost: {ZONE}\r\nConnection: close\r\n\r\n".encode())
            reply = http.client.HTTPResponse(conn)
            reply.begin()
            return reply.status, reply.read()


def main():
    project = "portfolio-check-" + uuid.uuid4().hex[:8]
    compose = ["docker", "compose", "-f", str(ROOT / "examples/compose/compose.yaml"), "-p", project]
    command(compose + ["config", "--quiet"])
    print("Compose configuration valid", flush=True)
    try:
        command(compose + ["up", "-d", "--wait", "--wait-timeout", "35", "--pull", "never"], capture=False)
        resolver = command(compose + ["ps", "-q", "resolver"]).strip()
        gateway = command(compose + ["ps", "-q", "gateway"]).strip()
        workload = command(compose + ["ps", "-q", "workload"]).strip()
        assert command(["docker", "inspect", "--format", "{{.State.Health.Status}}", workload]).strip() == "healthy"
        published = command(["docker", "inspect", "--format", "{{json .HostConfig.PortBindings}}", resolver, gateway, workload])
        assert all(line in ("{}", "null") for line in published.splitlines()), "unexpected host port"
        dns_ip = network_address(resolver)
        gateway_ip = network_address(gateway)
        for tcp in (False, True):
            query(dns_ip, ZONE, tcp)
            query(dns_ip, "unlisted.lab.test", tcp)
        print("Healthcheck, authoritative DNS A/NXDOMAIN over UDP and TCP passed", flush=True)

        with tempfile.TemporaryDirectory(prefix="portfolio-ca-") as directory:
            ca = Path(directory) / "lab-ca"
            for _ in range(10):
                copy = subprocess.run(compose + ["exec", "-T", "gateway", "/bin/cat",
                                                 "/data/caddy/pki/authorities/local/root.crt"],
                                      capture_output=True, check=False)
                if copy.returncode == 0 and copy.stdout.startswith(b"-----BEGIN " + b"CERTIFICATE-----"):
                    ca.write_bytes(copy.stdout)
                    break
                time.sleep(.4)
            assert ca.is_file(), "gateway did not issue an ephemeral CA"
            trusted = ssl.create_default_context(cafile=str(ca))
            assert https_request(gateway_ip, trusted, "/") == (200, b"synthetic workload")
            assert https_request(gateway_ip, trusted, "/ready") == (200, b"ready")
            assert https_request(gateway_ip, trusted, "/absent") == (404, b"not found")
            try:
                https_request(gateway_ip, ssl.create_default_context(), "/")
            except ssl.SSLCertVerificationError:
                pass
            else:
                raise AssertionError("expected the default trust store to reject the lab CA")
        print("Caddy TLS with ephemeral CA, proxy readiness and negative checks passed", flush=True)
    except (subprocess.CalledProcessError, AssertionError, OSError, ValueError):
        command(compose + ["logs", "--tail", "15"], capture=False)
        raise
    finally:
        command(compose + ["down", "--volumes", "--remove-orphans"], capture=False)
        label = "label=com.docker.compose.project=" + project
        for inventory in (["docker", "ps", "-aq"], ["docker", "network", "ls", "-q"], ["docker", "volume", "ls", "-q"]):
            assert not command(inventory + ["--filter", label]).strip(), "lab resources remain"
        print("Temporary resources removed", flush=True)


if __name__ == "__main__":
    main()
