# Architecture

The lab is a single system across two Linux hosts. The access and monitoring role provides DNS, ingress and the operator view. The workload role hosts applications and collects host-local readings. Shared power cycles and storage ordering make service recovery a system concern. The diagram abstracts these roles and omits deployable coordinates.

```mermaid
flowchart LR
    Operator["Operator"] --> Access["Access host · DNS and TLS proxy"]
    Operator --> Center["Control Center"]
    Access --> Workloads["Workload host · Application services"]
    Center --> Probes["DNS, HTTP and authenticated API probes"]
    Center --> Inventory["Docker inventory · read-only proxy"]
    Local["Local collector"] --> Center
    Remote["Workload collector"] --> Pull["Constrained SSH pull · validated sample"]
    Pull --> Center
    Workloads --> Remote
```

| Boundary | Responsibility | What the operator can infer |
| --- | --- | --- |
| DNS and gateway | Resolve application names and route requests to the intended service | A DNS answer alone says nothing about TLS, HTTP or an authenticated feature |
| Docker proxy | Provide inventory and health fields to monitoring | Running, healthy and available to a client are distinct observations |
| Local collectors | Project only permitted measurements into a bounded, atomic sample | A timestamp and schema determine usability. Missing fields must stay missing |
| SSH pull | Retrieve a single projected sample under a restricted identity | Transport failure can coexist with a healthy workload |
| Operator view | Correlate readings, display freshness, explain exceptions | Last-known evidence can inform triage until it expires |

The portfolio [demo](../demo/index.html) recreates the information model with local JSON. The [networking](networking.md), [security](security.md) and [observability](observability.md) notes describe the design. The role labels and topology are illustrative.
