import React, { useState, useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft, Heart, Pause, Play, Sparkles, Clock } from 'lucide-react';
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
      width: 240,
      margin: 1,
      color: { dark: '#240509', light: '#FFFFFF' }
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
    <div className="gala-shell min-h-screen text-white flex flex-col justify-between p-4 sm:p-7">
      {/* Barra superior de cristal biselado */}
      <div className="glass-bevel rounded-2xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 max-w-7xl w-full mx-auto">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="btn-glass-crystal px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Álbum</span>
          </button>
          <span className="badge-glass-gala inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.16em]">
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
            <span>Mural en Vivo</span>
          </span>
          <h1 className="font-script italic text-2xl sm:text-3xl font-semibold bg-gradient-to-b from-white via-[#FDF3DC] to-[#DFB960] bg-clip-text text-transparent">
            Fiesta de Fin de Año · Solcan Lab
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="glass-subpanel text-xs sm:text-sm font-semibold px-3.5 py-1.5 rounded-full text-[#F8E8B8]">
            {photos.length} {photos.length === 1 ? 'recuerdo compartido' : 'recuerdos compartidos'}
          </span>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="btn-glass-crystal p-2.5 rounded-full"
            title={paused ? 'Reanudar' : 'Pausar'}
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Escenario Central */}
      {!mainPhoto ? (
        <div className="my-auto text-center space-y-5 max-w-lg mx-auto glass-bevel-gold rounded-3xl p-8 sm:p-10">
          <span className="badge-glass-gala inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.18em]">
            <Sparkles className="w-3.5 h-3.5 text-[#F8E8B8]" />
            <span>Álbum Colaborativo</span>
          </span>
          <h2 className="font-script italic text-3xl font-semibold bg-gradient-to-b from-white via-[#FDF3DC] to-[#DFB960] bg-clip-text text-transparent">
            Escanea el QR e inaugura la pantalla
          </h2>
          {qrDataUrl && (
            <div className="inline-block p-3.5 rounded-3xl bg-white shadow-2xl ring-2 ring-[#D4A843]/70">
              <img
                src={qrDataUrl}
                alt="QR Álbum Solcan Lab"
                className="w-44 h-44 mx-auto rounded-xl"
              />
            </div>
          )}
          <p className="text-sm text-stone-300">
            Sube tus mejores fotografías en resolución original directamente desde tu celular.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 my-auto py-4 items-center max-w-7xl w-full mx-auto">
          {/* Fotografía principal en vitrina de cristal biselado dorado */}
          <div
            key={mainPhoto.id}
            className="lg:col-span-8 glass-bevel-gold rounded-3xl p-4 sm:p-5 animate-pop"
          >
            <div className="bg-[#060204]/85 rounded-2xl ring-1 ring-white/15 overflow-hidden flex items-center justify-center h-[52vh] sm:h-[60vh]">
              <img
                src={mainPhoto.original_url}
                alt={mainPhoto.caption || 'Foto en vivo'}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 px-1">
              <div className="space-y-0.5">
                {mainPhoto.caption ? (
                  <p className="font-script italic text-xl sm:text-2xl font-semibold text-white">
                    "{mainPhoto.caption}"
                  </p>
                ) : (
                  <p className="font-script italic text-lg sm:text-xl font-semibold text-[#F8E8B8]">
                    Recuerdo en Vivo · Gala Solcan Lab
                  </p>
                )}
                <p className="text-xs sm:text-sm font-semibold text-stone-300 inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#F8E8B8]" />
                  <span>{formatTimeShort(mainPhoto.taken_at || mainPhoto.created_at)}</span>
                </p>
              </div>

              <span className="btn-glass-crimson inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-bold">
                <Heart className="w-4 h-4 fill-white text-white" />
                <span>{mainPhoto.likes_count || 0}</span>
              </span>
            </div>
          </div>

          {/* Columna lateral: vista previa en cristal + QR permanente */}
          <div className="lg:col-span-4 space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
              {[sidePhoto1, sidePhoto2].filter(Boolean).map((sp) => (
                <div
                  key={sp.id}
                  className="glass-bevel rounded-2xl p-3 flex items-center gap-3.5"
                >
                  <div className="photo-bevel-frame w-20 h-20 !rounded-xl shrink-0">
                    <img
                      src={sp.thumb_url || sp.original_url}
                      alt="Siguiente recuerdo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <span className="badge-glass-gala inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                      <Clock className="w-3 h-3 text-[#F8E8B8] shrink-0" />
                      <span>{formatTimeShort(sp.taken_at || sp.created_at)}</span>
                    </span>
                    <p className="text-xs text-rose-200 font-semibold flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400 shrink-0" />
                      <span>{sp.likes_count || 0} likes</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="glass-bevel-gold rounded-3xl p-4 flex items-center gap-4">
              {qrDataUrl && (
                <div className="p-2 rounded-2xl bg-white shadow-lg ring-1 ring-[#D4A843]/60 shrink-0">
                  <img
                    src={qrDataUrl}
                    alt="Escanea el QR"
                    className="w-24 h-24 rounded-lg"
                  />
                </div>
              )}
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F8E8B8]">
                  Comparte tu mirada
                </p>
                <p className="text-sm font-bold text-white leading-snug">
                  Escanea el QR y sube tus fotos al instante
                </p>
                <p className="text-xs text-stone-300/75 break-all">{albumUrl}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="text-center text-xs text-stone-400 tracking-widest uppercase pt-2">
        Solcan Lab · Fiesta de Fin de Año 2026
      </div>
    </div>
  );
}
