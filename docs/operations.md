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
