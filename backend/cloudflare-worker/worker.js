import { PDFDocument, StandardFonts, rgb, degrees } from "pdf-lib";

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }
});

function corsHeaders(request, env) {
  const requestOrigin = request.headers.get("Origin") || "";
  const allowed = env.ALLOWED_ORIGIN || "*";
  return {
    "Access-Control-Allow-Origin": allowed === "*" ? "*" : (requestOrigin === allowed ? allowed : allowed),
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function base64Url(input) {
  const bytes = input instanceof Uint8Array ? input : new TextEncoder().encode(String(input));
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function pemToArrayBuffer(pem) {
  const clean = String(pem || "").replace(/-----BEGIN PRIVATE KEY-----/g, "").replace(/-----END PRIVATE KEY-----/g, "").replace(/\\n/g, "\n").replace(/\s/g, "");
  const raw = atob(clean);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer;
}

async function googleAccessToken(env) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(JSON.stringify({
    iss: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    scope: "https://www.googleapis.com/auth/drive.readonly",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  }));
  const unsigned = `${header}.${claim}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned)));
  const assertion = `${unsigned}.${base64Url(signature)}`;
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    })
  });
  if (!tokenResponse.ok) throw new Error("Google Drive authorization failed.");
  const tokenData = await tokenResponse.json();
  if (!tokenData.access_token) throw new Error("Google Drive did not return an access token.");
  return tokenData.access_token;
}

async function isInsideApprovedFolder(parentIds, rootFolderId, token) {
  if (!rootFolderId) return false;
  const queue = [...parentIds];
  const visited = new Set();
  let lookups = 0;
  while (queue.length && lookups < 40) {
    const folderId = queue.shift();
    if (!folderId || visited.has(folderId)) continue;
    if (folderId === rootFolderId) return true;
    visited.add(folderId);
    lookups += 1;
    const response = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(folderId)}?fields=id,mimeType,parents`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) continue;
    const folder = await response.json();
    if (Array.isArray(folder.parents)) queue.push(...folder.parents);
  }
  return false;
}

async function fetchDrivePdf(fileId, env) {
  if (!/^[A-Za-z0-9_-]{10,}$/.test(fileId)) throw new Error("Invalid PDF file ID.");
  const token = await googleAccessToken(env);
  const metaResponse = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,parents`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!metaResponse.ok) throw new Error("The PDF was not found in the configured Drive library.");
  const metadata = await metaResponse.json();
  if (metadata.mimeType !== "application/pdf") throw new Error("Only PDF files can be opened in this viewer.");
  const parents = Array.isArray(metadata.parents) ? metadata.parents : [];
  const approved = await isInsideApprovedFolder(parents, env.GOOGLE_DRIVE_FOLDER_ID, token);
  if (!approved) throw new Error("This PDF is outside the approved VISTAAR library folder.");
  const fileResponse = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!fileResponse.ok) throw new Error("Unable to retrieve the PDF from Google Drive.");
  return { bytes: await fileResponse.arrayBuffer(), name: metadata.name || "ezee-vision-material.pdf" };
}

async function verifyFirebaseUser(request, env) {
  const authorization = request.headers.get("Authorization") || "";
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch) return null;
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(env.FIREBASE_WEB_API_KEY || "")}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: tokenMatch[1] })
  });
  if (!response.ok) return null;
  const data = await response.json();
  return Array.isArray(data.users) && data.users.length ? data.users[0] : null;
}

function safeFilename(name) {
  const cleaned = String(name || "ezee-vision-material.pdf").replace(/[\\/:*?"<>|\r\n]+/g, "-").replace(/\s+/g, " ").slice(0, 120);
  return /\.pdf$/i.test(cleaned) ? cleaned : `${cleaned}.pdf`;
}

async function stampEveryPage(pdfBytes, watermarkText) {
  const pdf = await PDFDocument.load(pdfBytes);
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    const size = Math.max(10, Math.min(15, width / 42));
    const textWidth = font.widthOfTextAtSize(watermarkText, size);
    const gapX = Math.max(90, width * 0.42);
    const gapY = Math.max(95, height * 0.28);
    // Repeated diagonal identity watermark on every page.
    for (let y = -height * 0.08; y < height * 0.9; y += gapY) {
      for (let x = -textWidth * 0.18; x < width; x += gapX) {
        page.drawText(watermarkText, {
          x,
          y,
          size,
          font,
          color: rgb(0.28, 0.31, 0.36),
          opacity: 0.16,
          rotate: degrees(28),
          maxWidth: width * 0.95
        });
      }
    }
    // Prominent but translucent centre brand watermark, also permanently
    // embedded in the PDF bytes returned by /view and /download.
    const centreText = "EZEE VISION CHAMPUA";
    const centreSize = Math.max(24, Math.min(42, width / 15));
    const centreWidth = font.widthOfTextAtSize(centreText, centreSize);
    page.drawText(centreText, {
      x: Math.max(8, (width - centreWidth) / 2),
      y: Math.max(12, (height - centreSize) / 2),
      size: centreSize,
      font,
      color: rgb(0.24, 0.28, 0.35),
      opacity: 0.115,
      rotate: degrees(28),
      maxWidth: width * 0.96
    });
  }
  return await pdf.save();
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "GET") return json({ error: "Method not allowed." }, 405, cors);

    const url = new URL(request.url);
    if (url.pathname === "/health") return json({ ok: true, service: "EZEE VISION CHAMPUA PDF delivery" }, 200, cors);
    if (url.pathname !== "/view" && url.pathname !== "/download") return json({ error: "Not found." }, 404, cors);
    const fileId = url.searchParams.get("fileId") || "";
    if (!fileId) return json({ error: "Missing fileId." }, 400, cors);

    let user = null;
    if (url.pathname === "/download") {
      user = await verifyFirebaseUser(request, env);
      if (!user) return json({ error: "Sign in is required to download this PDF." }, 401, cors);
    }

    try {
      const source = await fetchDrivePdf(fileId, env);
      const date = new Date().toISOString().slice(0, 10);
      const identity = user ? (user.phoneNumber || String(user.email || "").split("@")[0] || user.localId || "Verified student") : "PERSONAL STUDY VIEW";
      const watermark = `EZEE VISION CHAMPUA | ${identity} | ${date}`;
      const stamped = await stampEveryPage(source.bytes, watermark);
      const disposition = url.pathname === "/download" ? "attachment" : "inline";
      const filename = safeFilename(source.name);
      return new Response(stamped, {
        status: 200,
        headers: {
          ...cors,
          "Content-Type": "application/pdf",
          "Content-Disposition": `${disposition}; filename="${filename}"`,
          "Cache-Control": "private, no-store, max-age=0",
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": `frame-ancestors 'self' ${String(env.ALLOWED_ORIGIN || "https://*.vercel.app").replace(/^https?:\/\//, "https://")}`
        }
      });
    } catch (error) {
      return json({ error: error?.message || "PDF processing failed." }, 502, cors);
    }
  }
};
