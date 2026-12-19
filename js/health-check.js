(() => {
  const checks = window.MAINTENANCE_CONFIG?.healthChecks || {};
  const setState = (name, state, text) => {
    const indicator = document.getElementById(`${name}-indicator`);
    const label = document.getElementById(`${name}-state`);
    if (indicator) indicator.className = `service-indicator ${state}`;
    if (label) label.textContent = text;
  };
  async function check(name, item) {
    if (!item?.enabled || !item.url) {
      setState(name, "", "Not configured");
      return;
    }
    try {
      const response = await fetch(item.url, { method: "GET", cache: "no-store" });
      setState(name, response.ok ? "ok" : "bad", response.ok ? "Operational" : `Issue (${response.status})`);
    } catch {
      setState(name, "bad", "Unreachable");
    }
  }
  check("web", checks.website);
  check("api", checks.api);
})();
