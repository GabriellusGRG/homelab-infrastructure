# Port-sync Incident & Recovery

## Incident and diagnosis

A reconciliation worker had been left stopped. Docker's journal associated the forced termination with the same container and showed it outlasting the stop window. Container state did not indicate an out-of-memory kill. The previous script had a foreground sleep and no SIGTERM handler. That made an unresponsive wait a supported explanation. The record could not identify the exact command running at the time.

The worker consumed a provider-assigned port and checked it against the application's local API. It previously installed a network client at every start and could interpret a failed read as a difference. Any change therefore had to preserve the network boundary and prevent a failed or ambiguous read from triggering writes.

## Change and checks

- Reused tools already in the image. Validated port range, both readings and the existing network-related preferences before any update.
- Wrote only the target preference when the values differed. Read it back after the write. Matching values exited without writing.
- Added graceful signal handling during the wait and a read-only healthcheck for the same inputs. Kept the application's container and VPN context intact.
- Ran isolated regressions for change of port, request encoding, malformed input, ambiguous API response, a conflicting setup, no-op on rerun and graceful termination.

## Result and limits

In the November 2026 intervention, the worker stopped cleanly and restarted healthy. Read-back and socket checks showed the expected port. The neighboring workloads retained their process identities. A TCP check from a Homelab host provided evidence from that origin. A real provider renewal, a full stack restart after the change and WAN UDP reachability from an independent source were still open.

The [mock](../../examples/README.md) repeats input validation, scoped update, read-back and idempotency without using a provider, a VPN or an application API.
