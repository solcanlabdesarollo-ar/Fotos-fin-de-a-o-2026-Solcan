import { createClient } from '@supabase/supabase-js';
import { generateSafeUuid } from './guestSession.js';

const PROD_FALLBACK_URL = import.meta.env.PROD ? 'https://rkygoefmkdxkenlbueac.supabase.co' : '';
const PROD_FALLBACK_KEY = import.meta.env.PROD ? 'sb_publishable_8IOO8brQn8rAASRJCYjmZA_orvmuYI-' : '';

const SUPABASE_URL = ((import.meta.env.VITE_SUPABASE_URL || '').trim() || PROD_FALLBACK_URL)
  .replace(/^['"]+|['"]+$/g, '')
  .replace(/\/+$/, '');
const SUPABASE_ANON_KEY = ((import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim() || PROD_FALLBACK_KEY)
  .replace(/^['"]+|['"]+$/g, '');
const BUCKET_NAME = 'fiesta-fotos';

export const MAX_PHOTOS_PER_GUEST = Number(import.meta.env.VITE_MAX_PHOTOS_PER_GUEST) || 10;
export const ADMIN_PIN = (import.meta.env.VITE_ADMIN_PIN || 'solcan2026').trim();
export const IS_SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = IS_SUPABASE_CONFIGURED
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

function sanitizeExt(fileName = '', fallback = '.jpg') {
  const match = String(fileName).match(/\.[a-zA-Z0-9]{2,5}$/);
  return match ? match[0].toLowerCase() : fallback;
}

function uploadBinaryWithProgress(url, blobOrFile, headers = {}, onProgress = null) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);

    Object.entries(headers).forEach(([k, v]) => {
      if (v !== undefined && v !== null) {
        xhr.setRequestHeader(k, v);
      }
    });

    if (xhr.upload && typeof onProgress === 'function') {
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          onProgress(ev.loaded / ev.total);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        let data = {};
        try {
          data = xhr.responseText ? JSON.parse(xhr.responseText) : {};
        } catch (_err) {
          data = {};
        }
        resolve(data);
      } else {
        let errMsg = `Error de subida (${xhr.status})`;
        try {
          const parsed = JSON.parse(xhr.responseText);
          if (parsed && (parsed.error || parsed.message)) {
            errMsg = parsed.error || parsed.message;
          }
        } catch (_err) {
          // Mantener mensaje por defecto
        }
        reject(new Error(errMsg));
      }
    };

    xhr.onerror = () => reject(new Error('Error de red al subir la imagen. Verifica tu conexión.'));
    xhr.send(blobOrFile);
  });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function withRetry(fn, { attempts = 3, baseDelayMs = 800, shouldRetry = () => true } = {}) {
  let lastErr = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastErr = err;
      if (attempt >= attempts || !shouldRetry(err)) {
        throw err;
      }
      await sleep(baseDelayMs * attempt);
    }
  }
  throw lastErr;
}

async function uploadToSupabaseStorageWithProgress(storagePath, blobOrFile, contentType, onProgress) {
  const cleanPath = storagePath.replace(/^\/+/, '');
  const resolvedType = contentType || 'application/octet-stream';

  await withRetry(
    async (attempt) => {
      if (typeof onProgress === 'function') {
        onProgress(attempt === 1 ? 0.35 : 0.25);
      }

      if (!SUPABASE_ANON_KEY.startsWith('eyJ')) {
        const { error } = await supabase.storage.from(BUCKET_NAME).upload(cleanPath, blobOrFile, {
          contentType: resolvedType,
          cacheControl: '31536000',
          upsert: false
        });
        if (error) {
          const msg = String(error.message || '').toLowerCase();
          // Si un reintento reporta "already exists", significa que el intento previo sí guardó el archivo
          if (attempt > 1 && (msg.includes('already exists') || msg.includes('duplicate'))) {
            return;
          }
          throw new Error(error.message || 'Error subiendo imagen a Supabase Storage');
        }
        return;
      }

      const endpoint = `${SUPABASE_URL}/storage/v1/object/${BUCKET_NAME}/${cleanPath}`;
      try {
        await uploadBinaryWithProgress(
          endpoint,
          blobOrFile,
          {
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            apikey: SUPABASE_ANON_KEY,
            'Content-Type': resolvedType,
            'cache-control': 'max-age=31536000'
          },
          onProgress
        );
      } catch (err) {
        const msg = String(err?.message || '').toLowerCase();
        if (attempt > 1 && (msg.includes('already exists') || msg.includes('duplicate') || msg.includes('409'))) {
          return;
        }
        throw err;
      }
    },
    {
      attempts: 3,
      baseDelayMs: 900,
      shouldRetry: (err) => {
        const msg = String(err?.message || '').toLowerCase();
        // No reintentar errores definitivos de permisos o cuota
        return !msg.includes('row-level security') && !msg.includes('403') && !msg.includes('401');
      }
    }
  );

  if (typeof onProgress === 'function') onProgress(1);
  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(cleanPath);
  return {
    path: cleanPath,
    url: data.publicUrl
  };
}

