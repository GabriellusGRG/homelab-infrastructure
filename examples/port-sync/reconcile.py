"""An in-memory demonstration of validating and reconciling an assigned port."""


def port_number(value):
    if type(value) is not int or not 1 <= value <= 65535:
        raise ValueError("invalid port")
    return value


def reconcile(read_assignment, read_preferences, update_port):
    target = port_number(read_assignment())
    preferences = read_preferences()
    if not isinstance(preferences, dict) or preferences.get("restricted_path") is not True:
        raise ValueError("unexpected application preferences")
    if port_number(preferences.get("port")) == target:
        return "already aligned"
    update_port(target)
    if read_preferences() != {**preferences, "port": target}:
        raise ValueError("read-back did not confirm the scoped update")
    return "updated"


if __name__ == "__main__":
    settings = {"restricted_path": True, "port": 41000, "mode": "locked"}

    def update(port):
        settings["port"] = port

    for _ in range(2):
        print(reconcile(lambda: 42000, settings.copy, update))
