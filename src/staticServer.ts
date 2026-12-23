import * as http from 'node:http';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { AddressInfo } from 'node:net';

const RELOAD_ENDPOINT = '/__viewport_reload';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.wasm': 'application/wasm',
};

const LIVE_RELOAD_SCRIPT = `<script>
(() => {
  try {
    const es = new EventSource('${RELOAD_ENDPOINT}');
    es.onmessage = (event) => {
      if (event.data === 'reload') {
        window.location.reload();
      }
    };
  } catch {}
})();
</script>`;

export function injectLiveReload(html: string): string {
  const closingBody = html.search(/<\/body\s*>/i);
  if (closingBody !== -1) {
    return `${html.slice(0, closingBody)}${LIVE_RELOAD_SCRIPT}${html.slice(closingBody)}`;
  }
  return `${html}${LIVE_RELOAD_SCRIPT}`;
}

export function resolveSafeFilePath(rootDir: string, requestUrl: string): string | null {
  const resolvedRoot = path.resolve(rootDir);
  let pathname: string;
  try {
    pathname = decodeURIComponent(requestUrl.split('?')[0].split('#')[0]);
  } catch {
    return null;
  }

  const relativePath = pathname.replace(/^\/+/, '');
  const candidate = path.resolve(resolvedRoot, relativePath || 'index.html');

  const rootWithSep = resolvedRoot.endsWith(path.sep)
    ? resolvedRoot
    : `${resolvedRoot}${path.sep}`;
  if (candidate !== resolvedRoot && !candidate.startsWith(rootWithSep)) {
    return null;
  }
  return candidate;
}

export class StaticServer {
  private server: http.Server | null = null;
  private rootDir: string | null = null;
  private port: number | null = null;
  private liveReload = true;
  private sseClients = new Set<http.ServerResponse>();

  public async ensureStarted(rootDir: string, liveReload = true): Promise<number> {
    this.liveReload = liveReload;
    const normalizedRoot = path.resolve(rootDir);

    if (this.server && this.port !== null && this.rootDir === normalizedRoot) {
      return this.port;
    }

    if (this.server && this.rootDir !== normalizedRoot) {
      await this.dispose();
    }

    this.rootDir = normalizedRoot;
    this.server = http.createServer((req, res) => {
      void this.handleRequest(req, res);
    });

    await new Promise<void>((resolve, reject) => {
      if (!this.server) {
        reject(new Error('Server failed to initialize.'));
        return;
      }
      this.server.once('error', reject);
      this.server.listen(0, '127.0.0.1', () => {
        this.server?.removeListener('error', reject);
        resolve();
      });
    });

    const address = this.server.address() as AddressInfo | null;
    if (!address) {
      throw new Error('Could not determine static server port.');
    }
    this.port = address.port;
    return this.port;
  }

  public async getUrlForFile(filePath: string, workspaceRoot: string | null, liveReload = true): Promise<string> {
    const resolvedFile = path.resolve(filePath);
    const rootDir = workspaceRoot ? path.resolve(workspaceRoot) : path.dirname(resolvedFile);
    const port = await this.ensureStarted(rootDir, liveReload);

    const rel = path.relative(rootDir, resolvedFile).split(path.sep).map(encodeURIComponent).join('/');
    return `http://127.0.0.1:${port}/${rel}`;
  }

  public setLiveReload(enabled: boolean): void {
    this.liveReload = enabled;
  }

  public getRootDir(): string | null {
    return this.rootDir;
  }

  public notifyReload(): void {
    if (!this.liveReload) {
      return;
    }
    for (const client of this.sseClients) {
      try {
        client.write('data: reload\n\n');
      } catch {
        this.sseClients.delete(client);
      }
    }
  }

  public async dispose(): Promise<void> {
    for (const client of this.sseClients) {
      try {
        client.end();
      } catch {
        // Ignore errors while tearing down open SSE sockets.
      }
    }
    this.sseClients.clear();

    const serverToClose = this.server;
    this.server = null;
    this.port = null;
    this.rootDir = null;

    if (serverToClose) {
      await new Promise<void>((resolve) => {
        serverToClose.close(() => resolve());
      });
    }
  }

  private async handleRequest(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const urlPath = req.url ?? '/';

    if (urlPath.startsWith(RELOAD_ENDPOINT)) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });
      res.write(': connected\n\n');
      this.sseClients.add(res);
      req.on('close', () => {
        this.sseClients.delete(res);
      });
      return;
    }

    if (!this.rootDir) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Static server root directory is not configured.');
      return;
    }

    let filePath = resolveSafeFilePath(this.rootDir, urlPath);
    if (!filePath) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    try {
      const stat = await fs.promises.stat(filePath);
      if (stat.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        await fs.promises.access(filePath, fs.constants.R_OK);
      }
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';

    if ((ext === '.html' || ext === '.htm') && this.liveReload) {
      try {
        const html = await fs.promises.readFile(filePath, 'utf8');
        const injected = injectLiveReload(html);
        res.writeHead(200, {
          'Content-Type': contentType,
          'Cache-Control': 'no-store',
        });
        res.end(injected, 'utf8');
      } catch {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Failed to read HTML file.');
      }
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(filePath).pipe(res);
  }
}
