import exifr from 'exifr';

const MAX_HD_SIDE = 2048;
const MAX_THUMB_SIDE = 640;

/**
 * Pipeline de Optimización Inteligente en Alta Definición (2K HD):
 * - Extrae la fecha real de captura del EXIF antes de procesar.
 * - Optimiza fotos pesadas de cámara (3–8 MB) a 2048px 2K de alta nitidez (~300–480 KB),
 *   multiplicando x6–x8 la capacidad de Supabase Storage (cerca de 2,000 fotos por GB)
 *   y acelerando la subida en red móvil durante el evento.
 * - Si la imagen original ya es más ligera que la versión optimizada (o el navegador no puede
 *   decodificar un contenedor especial), conserva el archivo original sin fallar.
 * - Genera además una miniatura WebP ligera (640px, ~55 KB) para el collage Polaroid.
 */
export async function preparePhotoWithoutQualityLoss(file) {
  let takenAtDate = new Date(file.lastModified || Date.now());
  let exifWidth = 0;
  let exifHeight = 0;

  try {
    const exif = await exifr.parse(file, {
      pick: ['DateTimeOriginal', 'CreateDate', 'ExifImageWidth', 'ExifImageHeight', 'ImageWidth', 'ImageHeight']
    });
    if (exif) {
      const candidateDate = exif.DateTimeOriginal || exif.CreateDate;
      if (candidateDate instanceof Date && !Number.isNaN(candidateDate.getTime())) {
        takenAtDate = candidateDate;
      }
      exifWidth = Number(exif.ExifImageWidth || exif.ImageWidth) || 0;
      exifHeight = Number(exif.ExifImageHeight || exif.ImageHeight) || 0;
    }
  } catch (_err) {
    // Algunos formatos no incluyen cabecera EXIF; usamos lastModified
  }

  let finalUploadFile = file;
  let finalMimeType = file.type || 'image/jpeg';
  let width = exifWidth;
  let height = exifHeight;
  let thumbBlob = null;
  let thumbExt = '.webp';
  const rawObjectUrl = URL.createObjectURL(file);
  let previewObjectUrl = rawObjectUrl;

  try {
    const decoded = await loadHtmlImage(rawObjectUrl);
    const natW = decoded.naturalWidth;
    const natH = decoded.naturalHeight;

    if (natW > 0 && natH > 0) {
      // 1. Versión principal 2K HD (máx. 2048px por lado, alta nitidez)
      const hdScale = Math.min(1, MAX_HD_SIDE / Math.max(natW, natH));
      const hdW = Math.max(1, Math.round(natW * hdScale));
      const hdH = Math.max(1, Math.round(natH * hdScale));

      const hdCanvas = document.createElement('canvas');
      hdCanvas.width = hdW;
      hdCanvas.height = hdH;
      const hdCtx = hdCanvas.getContext('2d');

      if (hdCtx) {
        hdCtx.imageSmoothingEnabled = true;
        hdCtx.imageSmoothingQuality = 'high';
        hdCtx.drawImage(decoded, 0, 0, hdW, hdH);

        let hdBlob = await canvasToBlobSafe(hdCanvas, 'image/webp', 0.86);
        let hdExt = '.webp';
        if (!hdBlob || hdBlob.type !== 'image/webp') {
          hdBlob = await canvasToBlobSafe(hdCanvas, 'image/jpeg', 0.88);
          hdExt = '.jpg';
        }
        // Liberar memoria GPU inmediatamente (clave en iPhone y Android de gama media)
        hdCanvas.width = 0;
        hdCanvas.height = 0;

        if (hdBlob && hdBlob.size > 0 && hdBlob.size < file.size) {
          const baseName = String(file.name || 'captura').replace(/\.[a-zA-Z0-9]{2,5}$/, '');
          finalUploadFile = new File([hdBlob], `${baseName}${hdExt}`, {
            type: hdBlob.type || (hdExt === '.webp' ? 'image/webp' : 'image/jpeg'),
            lastModified: takenAtDate.getTime()
          });
          finalMimeType = finalUploadFile.type;
          width = hdW;
          height = hdH;
          URL.revokeObjectURL(rawObjectUrl);
          previewObjectUrl = URL.createObjectURL(finalUploadFile);
        } else {
          width = natW;
          height = natH;
        }
      }

      // 2. Miniatura ligera para el collage Polaroid (máx. 640px)
      const thumbScale = Math.min(1, MAX_THUMB_SIDE / Math.max(natW, natH));
      const targetW = Math.max(1, Math.round(natW * thumbScale));
      const targetH = Math.max(1, Math.round(natH * thumbScale));

      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = targetW;
      thumbCanvas.height = targetH;
      const thumbCtx = thumbCanvas.getContext('2d');
      if (thumbCtx) {
        thumbCtx.imageSmoothingEnabled = true;
        thumbCtx.imageSmoothingQuality = 'high';
        thumbCtx.drawImage(decoded, 0, 0, targetW, targetH);
        thumbBlob = await canvasToBlobSafe(thumbCanvas, 'image/webp', 0.8);
        if (!thumbBlob || thumbBlob.type !== 'image/webp') {
          thumbBlob = await canvasToBlobSafe(thumbCanvas, 'image/jpeg', 0.84);
          thumbExt = '.jpg';
        }
        thumbCanvas.width = 0;
        thumbCanvas.height = 0;
      }
    }
  } catch (_err) {
    // Fallback seguro: si el navegador no decodifica el contenedor, envía el original
    thumbBlob = null;
  }

  let orientation = 'portrait';
  if (width > 0 && height > 0) {
    if (Math.abs(width - height) / Math.max(width, height) < 0.08) {
      orientation = 'square';
    } else if (width > height) {
      orientation = 'landscape';
    } else {
      orientation = 'portrait';
    }
  }

  return {
    originalFile: finalUploadFile,
    thumbBlob,
    thumbExt,
    previewUrl: previewObjectUrl,
    fileSizeBytes: finalUploadFile.size,
    mimeType: finalMimeType,
    width,
    height,
    orientation,
    takenAt: takenAtDate.toISOString()
  };
}

function loadHtmlImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function canvasToBlobSafe(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => resolve(blob || null),
      mimeType,
      quality
    );
  });
}

export function formatFileSize(bytes = 0) {
  const num = Number(bytes) || 0;
  if (num <= 0) return '';
  if (num < 1024 * 1024) {
    return `${Math.round(num / 1024)} KB`;
  }
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}
