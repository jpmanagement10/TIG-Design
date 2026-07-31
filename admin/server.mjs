import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3001;

const MIME_TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

const server = http.createServer(async (req, res) => {
  // CORS headers for development
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  // Proxy /api/* requests to the main app on port 3000
  if (req.url?.startsWith("/api/")) {
    try {
      const apiUrl = `http://localhost:3000${req.url}`;
      const headers = { ...req.headers, host: "localhost:3000" };
      
      // Collect request body for POST/PUT
      let body = "";
      if (req.method !== "GET") {
        body = await new Promise((resolve) => {
          let data = "";
          req.on("data", (chunk) => (data += chunk));
          req.on("end", () => resolve(data));
        });
      }

      const fetchOpts = {
        method: req.method,
        headers: {
          "Content-Type": "application/json",
          // Pass through cookies for auth if present
          ...(req.headers.cookie ? { cookie: req.headers.cookie } : {}),
        },
      };
      if (body) fetchOpts.body = body;

      const apiRes = await fetch(apiUrl, fetchOpts);
      const responseBody = await apiRes.text();

      res.writeHead(apiRes.status, {
        "Content-Type": apiRes.headers.get("content-type") || "application/json",
      });
      res.end(responseBody);
    } catch (err) {
      res.writeHead(502, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "API proxy error", details: err.message }));
    }
    return;
  }

  // Serve static files
  let filePath = path.join(__dirname, "public", req.url === "/" ? "index.html" : req.url);
  const ext = path.extname(filePath);

  if (!ext) filePath += ".html";

  try {
    const content = fs.readFileSync(filePath, "utf-8");
    const contentType = MIME_TYPES[path.extname(filePath)] || "text/plain";
    res.writeHead(200, { "Content-Type": contentType });
    res.end(content);
  } catch {
    // Fallback to index.html for SPA routing
    const indexContent = fs.readFileSync(path.join(__dirname, "public", "index.html"), "utf-8");
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(indexContent);
  }
});

server.listen(PORT, () => {
  console.log(`\n  ✦ TigDesign Admin Dashboard`);
  console.log(`  ─────────────────────────────`);
  console.log(`  → Local:  http://localhost:${PORT}`);
  console.log(`  → API:    Proxying to http://localhost:3000`);
  console.log(`  → Auth:   Bypassed (dev mode)\n`);
});
