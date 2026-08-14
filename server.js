const http = require("http");
const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const { URL } = require("url");
const crypto = require("crypto");

const ROOT = __dirname;
const PORT = process.env.PORT || 8000;
const BASE_URL_PATH = process.env.BASE_URL_PATH || "";
const CSV_PATH = path.join(ROOT, "comments.csv");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type });
  res.end(body);
}

function validEmail(email) {
  return /@pan-energy\.com$/i.test(email || "");
}

function csvEscape(value) {
  const stringValue = String(value ?? "");
  return `"${stringValue.replace(/"/g, '""')}"`;
}

function parseCsvLine(line) {
  const out = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  out.push(current);
  return out;
}

async function ensureCsv() {
  try {
    await fsp.access(CSV_PATH, fs.constants.F_OK);
  } catch {
    await fsp.writeFile(CSV_PATH, "createdAt,email,sectionId,x,y,text\n", "utf8");
  }
}

async function readComments() {
  await ensureCsv();
  const raw = await fsp.readFile(CSV_PATH, "utf8");
  const lines = raw.split(/\r?\n/).filter(Boolean).slice(1);
  return lines.map((line) => {
    const [createdAt, email, sectionId, x, y, text] = parseCsvLine(line);
    const comment = {
      createdAt,
      email,
      sectionId,
      x: Number(x),
      y: Number(y),
      text,
    };
    comment.id = computeId(comment);
    return comment;
  });
}

async function appendComment(comment) {
  await ensureCsv();
  const row = [
    csvEscape(comment.createdAt),
    csvEscape(comment.email),
    csvEscape(comment.sectionId),
    csvEscape(comment.x),
    csvEscape(comment.y),
    csvEscape(comment.text),
  ].join(",") + "\n";
  await fsp.appendFile(CSV_PATH, row, "utf8");
}

function computeId(comment) {
  const payload = [
    comment.createdAt,
    comment.email,
    comment.sectionId,
    String(comment.x),
    String(comment.y),
    comment.text,
  ].join("|");
  return crypto.createHash("sha256").update(payload).digest("hex");
}

