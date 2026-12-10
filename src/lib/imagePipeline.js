import exifr from 'exifr';

/**
 * Pipeline sin pérdida de calidad:
 * - El archivo original (originalFile) se conserva 100% INTACTO (mismo peso, píxeles y formato originales).
 * - Se extrae la fecha real de captura del EXIF (DateTimeOriginal) para agrupar momentos.
 * - Se genera aparte únicamente una miniatura ligera (720px) para que el muro móvil cargue rápido,
 *   pero al abrir o descargar una foto siempre se entrega el archivo original intacto.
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
    // Algunos formatos o capturas de pantalla no traen EXIF; usamos lastModified
  }

  let width = exifWidth;
  let height = exifHeight;
  let thumbBlob = null;
  let thumbExt = '.webp';
  let previewObjectUrl = URL.createObjectURL(file);

  try {
    const decoded = await loadHtmlImage(previewObjectUrl);
    if (decoded.naturalWidth > 0 && decoded.naturalHeight > 0) {
      width = decoded.naturalWidth;
      height = decoded.naturalHeight;

      const maxThumbSide = 720;
      const scale = Math.min(1, maxThumbSide / Math.max(width, height));
      const targetW = Math.max(1, Math.round(width * scale));
      const targetH = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(decoded, 0, 0, targetW, targetH);
        thumbBlob = await canvasToBlobSafe(canvas, 'image/webp', 0.85);
        if (!thumbBlob || thumbBlob.type !== 'image/webp') {
          thumbBlob = await canvasToBlobSafe(canvas, 'image/jpeg', 0.88);
          thumbExt = '.jpg';
        }
      }
    }
  } catch (_err) {
    // Si es un contenedor HEIC puro en un navegador sin decodificador nativo,
    // subimos el archivo original intacto sin bloquear la subida.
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
    originalFile: file, // 100% calidad original intacta, sin recomprimir ni limitar peso
    thumbBlob,
    thumbExt,
    previewUrl: previewObjectUrl,
    fileSizeBytes: file.size,
    mimeType: file.type || 'image/jpeg',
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
