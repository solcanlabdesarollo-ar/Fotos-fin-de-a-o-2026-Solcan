import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'local-data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initialDb = {
      guests: {},
      photos: [],
      likes: [],
      comments: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), 'utf8');
  }
}

function readDb() {
  ensureStorage();
  let parsed = { guests: {}, photos: [], likes: [], comments: [] };
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    parsed = JSON.parse(raw);
  } catch (_err) {
    parsed = { guests: {}, photos: [], likes: [], comments: [] };
  }
  if (!parsed.guests) parsed.guests = {};
  if (!Array.isArray(parsed.photos)) parsed.photos = [];
  if (!Array.isArray(parsed.likes)) parsed.likes = [];
  if (!Array.isArray(parsed.comments)) parsed.comments = [];
  return parsed;
}

function writeDb(db) {
  ensureStorage();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const str = Buffer.concat(chunks).toString('utf8');
        resolve(str ? JSON.parse(str) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
  '.avif': 'image/avif'
};

export function localAlbumApiPlugin() {
  const attachMiddleware = (middlewares) => {
    // Servir archivos subidos localmente sin límite de peso
    middlewares.use('/local-uploads', (req, res, next) => {
      ensureStorage();
      const urlObj = new URL(req.url || '/', 'http://localhost');
      const safeName = path.basename(decodeURIComponent(urlObj.pathname));
      const fullPath = path.join(UPLOADS_DIR, safeName);

      if (!safeName || !fs.existsSync(fullPath)) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }

      const ext = path.extname(safeName).toLowerCase();
      const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';
      const stat = fs.statSync(fullPath);

      res.statusCode = 200;
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Length', stat.size);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

      if (urlObj.searchParams.get('download') === '1') {
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
      }

      fs.createReadStream(fullPath).pipe(res);
    });

    // API REST local para pruebas inmediatas antes de configurar Supabase
    middlewares.use('/api/local', async (req, res) => {
      ensureStorage();
      const urlObj = new URL(req.url || '/', 'http://localhost');
      const route = urlObj.pathname;

      try {
        // 1. Subida binaria directa a disco (sin compresión ni límite de MB)
        if (req.method === 'POST' && route === '/upload-file') {
          const origName = req.headers['x-file-name']
            ? decodeURIComponent(String(req.headers['x-file-name']))
            : 'photo.jpg';
          const ext = path.extname(origName) || '.jpg';
          const uniqueName = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}${ext}`;
          const targetPath = path.join(UPLOADS_DIR, uniqueName);

          await new Promise((resolve, reject) => {
            const writeStream = fs.createWriteStream(targetPath);
            req.pipe(writeStream);
            writeStream.on('finish', resolve);
            writeStream.on('error', reject);
            req.on('error', reject);
          });

          const stat = fs.statSync(targetPath);
          sendJson(res, 200, {
            ok: true,
            path: uniqueName,
            url: `/local-uploads/${encodeURIComponent(uniqueName)}`,
            sizeBytes: stat.size
          });
          return;
        }

        // 2. Obtener estado completo del álbum
        if (req.method === 'GET' && route === '/state') {
          const guestToken = urlObj.searchParams.get('guestToken') || '';
          const includeHidden = urlObj.searchParams.get('includeHidden') === '1';
          const db = readDb();

          const photos = db.photos
            .filter((p) => includeHidden || p.status === 'visible')
            .map((p) => {
              const photoLikes = db.likes.filter((l) => l.photo_id === p.id);
              const photoComments = db.comments
                .filter((c) => c.photo_id === p.id)
                .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
              return {
                ...p,
                likes_count: photoLikes.length,
                comments_count: photoComments.length,
                liked_by_me: Boolean(guestToken && photoLikes.some((l) => l.guest_token === guestToken)),
                comments: photoComments
              };
            });

          const mesasSet = new Set();
          Object.values(db.guests).forEach((g) => {
            if (g && g.mesa_name) mesasSet.add(g.mesa_name);
          });
          db.photos.forEach((p) => {
            if (p && p.mesa_name && p.status === 'visible') mesasSet.add(p.mesa_name);
          });

          sendJson(res, 200, {
            ok: true,
            photos,
            mesas: Array.from(mesasSet)
          });
          return;
        }

        // 3. Registrar o actualizar Nombre de Mesa del invitado
        if (req.method === 'POST' && route === '/guest') {
          const body = await readJsonBody(req);
          const token = String(body.guest_token || '').trim();
          const mesaName = String(body.mesa_name || '').trim().slice(0, 60);
          const displayName = String(body.display_name || mesaName).trim().slice(0, 60);

          if (!token || !mesaName) {
            sendJson(res, 400, { ok: false, error: 'El nombre de la mesa es requerido.' });
            return;
          }

          const db = readDb();
          db.guests[token] = {
            guest_token: token,
            display_name: displayName,
            mesa_name: mesaName,
            updated_at: new Date().toISOString()
          };

          // Actualizar también sus fotos previas si corrigió el nombre de su mesa
          db.photos.forEach((p) => {
            if (p.guest_token === token) {
              p.author_name = displayName;
              p.mesa_name = mesaName;
            }
          });

          writeDb(db);
          sendJson(res, 200, { ok: true, guest: db.guests[token] });
          return;
        }

        // 4. Registrar metadatos de una foto subida (respetando límite de 10 fotos activas)
        if (req.method === 'POST' && route === '/photos') {
          const body = await readJsonBody(req);
          const maxQuota = Number(body.max_quota) || 10;
          const db = readDb();

          const activeCount = db.photos.filter(
            (p) => p.guest_token === body.guest_token && p.status === 'visible'
          ).length;

          if (activeCount >= maxQuota) {
            sendJson(res, 400, {
              ok: false,
              error: `Alcanzaste el límite de ${maxQuota} fotos. Puedes borrar una tuya en "Mis fotos" para subir otra.`
            });
            return;
          }

          const newPhoto = {
            id: crypto.randomUUID(),
            guest_token: String(body.guest_token || ''),
            author_name: String(body.author_name || 'Invitado').slice(0, 60),
            mesa_name: String(body.mesa_name || 'Mesa General').slice(0, 60),
            caption: String(body.caption || '').slice(0, 200),
            original_path: body.original_path || '',
            original_url: body.original_url || '',
            thumb_path: body.thumb_path || body.original_path || '',
            thumb_url: body.thumb_url || body.original_url || '',
            file_size_bytes: Number(body.file_size_bytes) || 0,
            mime_type: body.mime_type || 'image/jpeg',
            width: Number(body.width) || 0,
            height: Number(body.height) || 0,
            orientation: body.orientation || 'portrait',
            taken_at: body.taken_at || new Date().toISOString(),
            created_at: new Date().toISOString(),
            status: 'visible'
          };

          db.photos.unshift(newPhoto);
          writeDb(db);
          sendJson(res, 200, { ok: true, photo: newPhoto });
          return;
        }

        // 5. Dar / quitar Me Gusta
        if (req.method === 'POST' && route === '/toggle-like') {
          const body = await readJsonBody(req);
          const photoId = String(body.photo_id || '');
          const guestToken = String(body.guest_token || '');
          if (!photoId || !guestToken) {
            sendJson(res, 400, { ok: false, error: 'Datos incompletos' });
            return;
          }

          const db = readDb();
          const idx = db.likes.findIndex(
            (l) => l.photo_id === photoId && l.guest_token === guestToken
          );
          let liked = false;
          if (idx >= 0) {
            db.likes.splice(idx, 1);
            liked = false;
          } else {
            db.likes.push({
              photo_id: photoId,
              guest_token: guestToken,
              created_at: new Date().toISOString()
            });
            liked = true;
          }
          writeDb(db);
          sendJson(res, 200, { ok: true, liked });
          return;
        }

        // 6. Agregar comentario
        if (req.method === 'POST' && route === '/comments') {
          const body = await readJsonBody(req);
          const text = String(body.body || '').trim().slice(0, 200);
          if (!body.photo_id || !text) {
            sendJson(res, 400, { ok: false, error: 'Comentario vacío' });
            return;
          }
          const db = readDb();
          const comment = {
            id: crypto.randomUUID(),
            photo_id: String(body.photo_id),
            guest_token: String(body.guest_token || ''),
            author_name: String(body.author_name || 'Invitado').slice(0, 60),
            mesa_name: String(body.mesa_name || '').slice(0, 60),
            body: text,
            created_at: new Date().toISOString()
          };
          db.comments.push(comment);
          writeDb(db);
          sendJson(res, 200, { ok: true, comment });
          return;
        }

        // 7. Eliminar foto propia (libera cuota)
        if (req.method === 'POST' && route === '/delete-own-photo') {
          const body = await readJsonBody(req);
          const db = readDb();
          const idx = db.photos.findIndex(
            (p) => p.id === body.photo_id && p.guest_token === body.guest_token
          );
          if (idx < 0) {
            sendJson(res, 403, { ok: false, error: 'Solo puedes borrar fotos subidas desde tu dispositivo.' });
            return;
          }
          const removed = db.photos[idx];
          db.photos.splice(idx, 1);
          db.likes = db.likes.filter((l) => l.photo_id !== removed.id);
          db.comments = db.comments.filter((c) => c.photo_id !== removed.id);
          writeDb(db);
          sendJson(res, 200, { ok: true });
          return;
        }

        // 8. Moderación de Anfitrión (ocultar/mostrar/borrar)
        if (req.method === 'POST' && route === '/admin-moderate') {
          const body = await readJsonBody(req);
          const db = readDb();
          const idx = db.photos.findIndex((p) => p.id === body.photo_id);
          if (idx < 0) {
            sendJson(res, 404, { ok: false, error: 'Foto no encontrada' });
            return;
          }
          if (body.action === 'delete') {
            const removed = db.photos[idx];
            db.photos.splice(idx, 1);
            db.likes = db.likes.filter((l) => l.photo_id !== removed.id);
            db.comments = db.comments.filter((c) => c.photo_id !== removed.id);
          } else if (body.action === 'hide') {
            db.photos[idx].status = 'hidden';
          } else if (body.action === 'show') {
            db.photos[idx].status = 'visible';
          }
          writeDb(db);
          sendJson(res, 200, { ok: true });
          return;
        }

        sendJson(res, 404, { ok: false, error: 'Ruta local no encontrada' });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message || 'Error interno' });
      }
    });
  };

  return {
    name: 'local-album-api',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    }
  };
}
