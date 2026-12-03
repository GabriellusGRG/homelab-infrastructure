# Project Evolution

This document traces the design decisions behind a personal two-host Linux environment from its initial service layout through its monitoring and governance work. It synthesizes dated project notes and the selected material in this repository. It is a historical account, not a current infrastructure audit. A configured component, a passing probe and a complete user workflow are different levels of evidence.

## Initial requirements and system shape

The first design favored local control and modest operating overhead: keep application state persistent, separate workloads by role, expose private services through stable internal names, reach them remotely over a private network, and avoid opening application ports to the public Internet. Docker Compose was selected per application and host instead of one large deployment file. Two small x86 Linux systems provided complementary roles: one concentrated on application data and general services; the other on media workloads and bulk storage.

Dedicated data volumes separated system and application state from large libraries and temporary downloads. This was easy to understand and economical, but created a critical dependency: a bind mount can resolve to an ordinary directory on the root filesystem when its disk is absent. A running container therefore does not prove that it is writing to the intended volume. The early notes later recorded a power interruption, misplaced download writes and a checksum-verified recovery. That incident changed reliability work from a general preference into a concrete design requirement.

## Service and storage organization

Compose projects gave each application a bounded configuration and lifecycle. Persistent configuration stayed with its service, while shared data paths connected the video workflow: request intake, library managers, download client and media servers. A separate VPN container provided a shared network namespace for the download client. The design kept the client behind the tunnel and reverse proxy instead of publishing its web interface directly. The trade-off was tighter coupling during restarts: recreating the VPN namespace could leave dependent containers attached to an obsolete namespace, so a running status alone was insufficient evidence.

Music services followed a similar but intentionally smaller pattern: separate user-facing library managers fed one shared acquisition service, with the media server retaining distinct libraries. The project declined additional orchestration layers where they did not add a demonstrated function. In the document workflow, a general file portal was tried and removed when it duplicated file access already provided by SMB and the searchable archive provided by Paperless. A proposed group-sharing workflow and full recovery plan remained future work.

The source notes reported selective application checks and a successful document conversion/import path. They also explicitly deferred a complete video workflow test. Later repository documents preserve this distinction: configured API links and successful network probes do not by themselves establish authenticated requests, imports, playback, OCR quality or backup recovery.

## Private networking and DNS evolution

The original network design used an internal namespace and private VPN access. A local reverse proxy per host routed requests to services on that host. Keeping two proxy instances reduced cross-host hops and matched the service split; it also meant two configurations to maintain. A central proxy or cascaded design was not adopted without a concrete need.

DNS initially used separate LAN and overlay records, with resolver instances on both systems. This gave clients a local answer at home and a private overlay answer remotely, while avoiding public exposure. The cost was duplicate zones, more containers and opportunities for configuration drift. Later notes report consolidation of DNS, removal of the older instances and checks of expected and negative answers over both UDP and TCP. The simplification reduced duplicated configuration, but placed more importance on the availability of the host providing name resolution. Private-name resolution when that host is powered down remained an architectural limitation to assess.

The private network and application traffic were treated as separate boundaries. A VPN node reporting online does not prove a client route or working egress; a DNS answer does not prove TLS trust; an HTTP response does not prove a login or protected API operation. These distinctions shaped both the operations notes and the demo's status model.

## Application integration

The video stack grew in stages. Request handling and library managers were connected to an indexer layer and a download client; subtitle handling and two playback applications completed the intended topology. The download client shared the tunnel container's network namespace. This design favored a clear traffic boundary over a simpler direct host port, at the cost of restart ordering and additional recovery checks.

For documents, SMB remained the editable-file path and Paperless the archive and search path. A general portal and a cloud-suite candidate were not retained when their extra roles lacked a confirmed requirement. That choice kept the number of services smaller, while leaving granular family sharing and restoration as open tasks.

Music separated personal libraries while sharing one acquisition service. In both media and music, the notes preferred fewer components over adding another manager or cleanup automation without proven value. Automatic deletion was discussed but not implemented because playback histories, retention rules and safe ownership of deletion needed clearer evidence.

## Monitoring and observability

The monitoring direction evolved from a planned generic host dashboard toward a small set of complementary tools: host metrics, a dashboard and targeted service checks. A single dashboard was preferred over maintaining several overlapping portals. It then evolved from a link/status page into Homepage Control Center, combining container inventory, health checks, DNS/HTTP probes, host readings, authenticated application APIs and operator diagnostics.

The design distinguishes process state, configured health checks, reachability, authenticated API data and freshness. This avoids marking a service successful merely because its container is running or its login page responds. The later collector work added bounded samples and a constrained remote retrieval path; failed reads could leave a last-known value visible only as stale, and expired data should not be presented as current.

Credential handling also changed with the dashboard's scope. Instead of distributing individual integration secrets across several files, the design moved toward one protected environment file dedicated to the dashboard, with a value-free example in version control. The browser and logs were not to receive secrets. The late-November notes still recorded missing or incomplete protected integrations, including endpoints returning authorization errors. This was a deliberate visibility limit: dashboard coverage was not represented as complete.

