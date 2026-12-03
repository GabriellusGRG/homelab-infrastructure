# Observability

Glances was retired on both hosts after its consumers were identified and replaced. Beszel remains the source of historical resource readings. The Control Center combines host-local snapshots, restricted Docker queries, selected authenticated APIs and functional probes. A restricted SSH pull supplies a bounded snapshot from the workload host. This path can fail independently of application health.

| Signal | Operator interpretation |
| --- | --- |
| Runtime | The container process is running or exited. |
| Healthcheck | A configured Docker probe passed or failed. A container can lack a probe. |
| Function | An expected DNS, HTTP or application result was observed from the appropriate origin. |
| Freshness | The observation carries its source timestamp. Polling a dashboard does not refresh the original measurement. |
| Collection state | Fresh, stale, expired, missing and collection error are distinct. A historical value cannot support a current successful check. |
| TLS expiry | A validated certificate can still be near expiry. The UI displays advance warnings, with thresholds adapted for intentionally short-lived certificates. |

The December 2026 closeout verified seven host metric families per host and 36 running containers. The Control Center also exposes host swap, load and memory cache, plus container uptime and restart counts when supplied by Docker. CPU comparisons with Beszel showed small differences on the sampled workloads, with sampling-window equivalence still unproven.

The [demo](../demo/index.html) reproduces these distinctions with invented timestamps, metrics and workloads. Its normal fixture uses the same inventory totals, while its adverse scenarios intentionally vary the synthetic state. [Control Center case study](case-studies/control-center.md) · [Multi-host sample transport](case-studies/multi-host-monitoring.md)