async function fetchAllSupabaseRows(buildQuery, pageSize = 1000, maxPages = 6) {
  const all = [];
  for (let page = 0; page < maxPages; page += 1) {
    const from = page * pageSize;
    const to = from + pageSize - 1;
    const { data, error } = await buildQuery().range(from, to);
    if (error) throw error;
    const batch = data || [];
    all.push(...batch);
    if (batch.length < pageSize) break;
  }
  return all;
}

let rpcAlbumUnavailableUntil = 0;

function isMissingRpcError(err) {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '').toLowerCase();
  return (
    code === 'PGRST202' ||
    code === '42883' ||
    msg.includes('could not find the function') ||
    msg.includes('does not exist')
  );
}

async function fetchAlbumStateViaRestFallback(guestToken = '', includeHidden = false) {
  const [photosData, likesList, commentsList] = await Promise.all([
    fetchAllSupabaseRows(() => {
      let q = supabase
        .from('fiesta_photos')
        .select('*')
        .order('created_at', { ascending: false });
      if (!includeHidden) {
        q = q.eq('status', 'visible');
      }
      return q;
    }, 1000, 4),
    fetchAllSupabaseRows(() => supabase.from('fiesta_likes').select('photo_id, guest_token'), 1000, 15),
    fetchAllSupabaseRows(() => supabase.from('fiesta_comments').select('*').order('created_at', { ascending: true }), 1000, 6)
  ]);

  const likesByPhoto = {};
  const likedByMeMap = {};
  likesList.forEach((l) => {
    likesByPhoto[l.photo_id] = (likesByPhoto[l.photo_id] || 0) + 1;
    if (guestToken && l.guest_token === guestToken) {
      likedByMeMap[l.photo_id] = true;
    }
  });

  const commentsByPhoto = {};
  commentsList.forEach((c) => {
    if (!commentsByPhoto[c.photo_id]) commentsByPhoto[c.photo_id] = [];
    commentsByPhoto[c.photo_id].push(c);
  });

  const enrichedPhotos = (photosData || []).map((p) => {
    const pComments = commentsByPhoto[p.id] || [];
    return {
      ...p,
      likes_count: likesByPhoto[p.id] !== undefined ? likesByPhoto[p.id] : (p.likes_count || 0),
      comments_count: pComments.length,
      liked_by_me: Boolean(likedByMeMap[p.id]),
      comments: pComments
    };
  });

  const mesasSet = new Set();
  enrichedPhotos.forEach((p) => {
    if (p && p.mesa_name && p.status === 'visible') mesasSet.add(p.mesa_name);
  });

  return {
    photos: enrichedPhotos,
    mesas: Array.from(mesasSet)
  };
}

/**
 * Obtiene todas las fotos, likes y comentarios activos en 1 sola llamada RPC (`get_fiesta_album_state`).
 * Si el SQL aún no se ha aplicado en Supabase, cae de forma transparente al respaldo REST sin interrumpir el evento.
 */
export async function fetchAlbumState(guestToken = '', includeHidden = false) {
  if (!IS_SUPABASE_CONFIGURED) {
    if (import.meta.env.PROD) {
      return { photos: [], mesas: [] };
    }
    const qs = new URLSearchParams({
      guestToken: guestToken || '',
      includeHidden: includeHidden ? '1' : '0'
    });
    const res = await fetch(`/api/local/state?${qs.toString()}`);
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Error leyendo álbum local');
    return {
      photos: json.photos || [],
      mesas: json.mesas || []
    };
  }

  if (Date.now() >= rpcAlbumUnavailableUntil) {
    try {
      const rpcData = await withRetry(
        async () => {
          const { data, error } = await supabase.rpc('get_fiesta_album_state', {
            p_guest_token: guestToken || '',
            p_include_hidden: Boolean(includeHidden)
          });
          if (error) throw error;
          return data;
        },
        {
          attempts: 2,
          baseDelayMs: 500,
          shouldRetry: (err) => !isMissingRpcError(err)
        }
      );

      if (rpcData && typeof rpcData === 'object' && Array.isArray(rpcData.photos)) {
        return {
          photos: rpcData.photos,
          mesas: Array.isArray(rpcData.mesas) ? rpcData.mesas : []
        };
      }
    } catch (err) {
      if (isMissingRpcError(err)) {
        rpcAlbumUnavailableUntil = Date.now() + 30000;
      } else {
        throw err;
      }
    }
  }

  return fetchAlbumStateViaRestFallback(guestToken, includeHidden);
}

