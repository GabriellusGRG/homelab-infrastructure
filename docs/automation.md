# Automation

A systemd timer invokes a short-lived collector. The collector reads bounded local sources, projects only needed fields and atomically replaces a completed sample. Independent readings can fail individually. A transport timeout should preserve the last validated copy, and a later good sample should restore normal collection without operator intervention.

Protect storage before starting writers. Document the order in which workloads stop and filesystems unmount. A normal shutdown observation supports the sequence under those conditions. A missing disk or failed I/O requires a separate test.

The [sampler example](../examples/README.md) exercises atomic writes, schema validation and age classification without touching host services. Its optional systemd user unit is a lab example. The [port reconciliation mock](../examples/README.md) demonstrates minimum-change updates, retries and read-back verification using in-memory dependencies.
