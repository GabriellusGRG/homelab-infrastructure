# Homelab Infrastructure

A two-host Linux infrastructure portfolio covering system operations, Docker Compose, networking, secure monitoring, automation and incident recovery. One host provides DNS, TLS ingress and monitoring. The other runs application workloads and collects local telemetry. The [architecture](docs/architecture.md) shows the two roles, how services interact and where failures can occur.
The [project evolution](docs/project-evolution.md) traces the design choices, reliability work and remaining limitations.
The [applications and services catalog](docs/applications.md) explains the active software roles and their integrations.

## v1.5 — Infrastructure Management & Security Consolidation

The December 2026 maintenance window added multi-host Docker and Ubuntu administration, consolidated telemetry, reviewed images and vulnerabilities, and verified both hosts after controlled restarts. The [service inventory](docs/inventory.md) records component responsibilities and update policy. The [security notes](docs/security.md) describe the administration boundary, private PKI and remaining exposure.

| Linux hosts | Running containers | Healthy | Without healthcheck | Unhealthy |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 36 | 25 | 11 | 0 |

Counts represent the maintenance closeout. Seven host metric families were verified per host. [Remaining checks](docs/limitations.md) include certificate renewal, storage recovery, VPN reachability and converter remediation.

## Explore the Control Center

[**Open the interactive demo**](https://gabriellusgrg.github.io/homelab-infrastructure/demo/)

The interactive demo shows how operators distinguish a running container from a successful application check, and a retained sample from a fresh measurement. Try **Degraded service**, then switch from **Stale telemetry** to **Recovery**. Use **Services** to inspect the evidence behind a status and **Containers** to search, filter, sort or group the inventory. The demo uses synthetic data. Scenarios show observation timestamps, collection failures, TLS warnings and recovered host and container metrics.

[![Control Center Overview showing health states and two synthetic hosts](docs/screenshots/overview.png)](docs/screenshots/README.md)

## Engineering evidence

| Case study | What the tests established |
| --- | --- |
| [Port-sync incident and recovery](docs/case-studies/port-sync.md) | Journal evidence narrowed the cause of a forced stop. The fix passed graceful shutdown, input validation and repeated-run tests while leaving neighboring workloads running. |
| [Secure multi-host monitoring](docs/case-studies/multi-host-monitoring.md) | A restricted SSH pull returned only the permitted sample. Interrupting the transport retained the last valid sample. The next scheduled successful pull restored fresh data. |
| [Credential management and graceful degradation](docs/case-studies/credential-management.md) | File-access checks confirmed scoped access. Regression tests verified that an incomplete credential affected only the integration that needed it. |
| [Homelab Control Center](docs/case-studies/control-center.md) | Browser checks across nine viewport widths verified navigation, filters and keyboard-accessible details. The production check reproduced and verified a fix for a filter that could lag behind polling. |

## Technologies and examples

- **Linux operations:** Docker, Docker Compose, systemd, journald, healthchecks and targeted rollback.
- **Networking and access:** CoreDNS, Caddy, TLS and private access over Tailscale, with WireGuard in the VPN architecture.
- **Observability and automation:** read-only Docker queries, authenticated REST integrations, bounded SSH transport and scheduled sample collection.

The [examples](examples/README.md) cover DNS over UDP and TCP, synthetic HTTPS, sampling and port reconciliation. The [operations guide](docs/operations.md) explains troubleshooting and regression tests. [Limits and roadmap](docs/limitations.md) records the open checks. See the [license scope](LICENSE.md) and [upstream attributions](docs/attributions.md) for reuse.

## Run the demo locally

From the repository root, run this command with Python 3 and open [the local demo](http://127.0.0.1:8080/).

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory demo
```

> **Sintesi italiana** — Portfolio di amministrazione Linux, rete, monitoraggio e troubleshooting su due host. I casi di studio riportano interventi, prove e limiti. La demo usa dati sintetici.
