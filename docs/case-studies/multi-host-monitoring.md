# Secure Multi-Host Monitoring

## Design

The system combines software health and infrastructure evidence for two Linux hosts. Glances supplies host telemetry. A restricted read-only Docker proxy provides container inventory and health. DNS and web probes test functional paths, and authenticated application APIs supply selected fields. A local snapshot covers sources unavailable to the dashboard's network or identity.

Each host runs a collector on a systemd timer. It writes a bounded JSON sample by atomic replacement. An SSH pull fetches the remote projection, using a pinned server identity, an accepted source, a fixed command and disabled forwarding. The dashboard reads the sample through a read-only mount. It validates schema, ownership, mode, types and timestamps.

## Failure and recovery tests

- Confirmed a normal pull and decoding of both host projections. A different requested command still produced only the allowed sample. The same key from the disallowed LAN origin was rejected and forwarding was denied.
- Tested malformed JSON, excessive age, wrong permissions and timeout in isolation. Failed pull retained the previous sample.
- Temporarily interrupted the remote pull in a controlled verification while the workload host stayed online. The interface reported stale evidence. Reinstating the pull restored a fresh sample on the next scheduled run without a manual collector start.

## Result and limits

The November 2026 test covered automatic freshness and recovery. It left both physical hosts online. Direct paths were observed separately. Fixture checks represented DERP classification and counter resets. External egress and a real DERP transition remained outside the test. See the [sampler example](../../examples/README.md) for the synthetic state model.
