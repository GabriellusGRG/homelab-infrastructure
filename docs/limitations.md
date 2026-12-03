# Limits and roadmap

| Scope | Verified | Remaining |
| --- | --- | --- |
| Baseline and reboot | Two controlled host restarts, mounted storage, 36 running containers, 25 healthy and no failed units | Full blackout recovery and behavior with missing mounts remain separate tests. |
| Administration and PKI | Authorized HTTPS login on both consoles, negative LAN and overlay checks, forged headers denied and a separate WAN timeout | First observed automatic renewal of the workload console’s TLS certificate. Audit dependencies before retiring legacy client trust. |
| Image security | Grype, Trivy and KEV review by image identifier. A retired collector no longer runs | A known converter vulnerability remains because the candidate failed email archive ingestion. Related application and converter versions need a repeat compatibility test. |
| Storage and hardware | Normal mounts verified. A synthetic hardware video encode passed | External storage link resets remain open. Protect application writers against an absent mount. Firmware remains deferred and end-to-end application transcoding was not tested. |
| VPN | Controlled workload tunnel-failure and port reconciliation tests. A client changed public egress when the exit node was selected | Provider attribution and complete external reachability or reconnection behavior are not established by these checks. |
| Update policy | Seven active management exclusions and eight prepared | Verify the prepared exclusions on the next appropriate container recreation. |
| Portfolio | Offline static demo and isolated examples use synthetic data | Demo outcomes do not serve as live monitoring or prove the operational stack’s performance. |
