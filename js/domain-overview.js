(() => {
  const $ = id => document.getElementById(id);
  const startedAt = Date.now();
  const host = window.location.host || "Local preview";
  $("host-value") && ($("host-value").textContent = host);
  $("web-host") && ($("web-host").textContent = host);
  $("protocol-value") && ($("protocol-value").textContent = window.location.protocol.replace(":", "").toUpperCase());
  $("footer-host") && ($("footer-host").textContent = "Serving " + host);

  function formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return h ? [h, m, s].map(v => String(v).padStart(2, "0")).join(":") :
      [m, s].map(v => String(v).padStart(2, "0")).join(":");
  }

  let checking = false;
  async function check() {
    if (checking) return;
    checking = true;
    const state = $("web-state"), indicator = $("web-indicator");
    if (state) state.textContent = "Checking…";
    if (indicator) indicator.className = "service-indicator";
    const start = performance.now();
    try {
      const response = await fetch(window.location.href, {
        method: "HEAD", cache: "no-store", credentials: "same-origin"
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      if (state) state.textContent = "Operational";
      if (indicator) indicator.className = "service-indicator ok";
      if ($("latency-value")) $("latency-value").textContent = Math.round(performance.now() - start) + " ms";
    } catch {
      if (state) state.textContent = "Check unavailable";
      if (indicator) indicator.className = "service-indicator bad";
      if ($("latency-value")) $("latency-value").textContent = "Unavailable";
    }

    const api = window.MAINTENANCE_CONFIG?.healthChecks?.api;
    if (!api?.enabled || !api?.url) {
      if ($("api-state")) $("api-state").textContent = "Not configured";
      if ($("api-indicator")) $("api-indicator").className = "service-indicator";
    } else {
      try {
        const response = await fetch(api.url, { cache: "no-store" });
        if (!response.ok) throw new Error("HTTP " + response.status);
        if ($("api-state")) $("api-state").textContent = "Operational";
        if ($("api-indicator")) $("api-indicator").className = "service-indicator ok";
      } catch {
        if ($("api-state")) $("api-state").textContent = "Unreachable";
        if ($("api-indicator")) $("api-indicator").className = "service-indicator bad";
      }
    }
    if ($("checked-at")) $("checked-at").textContent = "Last checked " + new Date().toLocaleTimeString();
    checking = false;
  }

  $("refresh-status")?.addEventListener("click", check);
  $("visual-mode")?.addEventListener("click", event => {
    const enabled = document.body.classList.toggle("visual-mode");
    event.currentTarget.setAttribute("aria-pressed", String(enabled));
    event.currentTarget.textContent = enabled ? "✦ Visual mode on" : "✦ Visual mode";
  });
  check();
  window.setInterval(() => {
    if ($("session-value")) $("session-value").textContent = formatDuration(Date.now() - startedAt);
  }, 1000);
  window.setInterval(check, 60000);
})();