# Homelab Control Center

## Need

Operators needed a place to compare why something was unavailable. A single page mixed application lists, resource values and reachability. The new control center split the flow into Overview, Services and Containers, sharing the same collection cycles.

## Collection and presentation

The backend projects data from host telemetry, the Docker proxy, DNS and HTTP functional probes, authenticated REST integrations and validated local and SSH-delivered samples. Overview shows host readings, session graphs and concerns. Services provides grouped status and diagnostic context. Containers gives a filtered, grouped and sortable inventory, with bounded statistics requests. Labels preserve the difference between a runtime state, a healthy probe, function, API availability and usable data.

## Verification

The November 2026 isolated browser checks covered nine viewport widths, direct navigation, history, search, retained filters, keyboard details and page overflow. Selected widths and interactions were checked again after release. One test found that a filter could wait for the next inventory cycle if changed while current statistics were loading. The patch reapplied the latest selection after the batch. The targeted change was retested, and only the dashboard workload was recreated.

The production dashboard keeps a short in-memory chart history. The administration tool still owns lifecycle actions. Last host shutdown was unavailable from the verified sources. The [portfolio demo](../../demo/index.html) uses a separate synthetic dataset and scenarios for consistent reproduction.
