import React, { useState, useEffect, useCallback, useRef } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft, Heart, Pause, Play, Sparkles, Clock } from 'lucide-react';
import { fetchAlbumState, subscribeToAlbumChanges } from '../lib/storageEngine.js';
import { formatTimeShort } from '../lib/momentCluster.js';
import FireworksBackground from '../components/FireworksBackground.jsx';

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
      color: { dark: '#08006D', light: '#FFFFFF' }
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [albumUrl]);

  const loadingRef = useRef(false);
  const queuedRef = useRef(false);

  const loadPhotos = useCallback(async () => {
    if (loadingRef.current) {
      queuedRef.current = true;
      return;
    }
    loadingRef.current = true;
    try {
      const data = await fetchAlbumState('', false);
      setPhotos(data.photos || []);
    } catch (_err) {
      // Continuar
    } finally {
      loadingRef.current = false;
      if (queuedRef.current) {
        queuedRef.current = false;
        loadPhotos();
      }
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
      <FireworksBackground intensity={1.25} opacity={0.85} />

      {/* Barra superior de cristal biselado */}
      <div className="relative z-10 glass-bevel rounded-2xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 max-w-7xl w-full mx-auto">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="btn-glass-crystal px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Álbum</span>
          </button>
          <span className="logo-chip inline-flex items-center px-3 py-1.5 rounded-full">
            <img src="/solcan-logo.png" alt="Solcan Lab" className="h-6 w-auto" />
          </span>
          <span className="badge-glass-gala inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.16em]">
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
            <span>Mural en Vivo</span>
          </span>
          <h1 className="font-script italic text-2xl sm:text-3xl font-semibold bg-gradient-to-b from-white via-[#DDE4FF] to-[#B79BFF] bg-clip-text text-transparent">
            Fiesta de Fin de Año 2026
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="glass-subpanel text-xs sm:text-sm font-semibold px-3.5 py-1.5 rounded-full text-[#A9E9F3]">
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
        <div className="relative z-10 my-auto text-center space-y-5 max-w-lg mx-auto glass-bevel-gold rounded-3xl p-8 sm:p-10">
          <span className="badge-glass-gala inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.18em]">
            <Sparkles className="w-3.5 h-3.5 text-[#A9E9F3]" />
            <span>Álbum Colaborativo</span>
          </span>
          <h2 className="font-script italic text-3xl font-semibold bg-gradient-to-b from-white via-[#DDE4FF] to-[#B79BFF] bg-clip-text text-transparent">
            Escanea el QR e inaugura la pantalla
          </h2>
          {qrDataUrl && (
            <div className="inline-block p-3.5 rounded-3xl bg-white shadow-2xl ring-2 ring-[#A855F7]/70">
              <img
                src={qrDataUrl}
                alt="QR Álbum Solcan Lab"
                className="w-44 h-44 mx-auto rounded-xl"
              />
            </div>
          )}
          <p className="text-sm text-slate-300">
            Sube tus mejores fotografías de la noche directamente desde tu celular.
          </p>
        </div>
      ) : (
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 my-auto py-6 items-center max-w-7xl w-full mx-auto">
          {/* Fotografía principal en gran marco Polaroid */}
          <div
            key={mainPhoto.id}
            className="lg:col-span-8 polaroid polaroid-enter !p-4 sm:!p-5 !pb-0 sm:!pb-0"
            style={{ '--tilt': '-1.2deg' }}
          >
            <span className="polaroid-tape !w-28 !h-6" aria-hidden="true" />
            <div className="polaroid-photo !bg-[#0B0850] flex items-center justify-center h-[50vh] sm:h-[58vh]">
              <img
                src={mainPhoto.original_url}
                alt={mainPhoto.caption || 'Foto en vivo'}
                decoding="async"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.retried && mainPhoto.thumb_url && img.src !== mainPhoto.thumb_url) {
                    img.dataset.retried = '1';
                    img.src = mainPhoto.thumb_url;
                  }
                }}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 py-4 px-1">
              <div className="space-y-0.5 min-w-0">
                <p className="font-hand text-3xl sm:text-4xl leading-tight text-[#08006D] truncate">
                  {mainPhoto.caption || 'Recuerdo en vivo · Gala Solcan'}
                </p>
                <p className="text-xs sm:text-sm font-semibold text-[#7D7ED6] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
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
            <div className="grid grid-cols-2 lg:grid-cols-2 gap-4 px-1">
              {[sidePhoto1, sidePhoto2].filter(Boolean).map((sp, idx) => (
                <div
                  key={sp.id}
                  className="polaroid polaroid-enter !p-2 !pb-0"
                  style={{ '--tilt': idx === 0 ? '2.5deg' : '-2.5deg', '--delay': `${120 + idx * 90}ms` }}
                >
                  <div className="polaroid-photo aspect-square">
                    <img
                      src={sp.thumb_url || sp.original_url}
                      alt="Siguiente recuerdo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1 px-0.5 py-1.5 text-[11px] font-bold text-[#08006D]/80">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500 shrink-0" />
                      {sp.likes_count || 0}
                    </span>
                    <span className="text-[#7D7ED6]">{formatTimeShort(sp.taken_at || sp.created_at)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="glass-bevel-gold rounded-3xl p-4 flex items-center gap-4">
              {qrDataUrl && (
                <div className="p-2 rounded-2xl bg-white shadow-lg ring-1 ring-[#A855F7]/60 shrink-0">
                  <img
                    src={qrDataUrl}
                    alt="Escanea el QR"
                    className="w-24 h-24 rounded-lg"
                  />
                </div>
              )}
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#A9E9F3]">
                  Comparte tu mirada
                </p>
                <p className="text-sm font-bold text-white leading-snug">
                  Escanea el QR y sube tus fotos al instante
                </p>
                <p className="text-xs text-slate-300/75 break-all">{albumUrl}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="relative z-10 text-center text-xs text-slate-400 tracking-widest uppercase pt-2">
        Solcan Lab · Fiesta de Fin de Año 2026
      </div>
    </div>
  );
}
