import { promises as fsPromises, createReadStream } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

const { mkdir, writeFile, stat, unlink } = fsPromises;
const PROJECT_ROOT = process.cwd();
const RELATIVE_STAGING_DIR = process.env.FILE_STAGING_DIR || '.staged-uploads';
const STAGING_DIR = path.resolve(PROJECT_ROOT, RELATIVE_STAGING_DIR);

async function ensureStagingDir() {
  await mkdir(STAGING_DIR, { recursive: true });
}

function normalizeBaseUrl(rawUrl) {
  if (!rawUrl) return null;
  return rawUrl.endsWith('/') ? rawUrl.slice(0, -1) : rawUrl;
}

function sanitizeFileName(name) {
  if (!name) return 'upload.bin';
  return name.replace(/[^\w.-]+/g, '_');
}

export async function stageFileForHubspot({ base64Data, fileName, mimeType }) {
  const baseUrl =
    normalizeBaseUrl(process.env.FILE_STAGING_BASE_URL) ||
    normalizeBaseUrl(process.env.PUBLIC_BASE_URL) ||
    normalizeBaseUrl(process.env.VITE_PUBLIC_BASE_URL);

  if (!baseUrl) {
    throw new Error(
      'FILE_STAGING_BASE_URL (or PUBLIC_BASE_URL) must be configured to stage files for HubSpot uploads.'
    );
  }

  if (!base64Data) {
    throw new Error('Missing file data to stage.');
  }

  await ensureStagingDir();

  const safeOriginal = sanitizeFileName(fileName);
  const stagedName = `${randomUUID()}-${safeOriginal}`;
  const destination = path.join(STAGING_DIR, stagedName);
  const buffer = Buffer.from(base64Data, 'base64');

  await writeFile(destination, buffer);

  return {
    filePath: destination,
    fileName: stagedName,
    mimeType: mimeType || 'application/octet-stream',
    publicUrl: `${baseUrl}/uploads/${encodeURIComponent(stagedName)}`,
    size: buffer.length
  };
}

export async function cleanupStagedFile(filePath) {
  if (!filePath) return;
  try {
    await unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('[File Staging] cleanup failed', error);
    }
  }
}

function safeResolveInsideDir(relativePath) {
  const normalized = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, '');
  return path.join(STAGING_DIR, normalized);
}

export function registerStagedFileMiddleware(server) {
  server.middlewares.use('/uploads', async (req, res, next) => {
    if (req.method !== 'GET') {
      next();
      return;
    }

    try {
      const url = new URL(req.originalUrl || req.url, 'http://localhost');
      const fileSegment = url.pathname.replace(/^\/uploads\/?/, '');

      if (!fileSegment) {
        res.statusCode = 404;
        res.end();
        return;
      }

      const absolutePath = safeResolveInsideDir(decodeURIComponent(fileSegment));
      if (!absolutePath.startsWith(STAGING_DIR)) {
        res.statusCode = 403;
        res.end('Forbidden');
        return;
      }

      await stat(absolutePath);
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-store');

      const stream = createReadStream(absolutePath);
      stream.on('error', (error) => {
        console.error('[File Staging] stream error', error);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.end('Unable to read file');
        } else {
          res.destroy(error);
        }
      });

      stream.pipe(res);
    } catch (error) {
      if (error.code === 'ENOENT') {
        res.statusCode = 404;
        res.end('File not found');
        return;
      }

      console.error('[File Staging] request failed', error);
      res.statusCode = 500;
      res.end('Internal error');
    }
  });
}