/**
 * Registra o actualiza el Nombre y el Nombre de la Mesa del invitado.
 */
export async function upsertGuestIdentity({ guestToken, displayName, mesaName }) {
  const cleanMesa = String(mesaName || '').trim().slice(0, 60);
  const cleanDisplay = String(displayName || cleanMesa).trim().slice(0, 60);

  if (!IS_SUPABASE_CONFIGURED) {
    const res = await fetch('/api/local/guest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        guest_token: guestToken,
        display_name: cleanDisplay,
        mesa_name: cleanMesa
      })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'No se pudo guardar tu mesa');
    return json.guest;
  }

  const payload = {
    guest_token: guestToken,
    display_name: cleanDisplay,
    mesa_name: cleanMesa,
    updated_at: new Date().toISOString()
  };

  const { error } = await supabase
    .from('fiesta_guests')
    .upsert(payload, { onConflict: 'guest_token' });

  if (error) throw error;

  // Sincronizar nombre/mesa en fotos previas de este mismo invitado
  await supabase
    .from('fiesta_photos')
    .update({
      author_name: payload.display_name,
      mesa_name: payload.mesa_name
    })
    .eq('guest_token', guestToken);

  return payload;
}

/**
 * Sube un lote de fotos conservando el 100% de la calidad y peso originales,
 * reportando progreso continuo de 0 a 100%.
 */
