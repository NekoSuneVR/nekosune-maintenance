(() => {
  const host = document.getElementById("current-domain");
  const origin = document.getElementById("current-origin");
  const latency = document.getElementById("site-latency");
  const uptime = document.getElementById("page-uptime");
  const refresh = document.getElementById("refresh-status");
  const startedAt = Date.now();

  if (host) host.textContent = window.location.host || "Local preview";
  if (origin) origin.textContent = window.location.origin || "Local preview";

  function formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return [h, m, s].map(v => String(v).padStart(2, "0")).join(":");
  }

  async function checkWebsite() {
    const state = document.getElementById("web-state");
    const indicator = document.getElementById("web-indicator");
    if (!state || !indicator) return;
    state.textContent = "Checking…";
    indicator.className = "service-indicator";
    const start = performance.now();
    try {
      const response = await fetch(window.location.href, {
        method: "HEAD",
        cache: "no-store",
        credentials: "same-origin"
      });
      const elapsed = Math.round(performance.now() - start);
      if (!response.ok) throw new Error(String(response.status));
      state.textContent = "Operational";
      indicator.className = "service-indicator ok";
      if (latency) latency.textContent = elapsed + " ms";
    } catch {
      state.textContent = "Check unavailable";
      indicator.className = "service-indicator bad";
      if (latency) latency.textContent = "Unavailable";
    }
    const api = window.MAINTENANCE_CONFIG?.healthChecks?.api;
    const apiState = document.getElementById("api-state");
    const apiIndicator = document.getElementById("api-indicator");
    if (!api?.enabled || !api?.url) {
      if (apiState) apiState.textContent = "No endpoint configured";
      if (apiIndicator) apiIndicator.className = "service-indicator";
      return;
    }
    try {
      const apiResponse = await fetch(api.url, { cache: "no-store" });
      if (!apiResponse.ok) throw new Error(String(apiResponse.status));
      if (apiState) apiState.textContent = "Operational";
      if (apiIndicator) apiIndicator.className = "service-indicator ok";
    } catch {
      if (apiState) apiState.textContent = "Unreachable";
      if (apiIndicator) apiIndicator.className = "service-indicator bad";
    }
  }

  if (refresh) refresh.addEventListener("click", checkWebsite);
  checkWebsite();
  window.setInterval(() => {
    if (uptime) uptime.textContent = formatDuration(Date.now() - startedAt);
  }, 1000);
  window.setInterval(checkWebsite, 60000);
})();