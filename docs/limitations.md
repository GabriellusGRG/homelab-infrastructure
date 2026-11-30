# Limits and roadmap

| Scope | Verified or available | Open work |
| --- | --- | --- |
| Operational evidence | Documented late-November 2026 tests of DNS, service access, container status, collector restriction, stale-data recovery and UI interactions | Counts and statuses describe specific test windows. No service-level guarantees or current monitoring claims |
| Port reconciliation | Targeted worker recovery, supported stop hypothesis and isolated change-of-port tests | Real provider renewal after the change, full-stack restart and independent WAN UDP reachability |
| Access checks | Successful probes and negative cases for the documented private and selected public paths | Public IPv6 and gateway persistence after reboot remain separate checks |
| Storage and recovery | Normal cycle ordering observed. One application was restored in isolation as a scoped test | Disk absence and blackout recovery, broader periodic backups and disaster recovery, UPS, VLAN and general SSO are outside the implemented scope |
| Portfolio | Static demo, cases and small synthetic examples | Future improvements to test coverage and the synthetic examples |

Extend the examples when a specific diagnostic would benefit from a reproducible test. Evaluate recovery engineering on its own requirements and evidence. Keep any future hosting of the static demo separate from the operational systems.
