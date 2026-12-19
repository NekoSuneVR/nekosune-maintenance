/*
 * Site configuration. Edit this file to customise the page.
 * Music URLs must be direct HTTPS audio-file or stream URLs.
 * Same-origin audio supports live spectrum analysis. Remote audio needs CORS enabled on its host for analysis; playback itself may still work without it.
 */
window.MAINTENANCE_CONFIG = {
  mode: "maintenance", // maintenance | outage | degraded | recovery | offline
  siteName: "NekoSuneVR",
  lastUpdated: null, // Example: "19 December 2026, 15:30 UTC"; null = current date/time
  progress: 38, // 0-100
  messages: {
    maintenance: {
      label: "Scheduled maintenance",
      eyebrow: "WE'LL BE BACK SOON",
      title: ["Making things", "better."],
      message: "We're currently carrying out maintenance to improve your experience. Thank you for your patience.",
      detail: "Maintenance in progress",
      caption: "Our team is working on it."
    },
    outage: {
      label: "Service disruption",
      eyebrow: "WE'RE ON IT",
      title: ["A little", "hiccup."],
      message: "Some services are currently unavailable. We're investigating the issue and working to restore everything as soon as possible.",
      detail: "Investigating disruption",
      caption: "Our team is investigating."
    },
    degraded: {
      label: "Degraded performance",
      eyebrow: "WE'RE MAKING IMPROVEMENTS",
      title: ["Running a little", "slow."],
      message: "Some services may be slower than usual. We're monitoring performance and working on improvements.",
      detail: "Partial service disruption",
      caption: "We're monitoring the situation."
    },
    recovery: {
      label: "Service recovery",
      eyebrow: "THANK YOU FOR WAITING",
      title: ["We're coming", "back online."],
      message: "Services are recovering. Some features may take a little longer to return to normal.",
      detail: "Recovery in progress",
      caption: "Services are being restored."
    },
    offline: {
      label: "Currently offline",
      eyebrow: "SEE YOU AGAIN SOON",
      title: ["We'll be", "right back."],
      message: "This service is temporarily offline. Please check back later for another update.",
      detail: "Service offline",
      caption: "Please check back later."
    }
  },
  healthChecks: {
    website: { enabled: true, url: "/" },
    api: { enabled: false, url: "" }
  },
  music: {
    enabled: true,
    volume: 0.45,
    playlist: [
      { title: "A year ago", artist: "NEFFEX", url: "https://noxivyavt.site/audios/A%20Year%20Ago%20-%20NEFFEX.mp3" },
      { title: "As You Fade Away", artist: "NEFFEX", url: "https://noxivyavt.site/audios/As%20You%20Fade%20Away%20-%20NEFFEX.mp3" },
      { title: "Believe", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Believe%20-%20NEFFEX.mp3" }
    ]
  }
};
