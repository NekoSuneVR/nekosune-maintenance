(() => {
  const $ = id => document.getElementById(id);
  const startedAt = Date.now();

  // Cross-origin iframes cannot inspect window.parent.location. Use an
  // explicit parent message when available, then the browser referrer,
  // then an optional ?parentHost= override, and finally this page's host.
  const validHost = value => typeof value === "string" &&
    value.length <= 253 &&
    /^[a-z0-9.-]+(?::[0-9]{1,5})?$/i.test(value) &&
    !value.includes("..");

  function getParentContext() {
    const params = new URLSearchParams(location.search);
    const queryHost = params.get("parentHost");
    if (validHost(queryHost)) {
      return { host: queryHost, protocol: params.get("parentProtocol") || "https:" };
    }

    if (document.referrer) {
      try {
        const referrer = new URL(document.referrer);
        if (referrer.origin !== location.origin) {
          return { host: referrer.host, protocol: referrer.protocol };
        }
      } catch {}
    }

    return { host: location.host || "Local preview", protocol: location.protocol };
  }

  let parentContext = getParentContext();

  function renderHost() {
    $("host-value").textContent = parentContext.host;
    $("web-host").textContent = parentContext.host;
    $("protocol-value").textContent = parentContext.protocol.replace(":", "").toUpperCase();
    $("footer-host").textContent = "Embedded on " + parentContext.host;
  }

  renderHost();

  // Optional, reliable integration for parent pages that send their host.
  window.addEventListener("message", event => {
    if (event.source !== window.parent || !event.data ||
        event.data.type !== "nekosune-maintenance:parent-context" ||
        !validHost(event.data.host)) return;

    parentContext = {
      host: event.data.host,
      protocol: event.data.protocol === "http:" ? "http:" : "https:"
    };
    renderHost();
  });

  const duration = ms => {
    const seconds = Math.floor(ms / 1000), h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60), s = seconds % 60;
    return h ? [h,m,s].map(v => String(v).padStart(2,"0")).join(":") :
      [m,s].map(v => String(v).padStart(2,"0")).join(":");
  };

  let checking = false;
  async function check() {
    if (checking) return;
    checking = true;
    const button = $("refresh-status");
    if (button) { button.disabled = true; button.textContent = "Checking…"; }
    const state = $("web-state"), indicator = $("web-indicator");
    state.textContent = "Checking…";
    indicator.className = "service-indicator";
    const start = performance.now();
    try {
      // This checks the maintenance page itself. The displayed host above
      // identifies the website embedding this page.
      const response = await fetch(location.href, { method:"GET", cache:"no-store", credentials:"same-origin" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      state.textContent = "Operational";
      indicator.className = "service-indicator ok";
      $("latency-value").textContent = Math.round(performance.now() - start) + " ms";
    } catch {
      state.textContent = "Unreachable";
      indicator.className = "service-indicator bad";
      $("latency-value").textContent = "Unavailable";
    }

    const api = window.MAINTENANCE_CONFIG?.healthChecks?.api;
    if (!api?.enabled || !api?.url) {
      $("api-state").textContent = "Not configured";
      $("api-indicator").className = "service-indicator";
    } else {
      try {
        const response = await fetch(api.url, { cache:"no-store" });
        if (!response.ok) throw new Error("HTTP " + response.status);
        $("api-state").textContent = "Operational";
        $("api-indicator").className = "service-indicator ok";
      } catch {
        $("api-state").textContent = "Unreachable";
        $("api-indicator").className = "service-indicator bad";
      }
    }
    $("checked-at").textContent = "Last checked " + new Date().toLocaleTimeString();
    if (button) { button.disabled = false; button.textContent = "↻ Refresh checks"; }
    checking = false;
  }

  $("refresh-status").addEventListener("click", check);
  $("visual-mode").addEventListener("click", event => {
    const enabled = document.body.classList.toggle("visual-mode");
    event.currentTarget.classList.toggle("active", enabled);
    event.currentTarget.setAttribute("aria-pressed", String(enabled));
    event.currentTarget.textContent = enabled ? "✦ Visual mode on" : "✦ Visual mode";
  });
  check();
  window.setInterval(() => { $("session-value").textContent = duration(Date.now() - startedAt); }, 1000);
  window.setInterval(check, 60000);
})();