Four focused case studies preserve the engineering evidence without repeating it here: [port reconciliation and recovery](case-studies/port-sync.md), [secure multi-host monitoring](case-studies/multi-host-monitoring.md), [credential management and graceful degradation](case-studies/credential-management.md), and [the Control Center](case-studies/control-center.md).

## Reliability and recovery

A scheduled energy check was introduced after the two systems were routinely powered down together. The first recurring service was deliberately a dry run. A separate one-shot test later passed activity checks, coordinated a delayed remote step and shut down both systems. The recorded evidence did not establish a successful timed wake, full service recovery, or safe behavior under network partitions and concurrent activity. Absence of a network response cannot prove that a peer has powered off.

The storage incident exposed a different failure mode: application restart policies do not guarantee that data volumes are mounted before containers start. Recovery used a transfer and checksum comparison, but a single successful recovery is not a tested disaster-recovery plan. Later operational work added mount checks and ordering protections; the historical record still called for full blackout and missing-mount recovery tests. No UPS, broadly tested application restore plan or service-level guarantee should be inferred from these notes.

The architectural principle matured accordingly: the two physical machines are treated as one logical Home Server with a shared power cycle. Inter-host dependencies are acceptable when they reduce total system complexity, but startup, shutdown and recovery order must be explicit. Data integrity remains a constraint even when simplification removes components.

## Architectural simplification

Several changes followed the same decision rule: remove duplication before adding another layer. Two DNS configurations became one consolidated resolver design; several proposed dashboards were reduced to a single operator view; a second document portal was removed; additional media managers and automated cleanup remained unimplemented. Separate reverse proxies on each host remained acceptable because this avoided unnecessary routing hops for the actual service split.

This approach trades some independence for fewer components and less configuration. Centralized DNS can become a dependency. A shared monitoring view can fail independently of the services it describes. A shared network namespace makes restart sequence important. The design records these as constraints to verify, rather than solving them with unrequested high availability or orchestration.

## Technical documentation and governance

The project shifted from ad hoc configuration notes to dated evidence, explicit status labels and selected, reviewable repository content. The private repository retains operational documentation and sanitized, versionable configuration copies; it is not a complete backup and does not replace the running hosts. Manifests and explicit file lists bound what is tracked.

The public portfolio is a separate repository with an independent Git history. It contains a purpose-written, anonymized account, synthetic examples and four case studies, rather than a mirror of the private tree. The public release process uses an explicit allowlist, secret and private-identifier checks, license review and owner approval. This separation limits accidental disclosure and keeps operational maintenance distinct from professional presentation.

Reactive Resume illustrates the same boundary at the application level. The editor and authenticated API were kept private; selective access to an explicitly approved résumé was evaluated separately. Several tunnel, proxy and hosting approaches were compared. Reusing the existing private network path was considered, but the late-November review left publication conditional on policy, isolation, revocation and recoverable backups. The historical source did not describe public exposure as active or approved at that point.

## Lessons and remaining limitations

The project demonstrates that service integration is only one part of operating a home infrastructure. Storage mount ordering, private DNS, authenticated checks, stale telemetry, cross-host shutdown and selective publication all required explicit boundaries and evidence. Small targeted checks often answered a narrower question than their HTTP status or dashboard color initially suggested.

The remaining limits are material: full recovery after blackout and missing storage, periodic backups with tested restores, wake-and-recovery validation, DNS behavior when its central host is unavailable, remaining protected dashboard integrations, and complete end-to-end testing of selected application workflows. Router/VLAN redesign, UPS deployment, general single sign-on and automatic media deletion were proposals, not completed deliverables in the historical sources.

These records describe a personal lab, not a production service. The architecture favors understandable Compose stacks, selective monitoring and controlled change over high availability. Its value lies in the documented trade-offs, recovery attempts and verification discipline, as well as in the services themselves.

## v1.5 — Infrastructure Management & Security Consolidation

The December 2026 maintenance window consolidated administration, update governance and observability across the two Linux hosts. Dockhand and Hawser provide multi-host Docker administration. Cockpit provides host administration through the private proxies. The authorized LAN client logged in over HTTPS. Tests rejected other LAN and overlay sources, including forged forwarding headers. The PKI audit documented an expired legacy intermediate, the verified replacement chain and first-renewal follow-up.

Glances was retired after its consumers migrated to Beszel, the Control Center and host-local sampling. The dashboard now distinguishes observation time from polling time and surfaces unavailable or stale evidence, TLS warnings, swap, load, cache, uptime and restart counts.

| Before the window | After the window |
| --- | --- |
| 39 running containers, 28 healthy, 11 without healthchecks | 36 running containers, 18 per host, 25 healthy, 11 without healthchecks and zero unhealthy |
| Separate sources for host telemetry and incomplete update classifications | Consolidated observability and reviewed update classes with active and pending exclusions |
| Planned or tunnel-only administrative paths | LAN-only HTTPS paths verified for the authorized client, with SSH recovery retained |
| Maintenance candidates awaiting compatibility checks | Host packages updated and both hosts restarted under control. Image review and rollback isolated the incompatible converter change. |

Grype, Trivy and CISA KEV informed the vulnerability review. The converter risk remains recorded alongside TLS renewal, storage, hardware, VPN and update-policy follow-ups. [Service inventory](inventory.md) · [Limits and roadmap](limitations.md)
