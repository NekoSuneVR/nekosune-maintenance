(() => {
  const config = window.MAINTENANCE_CONFIG || {};
  const mode = config.mode || "maintenance";
  const data = config.messages?.[mode] || config.messages?.maintenance;
  if (!data) return;

  document.title = `${data.label} | ${config.siteName || "Service Status"}`;
  document.getElementById("status-label").textContent = data.label;
  document.getElementById("eyebrow").textContent = data.eyebrow;
  const title = document.getElementById("page-title");
  title.innerHTML = `${escapeHtml(data.title?.[0] || "Service")}<br><span>${escapeHtml(data.title?.[1] || "update.")}</span>`;
  document.getElementById("main-message").textContent = data.message;
  document.getElementById("status-detail").textContent = data.detail;
  document.getElementById("progress-caption").textContent = data.caption;
  document.getElementById("progress-bar").style.width = `${Math.min(100, Math.max(0, Number(config.progress ?? 0)))}%`;
  document.getElementById("last-updated").textContent = config.lastUpdated || new Date().toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  document.getElementById("year").textContent = new Date().getFullYear();

  const pill = document.getElementById("status-pill");
  if (mode === "outage" || mode === "offline") pill.classList.add("status-alert");
  if (mode === "recovery") pill.classList.add("status-recovery");

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }
})();

  const visualModeButton = document.getElementById("visual-mode");
  if (visualModeButton) {
    visualModeButton.addEventListener("click", () => {
      const enabled = document.body.classList.toggle("visual-mode");
      visualModeButton.classList.toggle("active", enabled);
      visualModeButton.setAttribute("aria-pressed", String(enabled));
      visualModeButton.textContent = enabled ? "✦ Visual mode on" : "✦ Visual mode";
    });
  }
