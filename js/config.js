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
    website: { enabled: true, url: "/" }
  },
  music: {
    enabled: true,
    volume: 0.45,
    allowCrossOriginAnalysis: true,
    playlist: [
      { title: "A Year Ago", artist: "NEFFEX", url: "https://noxivyavt.site/audios/A%20Year%20Ago%20-%20NEFFEX.mp3" },
      { title: "Addict", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Addict%20-%20NEFFEX.mp3" },
      { title: "As You Fade Away", artist: "NEFFEX", url: "https://noxivyavt.site/audios/As%20You%20Fade%20Away%20-%20NEFFEX.mp3" },
      { title: "Believe", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Believe%20-%20NEFFEX.mp3" },
      { title: "Better Days", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Better%20Days%20-%20NEFFEX.mp3" },
      { title: "Bite Me", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Bite%20Me%20-%20NEFFEX.mp3" },
      { title: "Born A Rockstar", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Born%20A%20Rockstar%20-%20NEFFEX.mp3" },
      { title: "Built To Last", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Built%20To%20Last%20-%20NEFFEX.mp3" },
      { title: "Don't Wanna Let Myself Down", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Don't%20Wanna%20Let%20Myself%20Down%20-%20NEFFEX.mp3" },
      { title: "Dreaming On", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Dreaming%20On%20-%20NEFFEX.mp3" },
      { title: "Enough", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Enough%20-%20NEFFEX.mp3" },
      { title: "Foyf", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Foyf%20-%20NEFFEX.mp3" },
      { title: "Free Me", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Free%20Me%20-%20NEFFEX.mp3" },
      { title: "Get Through", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Get%20Through%20-%20NEFFEX.mp3" },
      { title: "Go Down Swinging", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Go%20Down%20Swinging%20-%20NEFFEX.mp3" },
      { title: "Go!", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Go!%20-%20NEFFEX.mp3" },
      { title: "Good Day (Wake Up)", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Good%20Day%20(Wake%20Up)%20-%20NEFFEX.mp3" },
      { title: "How's It Supposed To Feel", artist: "NEFFEX", url: "https://noxivyavt.site/audios/How's%20It%20Supposed%20To%20Feel%20-%20NEFFEX.mp3" },
      { title: "I Just Wanna Be Great", artist: "NEFFEX", url: "https://noxivyavt.site/audios/I%20Just%20Wanna%20Be%20Great%20-%20NEFFEX.mp3" },
      { title: "Immortal", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Immortal%20-%20NEFFEX.mp3" },
      { title: "Inspired", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Inspired%20-%20NEFFEX.mp3" },
      { title: "It's Only Worth It If You Work For It", artist: "NEFFEX", url: "https://noxivyavt.site/audios/It's%20Only%20Worth%20It%20If%20You%20Work%20For%20It%20-%20NEFFEX.mp3" },
      { title: "Just Breathing", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Just%20Breathing%20-%20NEFFEX.mp3" },
      { title: "Manifest It", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Manifest%20It%20-%20NEFFEX.mp3" },
      { title: "No Filter", artist: "NEFFEX", url: "https://noxivyavt.site/audios/No%20Filter%20-%20NEFFEX.mp3" },
      { title: "No Turning Back", artist: "NEFFEX", url: "https://noxivyavt.site/audios/No%20Turning%20Back%20-%20NEFFEX.mp3" },
      { title: "Play Dead", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Play%20Dead%20-%20NEFFEX.mp3" },
      { title: "Retribution", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Retribution%20-%20NEFFEX.mp3" },
      { title: "Ruthless", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Ruthless%20-%20NEFFEX.mp3" },
      { title: "Something You Could Never Own", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Something%20You%20Could%20Never%20Own%20-%20NEFFEX.mp3" },
      { title: "Statement", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Statement%20-%20NEFFEX.mp3" },
      { title: "Take Me Back", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Take%20Me%20Back%20-%20NEFFEX.mp3" },
      { title: "Tell Me That I Can't", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Tell%20Me%20That%20I%20Can't%20-%20NEFFEX.mp3" },
      { title: "That's What It Takes", artist: "NEFFEX", url: "https://noxivyavt.site/audios/That's%20What%20It%20Takes%20-%20NEFFEX.mp3" },
      { title: "The Itch", artist: "NEFFEX", url: "https://noxivyavt.site/audios/The%20Itch%20-%20NEFFEX.mp3" },
      { title: "Til I Hear'em Say", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Til%20I%20Hear'em%20Say%20-%20NEFFEX.mp3" },
      { title: "Till I Let Go", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Till%20I%20Let%20Go%20-%20NEFFEX.mp3" },
      { title: "Tough", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Tough%20-%20NEFFEX.mp3" },
      { title: "Winning", artist: "NEFFEX", url: "https://noxivyavt.site/audios/Winning%20-%20NEFFEX.mp3" }
    ]
  }
};
