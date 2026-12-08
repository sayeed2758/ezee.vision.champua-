/*
  CLASS-WISE VISTAAR MIQ MATERIAL CATALOGUE
  Add one item per chapter/resource. Keep PDFs in the institute's private Google Drive folder.
  The Cloudflare Worker reads files using its service account and stamps every page.

  AVAILABLE MATERIAL EXAMPLE:
  {
    id: "class-8-sst-chapter-1",
    className: "Class 8",
    subject: "SST", // accepted: SST, Social Science, Science, Mathematics
    series: "VISTAAR MIQ Series",
    chapter: "Chapter 1 — chapter title",
    title: "Most Important Questions",
    fileId: "GOOGLE_DRIVE_FILE_ID",
    status: "available",
    description: "Chapter-wise VISTAAR MIQ study material."
  }

  COMING SOON EXAMPLE:
  {
    id: "class-8-sst-chapter-2",
    className: "Class 8",
    subject: "SST",
    series: "VISTAAR MIQ Series",
    chapter: "Chapter 2 — chapter title",
    title: "Most Important Questions",
    status: "coming-soon"
  }

  IMPORTANT:
  - Use fileId, not a public Google Drive URL.
  - Share your private Drive folder with the Worker service-account email as Viewer.
  - Do not enable "Anyone with the link" when using the secure Worker.
*/
window.EV_RESOURCES = [];
