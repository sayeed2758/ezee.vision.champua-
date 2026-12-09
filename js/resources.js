/*
  OPTIONAL LEGACY / MANUAL RESOURCE OVERRIDES

  The live Class > Subject > VISTAAR MIQ Materials pages now fetch PDFs automatically
  from the private Google Drive folders configured in js/config.js through the Cloudflare
  Worker /api/list endpoint. New Drive PDFs do NOT need entries here.

  Keep this array empty for the automatic Google Drive library. Existing legacy entries
  are still accepted by the PDF reader when linked with pdf.html?id=... .
*/
window.EV_RESOURCES = [];
