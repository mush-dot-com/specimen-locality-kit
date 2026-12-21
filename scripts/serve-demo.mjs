import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";

const ROOT = resolve(process.cwd());
const WORKSPACE = resolve(ROOT, "node_modules");

const MOUNTS = [
  { prefix: "/demo/", dir: resolve(ROOT, "demo") },
  { prefix: "/dist/", dir: resolve(ROOT, "dist") },
  { prefix: "/fixtures/", dir: resolve(ROOT, "fixtures") },
  { prefix: "/data-packages/specimen-world-history-data/", dir: resolve(WORKSPACE, "specimen-world-history-data", "data") },
];

const PORT = Number(process.env.PORT ?? 4173);
const HOST = "127.0.0.1";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".tsv": "text/tab-separated-values; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
};

const server = createServer(async (req, res) => {
  const pathname = (req.url ?? "/").split("?")[0] ?? "/";
  if (pathname === "/") {
    res.writeHead(302, { Location: "/demo/" });
    res.end();
    return;
  }
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400);
    res.end("Bad Request");
    return;
  }
  const mount = MOUNTS.find((m) => decoded.startsWith(m.prefix));
  if (!mount) {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }
  let rel = decoded.slice(mount.prefix.length);
  if (rel === "" || decoded.endsWith("/")) {
    rel = `${rel}index.html`;
  }
  const targetPath = resolve(mount.dir, rel);
  if (targetPath !== mount.dir && !targetPath.startsWith(mount.dir + sep)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  try {
    const content = await readFile(targetPath);
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[extname(targetPath).toLowerCase()] ?? "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end("Not Found");
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Specimen Locality Kit demo running at http://${HOST}:${PORT}/demo/`);
});