export async function uploadPreparedPhotosBatch({
  items = [],
  guestSession,
  onProgress
}) {
  const totalItems = items.length;
  if (totalItems === 0) return [];

  const uploadedRecords = [];

  for (let i = 0; i < totalItems; i += 1) {
    const item = items[i];
    const basePct = i / totalItems;
    const stepWeight = 1 / totalItems;

    const reportItemProgress = (fraction) => {
      if (typeof onProgress === 'function') {
        const pct = Math.min(99, Math.round((basePct + fraction * stepWeight) * 100));
        onProgress(pct);
      }
    };

    const fileId = generateSafeUuid();
    const origExt = sanitizeExt(item.prepared.originalFile.name, '.jpg');

    let origUploaded = { path: '', url: '' };
    let thumbUploaded = { path: '', url: '' };

    if (!IS_SUPABASE_CONFIGURED) {
      if (import.meta.env.PROD) {
        const missing = [
          !SUPABASE_URL ? 'VITE_SUPABASE_URL' : null,
          !SUPABASE_ANON_KEY ? 'VITE_SUPABASE_ANON_KEY' : null
        ].filter(Boolean);
        throw new Error(
          `Falta configurar ${missing.join(' y ')} en Vercel (Settings → Environment Variables) y hacer un Redeploy.`
        );
      }
      // Subida local directa a disco sin límite de peso
      origUploaded = await uploadBinaryWithProgress(
        '/api/local/upload-file',
        item.prepared.originalFile,
        {
          'Content-Type': item.prepared.mimeType || 'application/octet-stream',
          'x-file-name': encodeURIComponent(`original_${fileId}${origExt}`)
        },
        (frac) => reportItemProgress(frac * 0.85)
      );

      if (item.prepared.thumbBlob) {
        thumbUploaded = await uploadBinaryWithProgress(
          '/api/local/upload-file',
          item.prepared.thumbBlob,
          {
            'Content-Type': item.prepared.thumbBlob.type || 'image/webp',
            'x-file-name': encodeURIComponent(`thumb_${fileId}${item.prepared.thumbExt || '.webp'}`)
          },
          (frac) => reportItemProgress(0.85 + frac * 0.1)
        );
      } else {
        thumbUploaded = origUploaded;
      }

      const metaRes = await fetch('/api/local/photos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guest_token: guestSession.guestToken,
          author_name: guestSession.displayName || 'Invitado',
          mesa_name: guestSession.mesaName || 'Gala 2026',
          caption: item.caption || '',
          original_path: origUploaded.path,
          original_url: origUploaded.url,
          thumb_path: thumbUploaded.path,
          thumb_url: thumbUploaded.url,
          file_size_bytes: item.prepared.fileSizeBytes,
          mime_type: item.prepared.mimeType,
          width: item.prepared.width,
          height: item.prepared.height,
          orientation: item.prepared.orientation,
          taken_at: item.prepared.takenAt,
          max_quota: MAX_PHOTOS_PER_GUEST
        })
      });

      const metaJson = await metaRes.json();
      if (!metaJson.ok) {
        throw new Error(metaJson.error || 'No se pudo registrar la foto.');
      }
      uploadedRecords.push(metaJson.photo);
      reportItemProgress(1);
    } else {
      // Subida directa a Supabase Storage del archivo 100% original intacto
      const origStoragePath = `originals/${fileId}${origExt}`;
      origUploaded = await uploadToSupabaseStorageWithProgress(
        origStoragePath,
        item.prepared.originalFile,
        item.prepared.mimeType || 'image/jpeg',
        (frac) => reportItemProgress(frac * 0.85)
      );

      if (item.prepared.thumbBlob) {
        try {
          const thumbStoragePath = `thumbs/${fileId}${item.prepared.thumbExt || '.webp'}`;
          thumbUploaded = await uploadToSupabaseStorageWithProgress(
            thumbStoragePath,
            item.prepared.thumbBlob,
            item.prepared.thumbBlob.type || 'image/webp',
            (frac) => reportItemProgress(0.85 + frac * 0.1)
          );
        } catch (_thumbErr) {
          // Respaldo automático: si falla la miniatura, usar la imagen principal 2K optimizada sin abortar la publicación
          thumbUploaded = origUploaded;
        }
      } else {
        thumbUploaded = origUploaded;
      }

      const data = await withRetry(
        async () => {
          const { data: row, error } = await supabase
            .from('fiesta_photos')
            .insert({
              guest_token: guestSession.guestToken,
              author_name: (guestSession.displayName || 'Invitado').slice(0, 60),
              mesa_name: (guestSession.mesaName || 'Gala 2026').slice(0, 60),
              caption: (item.caption || '').trim().slice(0, 200),
              original_path: origUploaded.path,
              original_url: origUploaded.url,
              thumb_path: thumbUploaded.path,
              thumb_url: thumbUploaded.url,
              file_size_bytes: item.prepared.fileSizeBytes,
              mime_type: item.prepared.mimeType,
              width: item.prepared.width,
              height: item.prepared.height,
              orientation: item.prepared.orientation,
              taken_at: item.prepared.takenAt
            })
            .select()
            .single();

          if (error) {
            throw new Error(error.message || 'No se pudo guardar la foto en el álbum.');
          }
          return row;
        },
        {
          attempts: 3,
          baseDelayMs: 700,
          shouldRetry: (err) => {
            const msg = String(err?.message || '').toLowerCase();
            return !msg.includes('límite de 10') && !msg.includes('row-level security');
          }
        }
      );
      uploadedRecords.push(data);
      reportItemProgress(1);
    }
  }

  if (typeof onProgress === 'function') {
    onProgress(100);
  }
  return uploadedRecords;
}

export async function togglePhotoLike({ photoId, guestToken, currentlyLiked }) {
  if (!IS_SUPABASE_CONFIGURED) {
    const res = await fetch('/api/local/toggle-like', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photo_id: photoId, guest_token: guestToken })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Error en like');
    return json.liked;
  }

  if (currentlyLiked) {
    const { error } = await supabase
      .from('fiesta_likes')
      .delete()
      .eq('photo_id', photoId)
      .eq('guest_token', guestToken);
    if (error) throw error;
    return false;
  }

  const { error } = await supabase
    .from('fiesta_likes')
    .insert({ photo_id: photoId, guest_token: guestToken });
  if (error && error.code !== '23505') throw error;
  return true;
}

