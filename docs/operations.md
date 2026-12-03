# Operations and verification

## Diagnose a service

1. Determine which origin failed. Check runtime, declared healthcheck and the relevant function in that order. Record timestamps and the precise test.
2. Compare last-known evidence with the current observation. Treat unavailable, stale and zero as separate states. When a request fails, identify whether the check itself or the workload needs investigation.
3. Change the smallest component that can account for the failure. Preserve the prior files and version. Test the fix and a negative case in isolation before a rollout.
4. After an authorized rollout, check the edited component, user-facing behavior and neighboring workloads. Roll back the selected change if the regression test fails. Record what remains unverified.

## Reproduce portfolio checks

- Run `python3 -m unittest discover -s tests -v` from the root for fixture, sampler, port reconciliation and local link checks.
- Run `node --check demo/app.js` for a JavaScript syntax check. Serve the repository on loopback. Check all views from a path such as `/homelab-infrastructure/demo/` and select all five scenarios. The browser must be able to load the demo when every request outside that origin is blocked. The optional `node tests/browser_check.mjs` check uses Playwright and Chromium. Set `CHROME_BIN` for an existing Chrome installation, and `CAPTURE_SCREENSHOTS=1` only when replacing the captures. See [example tests](../examples/README.md) for Compose, DNS and TLS.
- Compare the working tree and index with `export-allowlist.txt`. Validate both with the [content checker](../tests/validate_export.py), then run a local secret scanner and a restricted private-identifier check. Review screenshot pixels and metadata. After approval, pass the exact authorized origin URL with `--expected-remote` to check both fetch and push destinations.

## Update the portfolio

Maintain operational records in the private project. Draft a public change from a selected case or a new synthetic example, rebuild the fixture or screenshot only when needed, update the allowlist and rerun tests. Avoid copying an operational file and then trying to remove sensitive fields. Review the staged diff, rights, attribution and author metadata before seeking explicit release approval. Publish selectively to the public repository. Keep the private repository and its Git history independent.

## December 2026 maintenance closeout

1. Check candidate package versions and removals in a simulated upgrade. Preserve recovery access and the previous kernel. Apply a reviewed plan to one host at a time and verify it before moving to the other.
2. Before a controlled restart, check the storage dependencies and preserve access for recovery. After boot, verify mounts, failed units, running kernel, Docker and Compose, overlay reachability, container inventory and application probes. Investigate warnings against the previous boot before assigning impact.
3. For image changes, use the reviewed identifier and retain the prior image, configuration and compatible data backup. Validate the specific workflow before promoting a new major version. In this window an email-ingestion regression blocked a converter upgrade, while an independent parser upgrade passed.
4. Verify a management exclusion on the deployed container before relying on it. Keep Docker lifecycle actions in the administrative tool. The Control Center is used for evidence and diagnosis.
5. For TLS maintenance compare the served chain, issuer, expiration and trust on the intended client. Preserve the active trust path until a replacement is verified. Record the first renewal as a separate observation.

The Debian-family package upgrades covered Docker Engine, Compose and the overlay client without changing the Ubuntu release. Both controlled restarts were verified. Boot warnings related to kernel handover and graphics were compared with earlier logs. A synthetic hardware encode passed. Application transcoding was left for a separate check.
