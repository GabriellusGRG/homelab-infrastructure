# Security boundaries

- Scope monitoring access to the fields and operations needed for observation. Restrict Docker queries through the monitoring proxy. Keep administration on a separate path.
- Store credentials outside Git and restrict read access to the backend that needs them. Use a read-only mount, validate each integration, and report configuration state without exposing values.
- Keep a sample reader and management access separate. The operational collector pull used a pinned SSH identity, a fixed command, an accepted source and denied forwarding.
- Treat LAN, overlay and public ingress as separate trust boundaries. Verify rejects as well as successful requests. Use synthetic data and the correct source network for each test.
- Keep copies of actual rules, client identities and routing outside this portfolio. The [credential case](case-studies/credential-management.md) and [monitoring case](case-studies/multi-host-monitoring.md) document the tests that support these controls.
