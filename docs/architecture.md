# Architecture

The lab runs as one system across two Linux hosts. The access host provides DNS, TLS ingress, the monitoring hub and Docker administration. The workload host runs media workloads and a separate application VPN. Each host terminates its own administrative proxy traffic and uses local storage. Shared power cycles and storage ordering make recovery a system concern.

```mermaid
flowchart LR
    Client["Authorized LAN client"]
    Users["Service clients"]
    subgraph Access["Access host"]
        DNS["CoreDNS · LAN and overlay views"]
        Edge["Caddy · private TLS"]
        Manager["Dockhand"]
        ConsoleA["Cockpit · private socket and loopback"]
        UI["Control Center"]
        Hub["Beszel hub and local agent"]
        ReadA["Read-only Docker proxy"]
        SampleA["Systemd sampler"]
    end
    subgraph Workload["Workload host"]
        Proxy["Caddy · private TLS for administration"]
        ConsoleB["Cockpit · private socket and loopback"]
        Agent["Hawser"]
        Apps["Applications and workload VPN"]
        ReadB["Read-only Docker proxy"]
        SampleB["Systemd sampler and Beszel agent"]
    end
    Users --> DNS
    Client -->|HTTPS| Edge
    Client -->|HTTPS| Proxy
    Edge --> Manager
    Edge --> ConsoleA
    Edge --> UI
    Proxy --> ConsoleB
    Proxy --> Apps
    Manager -->|Authenticated TLS| Agent
    UI --> ReadA
    UI --> ReadB
    SampleA --> UI
    SampleB -->|Restricted SSH sample pull| SampleA
    SampleB -->|Agent metrics| Hub
```

| Boundary | Responsibility | Verification |
| --- | --- | --- |
| DNS and ingress | Resolve names by network view and route requests | DNS response, TLS validation, HTTP status and login were checked separately. |
| Administrative proxies | Restrict management to the authorized LAN peer | The allowed client succeeded. Other tested LAN and overlay peers were denied even with forged forwarding headers. |
| Monitoring APIs | Read inventory and service evidence without lifecycle permissions | Container runtime, healthcheck and application reachability are separate signals. |
| Collectors | Publish validated, bounded snapshots | Missing, stale, expired and failed collection have distinct operator meanings. |

See the [applications and services catalog](applications.md), [service inventory](inventory.md), [security boundaries](security.md) and [observability notes](observability.md). The diagram shows roles and trust boundaries. It omits deployable coordinates.
