# Observability

| Signal | Supports | Distinct failure |
| --- | --- | --- |
| Runtime state | Docker reports running or exited | Running process unable to handle a request |
| Healthcheck | A defined probe succeeded or failed in its own context | No healthcheck configured |
| Functional probe | An expected DNS, route or service result was observed | Redirect or generic HTTP 200 with the wrong semantics |
| Application API | Authenticated endpoint returned an expected measurement | Credentials missing, rejected or scoped to fewer fields |
| Sample freshness | Measurement is current enough to display | Failed transport, expired sample or missing field |

Keep a bounded last-known-good sample. On a failed read, label retained values as stale and avoid reporting them as a current success. On expiry, hide the value. Once a new sample passes validation, replace it and clear the stale state. Keep zero as a valid measurement.

The documented late-November 2026 rollout observed 28 healthy checks among 39 running containers, with the other 11 lacking a Docker healthcheck. These are a historical point-in-time observation. The demo uses its own small fixture dataset. See [Secure multi-host monitoring](case-studies/multi-host-monitoring.md) and [Control Center](case-studies/control-center.md).
