(() => {
  const config = window.MAINTENANCE_CONFIG?.healthChecks || {};
  const startedAt = Date.now();
  const $ = id => document.getElementById(id);

  $("host-value").textContent = location.host || "Local preview";
  $("web-host").textContent = location.host || "Local preview";
  $("protocol-value").textContent = location.protocol.replace(":", "").toUpperCase();
  $("footer-host").textContent = "Live host · " + (location.host || "Local preview");

  function setState(name, state, label) {
    const indicator = $(`${name}-indicator`);
    const value = $(`${name}-state`);
    if (indicator) indicator.className = "service-indicator" + (state ? " " + state : "");
    if (value) value.textContent = label;
  }

  async function checkWebsite() {
    const started = performance.now();
    try {
      const response = await fetch(location.href, { method: "GET", cache: "no-store", credentials: "same-origin" });
      const latency = Math.round(performance.now() - started);
      $("latency-value").textContent = latency + " ms";
      setState("web", response.ok ? "ok" : "bad", response.ok ? "Operational" : "HTTP " + response.status);
    } catch {
      $("latency-value").textContent = "Unavailable";
      setState("web", "bad", "Unreachable");
    }
  }

  async function checkApi() {
    const item = config.api;
    if (!item?.enabled || !item.url) {
      setState("api", "", "Not configured");
      return;
    }
    try {
      const response = await fetch(item.url, { method: "GET", cache: "no-store" });
      setState("api", response.ok ? "ok" : "bad", response.ok ? "Operational" : "Issue (" + response.status + ")");
    } catch {
      setState("api", "bad", "Unreachable");
    }
  }

  async function refresh() {
    const button = $("refresh-status");
    button.disabled = true;
    button.textContent = "Checking…";
    await Promise.all([checkWebsite(), checkApi()]);
    $("checked-at").textContent = "Checked " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    button.disabled = false;
    button.textContent = "↻ Refresh checks";
  }

  $("refresh-status").addEventListener("click", refresh);
  function updateSession() {
    const seconds = Math.floor((Date.now() - startedAt) / 1000);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    $("session-value").textContent = hours ? hours + ":" + String(minutes).padStart(2, "0") + ":" + String(remainder).padStart(2, "0") : String(minutes).padStart(2, "0") + ":" + String(remainder).padStart(2, "0");
  }

  refresh();
  updateSession();
  window.setInterval(updateSession, 1000);
  window.setInterval(refresh, 60000);
})();