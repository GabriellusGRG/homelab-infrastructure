# Security boundaries

## Administration and monitoring

Dockhand uses local authentication and a separate bridge path behind Caddy. Its host port remains on loopback. Hawser supplies authenticated TLS access to the second Docker engine. Their Docker socket privileges make them administrative services. Monitoring uses read-only proxies and narrowly scoped queries on a separate path.

Cockpit runs as a host service. Caddy reaches a private Unix socket on each host, then a local relay connects to the loopback backend. Linux login remains authoritative. Tests covered TLS, the WebSocket origin, authenticated browser access and attempts to forge forwarding headers. SSH forwarding remains a recovery path for authorized SSH users.

Administrative names resolve in the LAN view. The proxy uses the direct peer address to authorize the designated client. Requests from other tested LAN and overlay sources received a denial. An independent WAN TCP check timed out for the tested administrative ports. A failed mobile attempt alone did not establish the access rule.

## Private PKI

The active design uses one private root for the access host's HTTPS services and a separate root dedicated to the workload host console. The PKI is persistent across proxy restarts. Clients trust the relevant root, while the proxy supplies the intermediate chain. The first console certificate on the workload host was issued just before renewal of an expired legacy intermediate. The active console now uses the dedicated issuer and its browser trust was verified. The first observed renewal of a console certificate under that issuer is a remaining check. Any removal of legacy client trust requires a dependency check and a reversible trust change.

## Vulnerability management

Grype and Trivy findings were tied to the scanned image identifiers and compared with CISA KEV. Findings describe a point-in-time package inventory. Exposure, exploit prerequisites and compatibility determine remediation priority. A converter update fixed a targeted finding in the candidate but failed a document ingestion path. The earlier image remains in use with the risk recorded. The retired metrics collector and its flagged package are outside the running inventory.

Credentials stay outside Git and are readable only by the backend integration that needs them. A constrained SSH identity can fetch a bounded projection using a fixed command. The demo has no administrative endpoints, credentials or access to the lab. [Credential case study](case-studies/credential-management.md)
