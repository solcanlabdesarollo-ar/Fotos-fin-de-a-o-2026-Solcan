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

      // Escenario nocturno de gala: obsidiana + rubí profundo + halo champagne
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#16070C');
      bgGrad.addColorStop(0.45, '#2A0911');
      bgGrad.addColorStop(1, '#0C0407');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      const glowRuby = ctx.createRadialGradient(220, 180, 20, 220, 180, 560);
      glowRuby.addColorStop(0, 'rgba(200, 22, 29, 0.42)');
      glowRuby.addColorStop(1, 'rgba(200, 22, 29, 0)');
      ctx.fillStyle = glowRuby;
      ctx.fillRect(0, 0, W, H);

      const glowGold = ctx.createRadialGradient(W - 180, 260, 20, W - 180, 260, 520);
      glowGold.addColorStop(0, 'rgba(212, 168, 67, 0.25)');
      glowGold.addColorStop(1, 'rgba(212, 168, 67, 0)');
      ctx.fillStyle = glowGold;
      ctx.fillRect(0, 0, W, H);

      // Placa central de cristal ahumado con bisel exterior e interior champagne
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 46;
      ctx.shadowOffsetY = 18;
      const glassCardGrad = ctx.createLinearGradient(64, 64, W - 64, H - 64);
      glassCardGrad.addColorStop(0, 'rgba(255, 255, 255, 0.13)');
      glassCardGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
      glassCardGrad.addColorStop(1, 'rgba(212, 168, 67, 0.09)');
      ctx.fillStyle = glassCardGrad;
      roundRect(ctx, 64, 64, W - 128, H - 128, 34);
      ctx.fill();
      ctx.restore();

      // Reflejo glossy diagonal superior de la placa de cristal
      ctx.save();
      roundRect(ctx, 64, 64, W - 128, H - 128, 34);
      ctx.clip();
      const sheenGrad = ctx.createLinearGradient(64, 64, 64, 520);
      sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
      sheenGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.03)');
      sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(64, 64, W - 128, 420);
      ctx.restore();

      // Bisel exterior especular de la placa
      const borderGrad = ctx.createLinearGradient(64, 64, W - 64, H - 64);
      borderGrad.addColorStop(0, 'rgba(255, 248, 226, 0.75)');
      borderGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.18)');
      borderGrad.addColorStop(1, 'rgba(212, 168, 67, 0.5)');
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 2.5;
      roundRect(ctx, 64, 64, W - 128, H - 128, 34);
      ctx.stroke();

      // Filete interior fino dorado
      ctx.strokeStyle = 'rgba(212, 168, 67, 0.24)';
      ctx.lineWidth = 1.2;
      roundRect(ctx, 82, 82, W - 164, H - 164, 24);
      ctx.stroke();

      // Encabezados tipográficos de gala
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8E8B8';
      ctx.font = '700 23px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillText('S O L C A N   L A B   ·   R E C U E R D O S   2 0 2 6', W / 2, 152);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'italic 600 72px "Playfair Display", Georgia, serif';
      ctx.fillText('Fiesta de Fin de Año', W / 2, 232);

      // Cápsula de cristal rubí con bisel dorado
      const bannerW = 680;
      const bannerX = (W - bannerW) / 2;
      const pillGrad = ctx.createLinearGradient(bannerX, 262, bannerX, 318);
      pillGrad.addColorStop(0, '#C8161D');
      pillGrad.addColorStop(1, '#7A0B11');
      ctx.fillStyle = pillGrad;
      roundRect(ctx, bannerX, 262, bannerW, 54, 27);
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 232, 184, 0.65)';
      ctx.lineWidth = 1.8;
      roundRect(ctx, bannerX, 262, bannerW, 54, 27);
      ctx.stroke();

      ctx.fillStyle = '#FFF9EC';
      ctx.font = '700 23px "Plus Jakarta Sans", Inter, sans-serif';
      const subtitle = mesaFilter !== 'Todas'
        ? `Mesa: ${mesaFilter}  ·  Sábado 12 de diciembre`
        : 'Sábado 12 de diciembre  ·  Nuestro Equipo';
      ctx.fillText(subtitle, W / 2, 297);

      // Cargar imágenes seleccionadas para el mosaico
      const loadedImages = await Promise.all(
        topPhotos.map((p) => loadImageCrossOrigin(p.original_url || p.thumb_url))
      );

      const gridX = 112;
      const gridY = 352;
      const gridW = W - 224;
      const gridH = 924;
      const gap = 18;

      const validItems = topPhotos
        .map((p, idx) => ({ photo: p, img: loadedImages[idx] }))
        .filter((x) => Boolean(x.img));

      const slots = computeCollageSlots(validItems.length, gridX, gridY, gridW, gridH, gap);

      slots.forEach((slot, idx) => {
        const item = validItems[idx];
        if (!item) return;
        drawCoverImage(ctx, item.img, slot.x, slot.y, slot.w, slot.h, 20);

        // Bisel de cristal sobre cada foto
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 1.6;
        roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 20);
        ctx.stroke();

        // Píldora esmerilada con mesa y likes
        ctx.fillStyle = 'rgba(10, 5, 8, 0.68)';
        const label = `${item.photo.mesa_name} · ♥ ${item.photo.likes_count || 0}`;
        ctx.font = '700 19px "Plus Jakarta Sans", Inter, sans-serif';
        const textW = Math.min(slot.w - 24, ctx.measureText(label).width + 28);
        roundRect(ctx, slot.x + 12, slot.y + slot.h - 44, textW, 32, 16);
        ctx.fill();
        ctx.strokeStyle = 'rgba(248, 232, 184, 0.45)';
        ctx.lineWidth = 1;
        roundRect(ctx, slot.x + 12, slot.y + slot.h - 44, textW, 32, 16);
        ctx.stroke();

        ctx.fillStyle = '#FDF2D6';
        ctx.textAlign = 'left';
        ctx.fillText(label, slot.x + 26, slot.y + slot.h - 21, textW - 24);
        ctx.restore();
      });

      // Pie institucional Solcan Lab
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8E8B8';
      ctx.font = 'italic 500 31px "Playfair Display", Georgia, serif';
      ctx.fillText('Gracias por hacer brillar este gran año', W / 2, 1344);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 42px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillText('SOLCAN LAB', W / 2, 1404);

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
    <div className="fixed inset-0 z-50 bg-[#060204]/85 backdrop-blur-2xl flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-pop">
      <div className="glass-bevel-gold rounded-3xl max-w-lg w-full p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#F8E8B8]" />
            <h3 className="text-sm sm:text-base font-bold text-white tracking-wide">
              Postal Collage HD · Solcan Lab
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-glass-crystal w-8 h-8 rounded-full flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <canvas ref={canvasRef} className="hidden" />

        <div className="glass-subpanel rounded-2xl p-2.5 flex items-center justify-center min-h-[320px]">
          {rendering ? (
            <p className="text-xs font-semibold text-[#F8E8B8] animate-pulse">
              Componiendo postal de gala en alta definición...
            </p>
          ) : (
            <img
              src={dataUrl}
              alt="Postal Collage Solcan Lab"
              className="max-h-[62vh] w-auto rounded-xl shadow-2xl ring-1 ring-white/20"
            />
          )}
        </div>

        <button
          type="button"
          disabled={rendering || !dataUrl}
          onClick={handleDownload}
          className="btn-glass-crimson w-full py-3.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>Descargar Postal HD para compartir</span>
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
