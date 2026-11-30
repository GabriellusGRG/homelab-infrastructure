# Credential Management & Graceful Degradation

## Problem

A dashboard relied on protected application credentials for some readings. After an update to the credential file, two values needed by one integration no longer formed a complete pair. File permissions and syntax checked out. The earlier loader treated the incomplete pair as an error for the entire file, which stopped working integrations from returning data.

## Change

Credentials were held in one restricted host file with a read-only mount for the backend and a dedicated group. The backend checks permitted names and duplicates. Each integration validates the values it needs. A partial failure disables the affected read while public probes and unrelated API integrations continue. A structural error can reuse an earlier valid revision temporarily with an explicit stale status. An empty value withdraws the credential at the next sample. Permission failures discard the cached revision.

## Verification and limits

The pre-release checks covered wrong permissions, read access from an unauthorized user, missing pairs, duplicate and unknown names, empty values, quoting, atomic replacement and expiry. The release checked for absence of values from frontend assets, API responses, container environment and sampled dashboard logs. Valid readings resumed after correction. HTTP reachability was displayed separately. The scope is limited to the tested components and read paths. Some application fields depend on the permissions of their dedicated account. The demo shows [missing and recovered states](../../demo/index.html#services) using synthetic values.
