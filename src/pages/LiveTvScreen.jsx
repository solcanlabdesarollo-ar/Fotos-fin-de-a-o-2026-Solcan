import React, { useState, useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft, Heart, Pause, Play } from 'lucide-react';
import { fetchAlbumState, subscribeToAlbumChanges } from '../lib/storageEngine.js';
import { formatTimeShort } from '../lib/momentCluster.js';

export default function LiveTvScreen({ onNavigate }) {
  const [photos, setPhotos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const albumUrl = window.location.origin;

  useEffect(() => {
    QRCode.toDataURL(albumUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#5E070C', light: '#FFFFFF' }
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [albumUrl]);

  const loadPhotos = useCallback(async () => {
    try {
      const data = await fetchAlbumState('', false);
      setPhotos(data.photos || []);
    } catch (_err) {
      // Continuar
    }
  }, []);

  useEffect(() => {
    loadPhotos();
    const unsub = subscribeToAlbumChanges(loadPhotos);
    return () => unsub();
  }, [loadPhotos]);

  useEffect(() => {
    if (paused || photos.length <= 1) return undefined;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % photos.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused, photos.length]);

  const mainPhoto = photos.length > 0 ? photos[currentIndex % photos.length] : null;
  const sidePhoto1 = photos.length > 1 ? photos[(currentIndex + 1) % photos.length] : null;
  const sidePhoto2 = photos.length > 2 ? photos[(currentIndex + 2) % photos.length] : null;

  return (
    <div
      className="min-h-screen text-white flex flex-col justify-between p-4 sm:p-8"
      style={{
        background: 'radial-gradient(circle at top, #9B131B 0%, #52060B 72%, #2B0305 100%)'
      }}
    >
      {/* Barra superior */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4A843]/35 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Álbum</span>
          </button>
          <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#1E3F20] text-amber-200 border border-[#D4A843]">
            ● MURAL EN VIVO
          </span>
          <h1 className="font-script italic text-2xl sm:text-4xl font-bold text-amber-100">
            Fiesta de Fin de Año · Solcan Lab
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-full bg-black/35 text-amber-200 border border-[#D4A843]/40">
            📸 {photos.length} {photos.length === 1 ? 'recuerdo compartido' : 'recuerdos compartidos'}
          </span>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
            title={paused ? 'Reanudar' : 'Pausar'}
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Escenario Central */}
      {!mainPhoto ? (
        <div className="my-auto text-center space-y-5 max-w-lg mx-auto bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-[#D4A843]/40">
          <h2 className="font-script italic text-3xl font-bold text-amber-100">
            ¡Escanea el QR y estrena la pantalla!
          </h2>
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt="QR Álbum Solcan Lab"
              className="w-48 h-48 mx-auto rounded-2xl border-4 border-[#D4A843] shadow-2xl"
            />
          )}
          <p className="text-sm text-amber-100/90">
            Ponle nombre a tu mesa y sube tus mejores fotos en calidad original.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 my-auto py-4 items-center max-w-7xl w-full mx-auto">
          {/* Foto principal en calidad original */}
          <div
            key={mainPhoto.id}
            className="lg:col-span-8 bg-white text-stone-900 rounded-3xl p-4 shadow-2xl animate-pop"
          >
            <div className="bg-stone-950 rounded-2xl overflow-hidden flex items-center justify-center h-[52vh] sm:h-[60vh]">
              <img
                src={mainPhoto.original_url}
                alt={mainPhoto.caption || 'Foto en vivo'}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 px-1">
              <div>
                {mainPhoto.caption && (
                  <p className="font-script italic text-lg sm:text-2xl font-bold text-stone-900">
                    "{mainPhoto.caption}"
                  </p>
                )}
                <p className="text-xs sm:text-sm font-bold text-[#0F256E]">
                  Compartida por{' '}
                  <span className="text-[#8B0D14]">🪑 {mainPhoto.mesa_name}</span> ·{' '}
                  {formatTimeShort(mainPhoto.taken_at || mainPhoto.created_at)}
                </p>
              </div>

              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-extrabold bg-red-50 text-red-700 border border-red-200">
                <Heart className="w-4 h-4 fill-red-600 text-red-600" />
                {mainPhoto.likes_count || 0}
              </span>
            </div>
          </div>

          {/* Columna lateral: fotos recientes + QR permanente */}
          <div className="lg:col-span-4 space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
              {[sidePhoto1, sidePhoto2].filter(Boolean).map((sp) => (
                <div
                  key={sp.id}
                  className="bg-white/95 text-stone-900 rounded-2xl p-2.5 shadow-xl flex items-center gap-3"
                >
                  <img
                    src={sp.thumb_url || sp.original_url}
                    alt={sp.author_name}
                    className="w-20 h-20 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="inline-block text-xs font-bold px-2 py-0.5 rounded-full bg-[#1E3F20] text-amber-200 truncate max-w-full">
                      🪑 {sp.mesa_name}
                    </span>
                    <p className="text-xs text-red-700 font-semibold mt-1.5">
                      ❤️ {sp.likes_count || 0} likes
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white text-stone-900 rounded-2xl p-4 shadow-2xl border-2 border-[#D4A843] flex items-center gap-4">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="Escanea el QR"
                  className="w-24 h-24 rounded-xl shrink-0"
                />
              )}
              <div className="space-y-1">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1E3F20]">
                  🎄 ¡Sube tu perspectiva!
                </p>
                <p className="text-sm font-bold text-[#8B0D14] leading-snug">
                  Escanea el QR en tu mesa y aparece en pantalla
                </p>
                <p className="text-xs text-stone-500 break-all">{albumUrl}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="text-center text-xs text-amber-200/75 pt-2">
        Solcan Lab · Fiesta de Fin de Año 2026
      </div>
    </div>
  );
}