export async function addPhotoComment({ photoId, guestSession, body }) {
  const cleanBody = String(body || '').trim().slice(0, 200);
  if (!cleanBody) throw new Error('Escribe un comentario.');

  if (!IS_SUPABASE_CONFIGURED) {
    const res = await fetch('/api/local/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        photo_id: photoId,
        guest_token: guestSession.guestToken,
        author_name: guestSession.displayName || 'Invitado',
        mesa_name: guestSession.mesaName || '',
        body: cleanBody
      })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Error comentando');
    return json.comment;
  }

  const { data, error } = await supabase
    .from('fiesta_comments')
    .insert({
      photo_id: photoId,
      guest_token: guestSession.guestToken,
      author_name: guestSession.displayName || 'Invitado',
      mesa_name: guestSession.mesaName || '',
      body: cleanBody
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteOwnPhoto({ photo, guestToken }) {
  if (!IS_SUPABASE_CONFIGURED) {
    const res = await fetch('/api/local/delete-own-photo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photo_id: photo.id, guest_token: guestToken })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'No se pudo eliminar la foto');
    return true;
  }

  const { data, error } = await supabase.rpc('delete_own_fiesta_photo', {
    p_photo_id: photo.id,
    p_guest_token: guestToken
  });
  if (error) throw error;
  if (!data) throw new Error('Solo el autor puede eliminar esta foto.');

  const pathsToRemove = [photo.original_path, photo.thumb_path].filter(Boolean);
  if (pathsToRemove.length > 0) {
    await supabase.storage.from(BUCKET_NAME).remove(pathsToRemove);
  }
  return true;
}

export async function adminModeratePhoto({ photo, action }) {
  if (!IS_SUPABASE_CONFIGURED) {
    const res = await fetch('/api/local/admin-moderate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photo_id: photo.id, action })
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Error moderando');
    return true;
  }

  if (action === 'delete') {
    const { error } = await supabase.from('fiesta_photos').delete().eq('id', photo.id);
    if (error) throw error;
    const pathsToRemove = [photo.original_path, photo.thumb_path].filter(Boolean);
    if (pathsToRemove.length > 0) {
      await supabase.storage.from(BUCKET_NAME).remove(pathsToRemove);
    }
    return true;
  }

  const nextStatus = action === 'hide' ? 'hidden' : 'visible';
  const { error } = await supabase
    .from('fiesta_photos')
    .update({ status: nextStatus })
    .eq('id', photo.id);
  if (error) throw error;
  return true;
}

/**
 * Suscripción en tiempo real con blindaje anti-estampida para 150+ invitados:
 * - Desfase aleatorio (jitter entre 2.0s y 4.2s) para distribuir consultas y no golpear Postgres a la vez.
 * - Pausa automática si la pantalla está bloqueada o en segundo plano.
 * - Respaldo periódico escalonado (24s–34s) si algún teléfono pierde WebSocket al cambiar entre Wi-Fi y 4G.
 */
export function subscribeToAlbumChanges(onChange) {
  if (!IS_SUPABASE_CONFIGURED) {
    const interval = setInterval(() => {
      if (typeof onChange === 'function' && !document.hidden) onChange();
    }, 4000);
    return () => clearInterval(interval);
  }

  let debounceTimer = null;
  const triggerDebounced = () => {
    if (document.hidden || typeof onChange !== 'function') return;
    if (debounceTimer) return; // Evita resetear infinitamente durante ráfagas largas y agrupa toda la ventana
    const jitterMs = 2000 + Math.floor(Math.random() * 2200);
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      if (!document.hidden) {
        onChange();
      }
    }, jitterMs);
  };

  const channelName = `fiesta-solcan-live-${generateSafeUuid().slice(0, 8)}`;
  const channel = supabase
    .channel(channelName)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'fiesta_photos' }, triggerDebounced)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'fiesta_likes' }, triggerDebounced)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'fiesta_comments' }, triggerDebounced)
    .subscribe();

  // Respaldo silencioso escalonado (24s–34s) para que los dispositivos no consulten sincronizados
  const pollIntervalMs = 24000 + Math.floor(Math.random() * 10000);
  const fallbackPoll = setInterval(() => {
    if (!document.hidden && typeof onChange === 'function') {
      onChange();
    }
  }, pollIntervalMs);

  let wakeTimer = null;
  const onVisibility = () => {
    if (!document.hidden && typeof onChange === 'function') {
      if (wakeTimer) clearTimeout(wakeTimer);
      const wakeJitter = 300 + Math.floor(Math.random() * 900);
      wakeTimer = setTimeout(() => {
        wakeTimer = null;
        if (!document.hidden) onChange();
      }, wakeJitter);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    if (wakeTimer) clearTimeout(wakeTimer);
    clearInterval(fallbackPoll);
    document.removeEventListener('visibilitychange', onVisibility);
    supabase.removeChannel(channel);
  };
}
