# Applications & Services

**Inventory baseline: 3 December 2026.** This catalog describes distinct applications, platform technologies and supporting services recorded in the private inventory and public v1.5 documentation. It complements the [service inventory](inventory.md), the reference for deployment and update classifications. The closeout count of 36 refers to running containers, not distinct products; a product may use several containers or have instances on both hosts.

Descriptions reflect the documented deployment at that date and are not a live health assessment. No third-party logos are reproduced: the [attribution record](attributions.md) does not establish redistribution permission for those marks. Product names link to official project or upstream pages.

## Operating Systems & Containerization

| Technology | General purpose and Homelab role | Integration and dependencies | Official project |
| --- | --- | --- | --- |
| Ubuntu Server | Linux server operating system; host platform on both machines. | Runs Docker, systemd services, network services and application workloads. | [Ubuntu Server](https://ubuntu.com/server/docs/) |
| Docker Engine | Container runtime for packaging and isolating processes; runs containerized services across both hosts. | Managed through Compose projects; selected read-only APIs feed monitoring. | [Docker Engine](https://docs.docker.com/engine/) |
| Docker Compose | Declarative multi-container deployment; organizes related services and dependencies. | Used with Docker Engine for application stacks, databases, brokers and gateways. | [Docker Compose](https://docs.docker.com/compose/) |
| Alpine Linux | Small Linux distribution used as the container base for the custom port reconciliation worker. | Worker also depends on the VPN workload and download client's forwarded-port interface. | [Alpine Linux](https://www.alpinelinux.org/) |
| systemd | Linux service manager and scheduler; coordinates host services and periodic collection. | Starts the custom host sampler and timer; participates in boot and shutdown ordering. | [systemd](https://systemd.io/) |
| OpenSSH | Secure remote shell and transport; provides a constrained path for moving telemetry snapshots between hosts. | Used by the restricted sampler pull and for recovery and administration. | [OpenSSH](https://www.openssh.org/) |

## Infrastructure & Networking

| Service | General purpose and Homelab role | Integration and dependencies | Official project |
| --- | --- | --- | --- |
| CoreDNS | Extensible DNS server; provides the consolidated resolver and network-specific DNS views. | Resolves private service names and works with the local reverse proxies. | [CoreDNS](https://coredns.io/) |
| Caddy | Web server and reverse proxy with automatic HTTPS capabilities; terminates TLS and routes requests on each host. | Routes to local applications and administration interfaces; a separate restricted gateway serves the selectively published resume application. | [Caddy](https://caddyserver.com/) |
| Samba | SMB file sharing for network clients; provides access to shared Homelab storage. | Storage availability is a dependency for selected workloads; mount and service order matter during recovery. | [Samba](https://www.samba.org/) |
| Tailscale | Mesh VPN based on WireGuard; connects authorized devices and supports private access between hosts. | Used for private reachability and as part of the workload egress design. | [Tailscale](https://tailscale.com/docs/) |
| WireGuard | VPN protocol and implementation for encrypted tunnels. | Used in the network and workload VPN design with network-management components. | [WireGuard](https://www.wireguard.com/) |
| Custom VPN egress integration | Homelab-specific integration providing an isolated egress path for selected workloads and an exit-node function. | Connects VPN tunnel and overlay components; download workloads depend on the isolated path. | [Network design notes](networking.md) |

## Administration & Management

| Service | General purpose and Homelab role | Integration and dependencies | Official project |
| --- | --- | --- | --- |
| Cockpit | Browser-based Linux host administration; provides a host console on both machines. | Reached through each host's private proxy path and Linux authentication. | [Cockpit](https://cockpit-project.org/) |
| Dockhand | Docker management interface; provides lifecycle and administration across the two engines. | Connects locally and to the second host through Hawser over authenticated TLS. | [Dockhand](https://github.com/Finsys/dockhand) |
| Hawser | Remote Docker Engine connector for Dockhand. | Exposes the workload host's Docker management API over authenticated TLS, forming an administrative boundary. | [Hawser](https://github.com/Finsys/hawser) |
| Homepage Control Center | Homelab customization of the upstream Homepage dashboard, extended as an operator control center; based on Homepage rather than built from scratch. | Presents service links and combines application checks with Beszel and Homelab collector evidence. | [Homepage](https://gethomepage.dev/) · [Control Center case study](case-studies/control-center.md) |

## Monitoring & Observability

| Service | General purpose and Homelab role | Integration and dependencies | Official project |
| --- | --- | --- | --- |
| Beszel | Lightweight host and container monitoring with history; one hub and agents on both hosts are grouped here. | Agents report to the hub; the Control Center displays selected monitoring evidence. | [Beszel](https://beszel.dev/) |
| HAProxy read-only monitoring proxies | HAProxy is a reverse proxy and load balancer; custom restricted proxies expose selected Docker monitoring endpoints without lifecycle controls. | The Control Center queries these paths for container inventory and status; Dockhand remains the administration tool. | [HAProxy](https://www.haproxy.org/) · [Monitoring case study](case-studies/multi-host-monitoring.md) |
| Homelab sample collector | Custom Python collector installed as systemd service and timer on both hosts; gathers bounded host metrics and application evidence. | Restricted SSH pull transfers validated snapshots between hosts; the Control Center shows freshness and collection state. | [Observability notes](observability.md) · [Monitoring case study](case-studies/multi-host-monitoring.md) |

## Security & Credential Management

| Service | General purpose and Homelab role | Integration and dependencies | Official project |
| --- | --- | --- | --- |
| Vaultwarden | Lightweight, self-hosted server compatible with Bitwarden clients; provides private credential storage. | Deployed behind private ingress and relies on persistent application data. | [Vaultwarden](https://github.com/dani-garcia/vaultwarden) |

## Document Management & Productivity

| Service | General purpose and Homelab role | Integration and dependencies | Official project |
| --- | --- | --- | --- |
| Paperless-ngx | Document management with OCR, indexing and workflow features. | Uses PostgreSQL, Valkey as task broker, Apache Tika for parsing and Gotenberg for conversion. | [Paperless-ngx](https://docs.paperless-ngx.com/) |
| Reactive Resume | Self-hosted resume builder supporting private use and a separately gated selective publication path. | Uses its own PostgreSQL deployment and a dedicated gateway for the limited public surface. | [Reactive Resume](https://github.com/reactive-resume/reactive-resume) · [Security notes](security.md) |

## Media & Entertainment

| Service | General purpose and Homelab role | Integration and dependencies | Official project |
| --- | --- | --- | --- |
| Jellyfin | Open-source media server for managing and streaming a personal library. | Uses shared storage and host media resources. | [Jellyfin](https://jellyfin.org/) |
| Navidrome | Self-hosted music streaming server. | Reads a music library from shared storage and serves compatible clients. | [Navidrome](https://www.navidrome.org/) |
| Aurral | Self-hosted audio streaming application; two documented instances are grouped as one product. | Integrates with separate library and client contexts using Homelab storage and network. | [Aurral](https://github.com/lklynet/aurral) |
| slskd | Web client and server for Soulseek network transfers. | Runs as a media workload and shares the isolated download network path. | [slskd](https://github.com/slskd/slskd) |
| Seerr | Request and discovery interface for media libraries. | Coordinates requests with library automation services. | [Seerr](https://github.com/seerr-team/seerr) |
| Prowlarr | Indexer manager for the *Arr application ecosystem. | Supplies configured indexer information to Sonarr and Radarr. | [Prowlarr](https://prowlarr.com/) |
| Sonarr | Series library automation and organization. | Integrates with Prowlarr, download client, subtitle management and media library. | [Sonarr](https://sonarr.tv/) |
| Radarr | Film library automation and organization. | Integrates with Prowlarr, download client, subtitle management and media library. | [Radarr](https://radarr.video/) |
| Bazarr | Subtitle search and synchronization companion for media libraries. | Integrates with Sonarr and Radarr and updates library metadata. | [Bazarr](https://www.bazarr.media/) |
| qBittorrent | BitTorrent download client. | Operates within the isolated workload VPN; automation services coordinate transfers. | [qBittorrent](https://www.qbittorrent.org/) |
| Gluetun | VPN client container providing network routing for selected workloads. | Provides the network namespace used by the download stack and port reconciliation worker. | [Gluetun](https://github.com/qdm12/gluetun) |

## Databases & Supporting Services

| Service | General purpose and Homelab role | Integration and dependencies | Official project |
| --- | --- | --- | --- |
| PostgreSQL | Relational database; two application-scoped deployments support Paperless-ngx and Reactive Resume. | Each instance is dedicated to its application and is not shared across those products. | [PostgreSQL](https://www.postgresql.org/) |
| Valkey | In-memory data store used for queues and transient coordination. | Provides Paperless-ngx task-broker functionality. | [Valkey](https://valkey.io/) |
| Apache Tika | Content detection and text extraction toolkit. | Supports document parsing and indexing for Paperless-ngx. | [Apache Tika](https://tika.apache.org/) |
| Gotenberg | Document conversion service built around Chromium and LibreOffice. | Provides conversion support to Paperless-ngx; compatibility is an application-level concern. | [Gotenberg](https://gotenberg.dev/) |

## Custom Automation

| Service | General purpose and Homelab role | Integration and dependencies | Project documentation |
| --- | --- | --- | --- |
| port-sync | Custom worker reconciling a forwarded VPN port with the download client's configured listening port. | Runs alongside the isolated download stack and checks convergence; incident and recovery evidence is documented separately. | [Port-sync case study](case-studies/port-sync.md) |

## Scope and exclusions

This catalog includes active applications and supporting technologies present in the 3 December 2026 inventory. It groups repeated instances by product and does not enumerate deployment container by container. Glances had been retired by the baseline date; Authelia was prepared but not active; Infisical and NetBird were future considerations rather than deployed services. Retired experiments and removed services are not presented as current components. One media-service brand was withheld after the restricted private-identifier check; no identifying details are reproduced.