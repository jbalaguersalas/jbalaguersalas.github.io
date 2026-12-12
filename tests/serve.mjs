// Tiny static server for the browser tests. Serves this folder at http://127.0.0.1:8123
// so the tests use the same files that GitHub Pages will publish.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const PORT = 8123;
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

createServer(async (req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    // A broken address like /%E0 must not crash the server
    res.writeHead(400).end();
    return;
  }
  const file = normalize(join(ROOT, urlPath === "/" ? "index.html" : urlPath));

  // Never serve files from outside the site folder
  if (!file.startsWith(ROOT + sep)) {
    res.writeHead(403).end();
    return;
  }

  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
}).listen(PORT, "127.0.0.1");