async function rewriteComments(comments) {
  await ensureCsv();
  const header = "createdAt,email,sectionId,x,y,text\n";
  const rows = comments
    .map((c) =>
      [
        csvEscape(c.createdAt),
        csvEscape(c.email),
        csvEscape(c.sectionId),
        csvEscape(c.x),
        csvEscape(c.y),
        csvEscape(c.text),
      ].join(",")
    )
    .join("\n");
  const payload = header + (rows ? rows + "\n" : "");
  await fsp.writeFile(CSV_PATH, payload, "utf8");
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

async function handleApi(req, res, url) {
  if (req.method === "POST" && url.pathname === "/api/session") {
    const body = await parseBody(req);
    const email = String(body.email || "").trim().toLowerCase();
    if (!validEmail(email)) return send(res, 400, JSON.stringify({ error: "invalid_email" }));
    const role = email === "admin@pan-energy.com" ? "admin" : "user";
    return send(res, 200, JSON.stringify({ session: { email, role } }));
  }

  if (req.method === "GET" && url.pathname === "/api/comments") {
    const email = String(url.searchParams.get("email") || "").trim().toLowerCase();
    if (!validEmail(email)) return send(res, 400, JSON.stringify({ error: "invalid_email" }));
    const role = email === "admin@pan-energy.com" ? "admin" : "user";
    const comments = await readComments();
    const visible = role === "admin" ? comments : comments.filter((c) => c.email === email);
    return send(res, 200, JSON.stringify({ comments: visible }));
  }

  if (req.method === "POST" && url.pathname === "/api/comments") {
    const body = await parseBody(req);
    const email = String(body.email || "").trim().toLowerCase();
    if (!validEmail(email)) return send(res, 400, JSON.stringify({ error: "invalid_email" }));
    const role = email === "admin@pan-energy.com" ? "admin" : "user";
    if (role === "admin") return send(res, 403, JSON.stringify({ error: "admin_read_only" }));

    const sectionId = String(body.sectionId || "").trim();
    const text = String(body.text || "").trim();
    const x = Number(body.x);
    const y = Number(body.y);
    if (!sectionId || !text || Number.isNaN(x) || Number.isNaN(y)) {
      return send(res, 400, JSON.stringify({ error: "invalid_payload" }));
    }

    const comment = {
      createdAt: new Date().toISOString(),
      email,
      sectionId,
      x,
      y,
      text,
    };
    await appendComment(comment);
    return send(res, 200, JSON.stringify({ ok: true }));
  }

  if (req.method === "POST" && url.pathname === "/api/comments/delete") {
    const body = await parseBody(req);
    const email = String(body.email || "").trim().toLowerCase();
    if (!validEmail(email)) return send(res, 400, JSON.stringify({ error: "invalid_email" }));
    const role = email === "admin@pan-energy.com" ? "admin" : "user";

    const targetId = String(body.id || "").trim();
    const createdAt = String(body.createdAt || "").trim();
    if (!targetId && !createdAt) return send(res, 400, JSON.stringify({ error: "invalid_payload" }));

    const all = await readComments();
    const remaining = all.filter((c) => {
      const isTarget = targetId ? c.id === targetId : c.createdAt === createdAt;
      if (!isTarget) return true;
      if (role === "admin") return false; // admin deletes for everyone
      // normal user deletes only their own
      return c.email !== email;
    });

    await rewriteComments(remaining);
    return send(res, 200, JSON.stringify({ ok: true }));
  }

  // ─── Mapeo Geociencias: guardar respuestas del relevamiento ───
  if (req.method === "POST" && url.pathname === "/api/submit") {
    const body = await parseBody(req);
    const MAPEO_CSV = path.join(ROOT, "mapeo_respuestas.csv");

    // Flatten arrays
    const flatData = { timestamp: new Date().toISOString(), ...body };
    if (Array.isArray(flatData.etapas)) {
      flatData.etapas = flatData.etapas.join(" | ");
    }

    // Read existing CSV or create new
    let existingHeaders = [];
    let existingRows = [];
    try {
      const raw = await fsp.readFile(MAPEO_CSV, "utf8");
      if (raw.trim()) {
        const lines = raw.split(/\r?\n/).filter(Boolean);
        existingHeaders = lines[0].split(",").map((h) => h.replace(/^"|"$/g, ""));
        existingRows = lines.slice(1);
      }
    } catch (err) {
      // File doesn't exist yet
    }

    // Merge headers
    const newHeaders = Object.keys(flatData);
    const allHeaders = [...new Set([...existingHeaders, ...newHeaders])];

    // Build new row
    const row = allHeaders.map((h) => csvEscape(flatData[h] || "")).join(",");
    
    // Write header + existing rows + new row
    const header = allHeaders.map((h) => csvEscape(h)).join(",") + "\n";
    const content = header + (existingRows.length ? existingRows.join("\n") + "\n" : "") + row + "\n";
    await fsp.writeFile(MAPEO_CSV, content, "utf8");

    const totalRows = existingRows.length + 1;
    console.log(`📋 Mapeo: respuesta guardada. Total: ${totalRows}`);

    return send(res, 200, JSON.stringify({
      success: true,
      message: "Respuesta guardada correctamente",
      totalResponses: totalRows,
    }));
  }

  return send(res, 404, JSON.stringify({ error: "not_found" }));
}

function sanitizePath(urlPath) {
  let filePath = decodeURIComponent(urlPath);
  if (filePath === "/") filePath = "/index.html";
  const absPath = path.normalize(path.join(ROOT, filePath));
  if (!absPath.startsWith(ROOT)) return null;
  return absPath;
}

/* ---- Inject base href into HTML for subpath support ---- */
function injectBaseHref(html) {
  if (!BASE_URL_PATH) return html;
  const baseTag = `<base href="${BASE_URL_PATH}/" />`;
  const metaTag = `<meta name="base-url-path" content="${BASE_URL_PATH}" />`;
  return html.replace('<head>', `<head>\n  ${baseTag}\n  ${metaTag}`);
}

/* ---- Health endpoints (contrato ALB) ---- */
function handleHealth(req, res, url) {
  const healthPaths = ["/health", "/health/", "/health/live", "/health/ready"];
  if (healthPaths.includes(url.pathname)) {
    return send(res, 200, JSON.stringify({
      status: "healthy",
      service: "front-review-perfiles",
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    }));
  }
  return null;
}

/* ---- Strip BASE_URL_PATH middleware ---- */
function stripBasePath(pathname) {
  if (BASE_URL_PATH && pathname.startsWith(BASE_URL_PATH)) {
    const stripped = pathname.slice(BASE_URL_PATH.length) || "/";
    return stripped;
  }
  return pathname;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    // Health check directo (sin BASE_URL_PATH — el ALB va directo al contenedor)
    const healthResult = handleHealth(req, res, url);
    if (healthResult !== null) return;

    // Strip base path para routing interno
    const strippedPath = stripBasePath(url.pathname);
    const strippedUrl = new URL(strippedPath + url.search, `http://${req.headers.host}`);

    if (strippedPath.startsWith("/api/")) {
      return await handleApi(req, res, strippedUrl);
    }

    const filePath = sanitizePath(strippedPath);
    if (!filePath) return send(res, 403, "Forbidden", "text/plain; charset=utf-8");
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || "application/octet-stream";

    let content = await fsp.readFile(filePath);

    // Inyectar <base href> en HTML para que assets relativos funcionen bajo subpath
    if (ext === ".html" && BASE_URL_PATH) {
      content = injectBaseHref(content.toString("utf8"));
    }

    return send(res, 200, content, contentType);
  } catch (error) {
    if (error.code === "ENOENT") return send(res, 404, "Not found", "text/plain; charset=utf-8");
    return send(res, 500, "Internal error", "text/plain; charset=utf-8");
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Servidor listo en http://0.0.0.0:${PORT}`);
  if (BASE_URL_PATH) console.log(`BASE_URL_PATH: ${BASE_URL_PATH}`);
});
