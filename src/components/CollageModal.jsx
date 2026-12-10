import React, { useEffect, useState, useRef } from 'react';
import { X, Download, Sparkles } from 'lucide-react';

export default function CollageModal({ photos = [], mesaFilter = 'Todas', onClose }) {
  const canvasRef = useRef(null);
  const [rendering, setRendering] = useState(true);
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function drawPoster() {
      setRendering(true);
      const sourceList = mesaFilter !== 'Todas'
        ? photos.filter((p) => p.mesa_name === mesaFilter)
        : [...photos];

      const topPhotos = [...sourceList]
        .sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0))
        .slice(0, 6);

      const canvas = canvasRef.current || document.createElement('canvas');
      const W = 1080;
      const H = 1520;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Fondo carmesí navideño inspirado en el aviso de Solcan Lab
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#5E070C');
      bgGrad.addColorStop(0.5, '#96121A');
      bgGrad.addColorStop(1, '#5E070C');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Tarjeta blanca central con sombra
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.38)';
      ctx.shadowBlur = 36;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, 72, 72, W - 144, H - 144, 24);
      ctx.fill();
      ctx.restore();

      // Listón rojo esquina superior derecha
      ctx.save();
      ctx.beginPath();
      roundRect(ctx, 72, 72, W - 144, H - 144, 24);
      ctx.clip();
      ctx.translate(W - 155, 155);
      ctx.rotate((38 * Math.PI) / 180);
      ctx.fillStyle = '#C8161D';
      ctx.fillRect(-160, -24, 320, 48);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('2026', 0, 8);
      ctx.restore();

      // Encabezados tipográficos
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1E3F20';
      ctx.font = '800 28px Inter, sans-serif';
      ctx.fillText('R E C U E R D O S', W / 2, 160);

      ctx.fillStyle = '#9E141B';
      ctx.font = 'italic bold 74px Georgia, serif';
      ctx.fillText('Fiesta de Fin de Año', W / 2, 238);

      // Cintillo rojo con bordes dorados
      const bannerW = 680;
      const bannerX = (W - bannerW) / 2;
      ctx.fillStyle = '#8B0D14';
      roundRect(ctx, bannerX, 266, bannerW, 56, 12);
      ctx.fill();
      ctx.fillStyle = '#D4A843';
      ctx.fillRect(bannerX + 8, 266, bannerW - 16, 4);
      ctx.fillRect(bannerX + 8, 318, bannerW - 16, 4);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 24px Inter, sans-serif';
      const subtitle = mesaFilter !== 'Todas'
        ? `Mesa: ${mesaFilter} · Sábado 12 de dic.`
        : 'Sábado 12 de diciembre · Nuestro Equipo';
      ctx.fillText(subtitle, W / 2, 302);

      // Cargar imágenes seleccionadas para el mosaico
      const loadedImages = await Promise.all(
        topPhotos.map((p) => loadImageCrossOrigin(p.original_url || p.thumb_url))
      );

      // Layout dinámico según cantidad de fotos (1 a 6)
      const gridX = 116;
      const gridY = 356;
      const gridW = W - 232;
      const gridH = 920;
      const gap = 16;

      const validItems = topPhotos
        .map((p, idx) => ({ photo: p, img: loadedImages[idx] }))
        .filter((x) => Boolean(x.img));

      const slots = computeCollageSlots(validItems.length, gridX, gridY, gridW, gridH, gap);

      slots.forEach((slot, idx) => {
        const item = validItems[idx];
        if (!item) return;
        drawCoverImage(ctx, item.img, slot.x, slot.y, slot.w, slot.h, 16);

        // Etiqueta de mesa en esquina inferior
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
        const label = `${item.photo.mesa_name} · ♥ ${item.photo.likes_count || 0}`;
        ctx.font = 'bold 20px Inter, sans-serif';
        const textW = Math.min(slot.w - 20, ctx.measureText(label).width + 24);
        roundRect(ctx, slot.x + 10, slot.y + slot.h - 42, textW, 32, 10);
        ctx.fill();
        ctx.fillStyle = '#FFF7DF';
        ctx.textAlign = 'left';
        ctx.fillText(label, slot.x + 22, slot.y + slot.h - 19, textW - 20);
        ctx.restore();
      });

      // Pie institucional Solcan Lab
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8B0D14';
      ctx.font = 'italic bold 32px Georgia, serif';
      ctx.fillText('¡Gracias por ser parte de este gran año!', W / 2, 1340);

      ctx.fillStyle = '#0F256E';
      ctx.font = '800 44px Inter, sans-serif';
      ctx.fillText('Solcan Lab', W / 2, 1404);

      if (!cancelled) {
        setDataUrl(canvas.toDataURL('image/png'));
        setRendering(false);
      }
    }

    drawPoster();
    return () => {
      cancelled = true;
    };
  }, [photos, mesaFilter]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `Postal_Fiesta_Solcan_Lab_${mesaFilter === 'Todas' ? '2026' : mesaFilter}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-pop">
      <div className="bg-white rounded-3xl max-w-lg w-full p-4 sm:p-5 shadow-2xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#8B0D14]" />
            <h3 className="text-base font-extrabold text-stone-900">
              Postal Collage HD · Solcan Lab
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <canvas ref={canvasRef} className="hidden" />

        <div className="bg-stone-100 rounded-2xl p-2 flex items-center justify-center min-h-[320px]">
          {rendering ? (
            <p className="text-xs font-bold text-[#8B0D14] animate-pulse">
              Armando postal navideña en alta definición...
            </p>
          ) : (
            <img
              src={dataUrl}
              alt="Postal Collage Solcan Lab"
              className="max-h-[62vh] w-auto rounded-xl shadow-md"
            />
          )}
        </div>

        <button
          type="button"
          disabled={rendering || !dataUrl}
          onClick={handleDownload}
          className="w-full py-3.5 rounded-2xl text-sm font-extrabold text-white shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
          style={{
            background: 'linear-gradient(90deg, #8B0D14, #C8161D)',
            borderBottom: '3px solid #D4A843'
          }}
        >
          <Download className="w-4 h-4" />
          <span>Descargar Postal HD para WhatsApp</span>
        </button>
      </div>
    </div>
  );
}

function loadImageCrossOrigin(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCoverImage(ctx, img, x, y, w, h, radius) {
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > boxRatio) {
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

function computeCollageSlots(count, x, y, w, h, gap) {
  if (count <= 1) {
    return [{ x, y, w, h }];
  }
  if (count === 2) {
    const halfH = (h - gap) / 2;
    return [
      { x, y, w, h: halfH },
      { x, y: y + halfH + gap, w, h: halfH }
    ];
  }
  if (count === 3) {
    const topH = Math.round(h * 0.56);
    const botH = h - topH - gap;
    const halfW = (w - gap) / 2;
    return [
      { x, y, w, h: topH },
      { x, y: y + topH + gap, w: halfW, h: botH },
      { x: x + halfW + gap, y: y + topH + gap, w: halfW, h: botH }
    ];
  }
  if (count === 4) {
    const halfW = (w - gap) / 2;
    const halfH = (h - gap) / 2;
    return [
      { x, y, w: halfW, h: halfH },
      { x: x + halfW + gap, y, w: halfW, h: halfH },
      { x, y: y + halfH + gap, w: halfW, h: halfH },
      { x: x + halfW + gap, y: y + halfH + gap, w: halfW, h: halfH }
    ];
  }
  const topH = Math.round(h * 0.54);
  const botH = h - topH - gap;
  const col3W = (w - gap * 2) / 3;
  if (count === 5) {
    const halfW = (w - gap) / 2;
    return [
      { x, y, w: halfW, h: topH },
      { x: x + halfW + gap, y, w: halfW, h: topH },
      { x, y: y + topH + gap, w: col3W, h: botH },
      { x: x + col3W + gap, y: y + topH + gap, w: col3W, h: botH },
      { x: x + (col3W + gap) * 2, y: y + topH + gap, w: col3W, h: botH }
    ];
  }
  return [
    { x, y, w: col3W * 2 + gap, h: topH },
    { x: x + col3W * 2 + gap * 2, y, w: col3W, h: topH },
    { x, y: y + topH + gap, w: col3W, h: botH },
    { x: x + col3W + gap, y: y + topH + gap, w: col3W, h: botH },
    { x: x + (col3W + gap) * 2, y: y + topH + gap, w: col3W, h: (botH - gap) / 2 },
    {
      x: x + (col3W + gap) * 2,
      y: y + topH + gap + (botH - gap) / 2 + gap,
      w: col3W,
      h: (botH - gap) / 2
    }
  ];
}
