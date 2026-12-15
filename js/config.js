/*
  WEBSITE SETTINGS — EZEE VISION CHAMPUA
  Intro recording: assets/audio/intro.mp3
  Configure Firebase + Cloudflare Worker only when the secure PDF backend is deployed.
*/
window.EV_CONFIG = {
  introAudio: "assets/audio/intro.mp3",
  whatsappNumber: "918917225693",
  contacts: [
    { label: "Primary Contact", phone: "+918917225693" },
    { label: "Contact 2", phone: "+919124478453" },
    { label: "Contact 3", phone: "+917749916815" }
  ],
  socialLinks: {
    whatsapp: "",
    telegram: "https://t.me/ezeevisionchampua"
  },
  admissionMessage: "Assalamu alaikum, I want to know about EZEE VISION CHAMPUA offline classes for Classes 5th to 12th.",
  // Add your Firebase Web App settings here. Keep enabled:false until configured.
  firebase: {
    enabled: false,
    apiKey: "",
    authDomain: "",
    projectId: "",
    appId: "",
    // Mobile number is mapped internally to digits@students.ezeevision.local
    loginDomain: "students.ezeevision.local",
    countryCode: "91"
  },
  // Live Cloudflare Worker that lists private Drive folders and streams PDFs.
  pdfBackendUrl: "https://ezee-vision-api.ezeevisionchampua.workers.dev",
  // Google Drive main folder containing Class 6, Class 7, Class 8, Class 9 and Class 10.
  driveRootFolderId: "12HxVCpz_RbyTra7SkGvvJKvMQR_2886L",
  // Deployed Worker /download route. Student login still requires Firebase Web App values
  // and the Worker FIREBASE_WEB_API_KEY secret before downloads can be used.
  pdfDownloadEndpoint: "https://ezee-vision-api.ezeevisionchampua.workers.dev/download"
};
