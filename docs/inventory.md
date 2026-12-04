# Service inventory

For product purposes and integration relationships, see the [applications and services catalog](applications.md). This page remains the deployment and update-classification reference.

The December 2026 closeout recorded **36 running containers**, with **18 per host**, **25 healthy**, **11 without a configured healthcheck** and **zero unhealthy**. A Docker healthcheck reports its own probe result. Application login, collection freshness and reachability are assessed separately.

| Service family | Responsibility | Deployment and verification |
| --- | --- | --- |
| DNS and ingress | CoreDNS resolves private services. Caddy handles HTTP routing and HTTPS termination. | A shared resolver serves two DNS views. Each host has a local proxy for its workloads. Administration names are published only in the LAN view. |
| Docker management | Dockhand provides an operator view across two engines. Hawser connects the second engine over authenticated TLS. | The gateway accepts the authorized LAN client. Monitoring uses separate read-only Docker proxies. |
| Host management | Cockpit provides a Linux administration console on each host. | Host services rather than Docker workloads. Caddy reaches each loopback backend through a private Unix socket. Linux login and HTTPS were tested. |
| Observability | Beszel hub and agents collect host and container history. The Control Center correlates application and infrastructure evidence. | Host-local collectors publish bounded samples. A restricted SSH pull transports snapshots from the workload host. Glances was retired on both hosts. |
| Documents and personal services | A document application coordinates a parser, a converter, a broker and a database. Other private services use their own data and ingress. | The parser upgrade passed representative document ingestion. A candidate converter failed an email archive compatibility check and was rolled back. |
| Media and background workloads | Media services, library automation and download workers share storage and service dependencies. | A workload VPN isolates the download stack. A worker reconciles the forwarded port and verifies convergence. |
| Host platform | Ubuntu, Docker Engine, Compose, systemd and Tailscale provide the common platform. | Package upgrades stayed within the supported OS release. Boot order, mounts and service availability were checked during controlled restarts. |

## Update classes

| Class | Decision |
| --- | --- |
| UI update | Individual review and verification can be performed through the management interface. |
| Compose only | Related components or pinned images change through reviewed Compose revisions. |
| Critical | Schedule a maintenance window, preserve a recovery path and verify dependencies. |
| Custom build | Rebuild from a recorded base and validate the resulting local image. |
| Deprecated | Confirm dependencies and preserve recovery material before retirement. |

These classifications guide decisions. An update exclusion becomes effective when the deployed container carries it. At closeout, seven exclusions were active and eight were prepared in Compose for later verification. Group updates remain deferred while those exclusions are pending. [Operations and rollback](operations.md)
