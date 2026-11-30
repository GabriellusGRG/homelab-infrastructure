# Networking

DNS, reverse proxy and workload traffic are distinct paths. The operational resolver was consolidated after checking expected addresses, authoritative negative answers and both UDP and TCP. The migration included service checks and an observed normal startup. Application redirects were checked separately from login. Keep recovery steps and previous configuration available before changing shared DNS.

The operating design preserves a private VPN path. A Tailscale node reporting online, a direct or relayed connection, a WireGuard handshake and verified client egress are different observations. Check them from the relevant origin. LAN and overlay testing cover private access. An independent external client is needed to establish Internet reachability.

The [synthetic DNS and TLS example](../examples/README.md) uses `gateway.lab.test`, a generated local CA and a single Compose network with no published ports. It demonstrates an authoritative response, NXDOMAIN and routing a request to a known application. The example is small enough to inspect before startup.
