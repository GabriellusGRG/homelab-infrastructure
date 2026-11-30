# Synthetic laboratories

The examples are independent of the live infrastructure. They use invented inputs and do not require a Docker host socket mount, host networking, operational credentials or host ports.

## Compose, DNS and TLS

The [Compose file](compose/compose.yaml) defines three containers on an internal network. The workload returns an explicit readiness body. Caddy proxies the application through TLS with a disposable local CA. CoreDNS serves a separate authoritative example zone on UDP and TCP. The DNS zone returns TEST-NET addresses for documentation. The TLS test connects to the gateway's temporary Docker address with the configured DNS name as SNI, so it does not rely on a host resolver or trust-store change.

Run the [lab probe](../tests/compose_lab.py) on a Linux test host with Docker Engine, Compose, Python 3 and the two public images in the Compose file. It validates Compose, starts a uniquely named project with `--pull never`, checks functional readiness, UDP/TCP answers and NXDOMAIN, validates TLS and upstream responses, and removes only its own resources. If needed, obtain the referenced public images before the test or explicitly select alternatives with `LAB_CADDY_IMAGE` and `LAB_DNS_IMAGE`. The example binds only four read-only configuration files. They must be readable by the container user. The isolated containers allow only the NET_BIND_SERVICE capability carried by the upstream binaries. They run unprivileged with no-new-privileges. A copy with mode 0644 is appropriate for these synthetic files. Do not install the generated CA in a system trust store.

```sh
python3 tests/compose_lab.py
```

## Sample collector

`python3 examples/sampler/sampler.py /tmp/portfolio-lab/sample.json --queue 0` writes a schema-checked JSON sample using atomic replacement with a private file mode. The reader returns fresh, stale, expired or missing, with a bounded payload and explicit handling of zero. The unit and timer are examples for a Linux user manager. Read [the collector](sampler/sampler.py) and [its timer](sampler/portfolio-sampler.timer) as standalone examples. Test the logic without installing any units by running the Python suite from the repository root.

## Port reconciliation mock

Run `python3 examples/port-sync/reconcile.py` to observe one update and a no-op on the next run. The mock controls only a dictionary and in-process callbacks. Tests exercise the input, confinement guard, no-op, minimum update and verification failure. The actual operational handling of signals belongs to the [case study](../docs/case-studies/port-sync.md).
