import React, { useState, useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Printer,
  Trophy,
  Eye,
  EyeOff,
  Trash2,
  Tv,
  QrCode,
  ShieldCheck,
  Sparkles,
  Lock,
  Clock,
  Heart
} from 'lucide-react';
import {
  fetchAlbumState,
  adminModeratePhoto,
  ADMIN_PIN,
  IS_SUPABASE_CONFIGURED
} from '../lib/storageEngine.js';
import { formatFileSize } from '../lib/imagePipeline.js';
import { formatTimeShort } from '../lib/momentCluster.js';
import CollageModal from '../components/CollageModal.jsx';

const ADMIN_AUTH_KEY = 'solcan_fiesta_admin_unlocked';

export default function AdminPanel({ onNavigate }) {
  const [unlocked, setUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem(ADMIN_AUTH_KEY) === '1';
    } catch (_err) {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [tab, setTab] = useState('qr'); // 'qr' | 'moderation'
  const [targetUrl, setTargetUrl] = useState(() => window.location.origin);
  const [copiesCount, setCopiesCount] = useState(4);
  const [qrSvgUrl, setQrSvgUrl] = useState('');

  const [photos, setPhotos] = useState([]);
  const [showCollage, setShowCollage] = useState(false);

  useEffect(() => {
    const cleanUrl = targetUrl.trim() || window.location.origin;
    QRCode.toDataURL(cleanUrl, {
      width: 420,
      margin: 1,
      color: { dark: '#08006D', light: '#FFFFFF' }
    })
      .then(setQrSvgUrl)
      .catch(() => {});
  }, [targetUrl]);

  const loadAll = useCallback(async () => {
    if (!unlocked) return;
    try {
      const data = await fetchAlbumState('', true);
      setPhotos(data.photos || []);
    } catch (_err) {
      // Silencioso
    }
  }, [unlocked]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setUnlocked(true);
      setPinError('');
      try {
        sessionStorage.setItem(ADMIN_AUTH_KEY, '1');
      } catch (_err) {
        // Ignorar
      }
    } else {
      setPinError('PIN incorrecto.');
    }
  };

  const handleModerate = async (photo, action) => {
    if (action === 'delete') {
      const ok = window.confirm('¿Eliminar permanentemente esta fotografía del álbum?');
      if (!ok) return;
    }
    await adminModeratePhoto({ photo, action });
    await loadAll();
  };

  if (!unlocked) {
    return (
      <div className="gala-shell min-h-screen flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="glass-bevel-gold rounded-3xl max-w-sm w-full p-7 space-y-4 text-center animate-pop"
        >
          <span className="logo-chip inline-flex items-center px-4 py-2 rounded-full mx-auto">
            <img src="/solcan-logo.png" alt="Solcan Lab" className="h-8 w-auto" />
          </span>
          <span className="badge-glass-gala inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] px-3 py-1 rounded-full">
            <Lock className="w-3 h-3 text-[#A9E9F3]" />
            <span>Panel de Anfitrión</span>
          </span>
          <h1 className="font-script italic text-2xl sm:text-3xl font-semibold bg-gradient-to-b from-white via-[#DDE4FF] to-[#B79BFF] bg-clip-text text-transparent">
            Moderación & Tarjetones QR
          </h1>
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Ingresa el PIN de anfitrión"
            className="input-glass w-full text-base px-4 py-3 rounded-2xl text-center"
          />
          {pinError && <p className="text-xs font-bold text-rose-300">{pinError}</p>}
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="btn-glass-crystal flex-1 py-2.5 rounded-2xl text-xs font-semibold"
            >
              Volver
            </button>
            <button
              type="submit"
              className="btn-glass-crimson flex-1 py-2.5 rounded-2xl text-xs font-bold"
            >
              Desbloquear
            </button>
          </div>
        </form>
      </div>
    );
  }

  const topLiked = [...photos]
    .filter((p) => p.status === 'visible')
    .sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));

  return (
    <div className="gala-shell min-h-screen pb-16">
      {/* Barra superior en cristal biselado (oculta al imprimir) */}
      <header className="no-print glass-header sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="btn-glass-crystal px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Ir al Álbum</span>
            </button>
            <span className="logo-chip hidden sm:inline-flex items-center px-3 py-1.5 rounded-full">
              <img src="/solcan-logo.png" alt="Solcan Lab" className="h-5 w-auto" />
            </span>
            <h1 className="text-sm sm:text-base font-bold text-white tracking-wide">
              Panel de Anfitrión
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="badge-glass-gala text-xs font-semibold px-3 py-1 rounded-full">
              {IS_SUPABASE_CONFIGURED ? 'Nube Supabase Activa' : 'Modo Local Activo'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('/tv')}
              className="btn-glass-gold px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Tv className="w-3.5 h-3.5 text-[#A9E9F3]" />
              <span>Abrir Mural TV</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 pt-5 space-y-5">
        {/* Selector de pestaña (oculto al imprimir) */}
        <div className="no-print glass-bevel flex flex-wrap items-center justify-between gap-2.5 p-2 rounded-2xl">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('qr')}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition ${
                tab === 'qr' ? 'btn-glass-crimson text-white' : 'text-slate-300 hover:text-white hover:bg-white/[0.07]'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>Tarjetón QR Imprimible</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('moderation');
                loadAll();
              }}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition ${
                tab === 'moderation' ? 'btn-glass-crimson text-white' : 'text-slate-300 hover:text-white hover:bg-white/[0.07]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Podio & Moderación ({photos.length})</span>
            </button>
          </div>

          {photos.length > 0 && (
            <button
              type="button"
              onClick={() => setShowCollage(true)}
              className="btn-glass-gold px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#A9E9F3]" />
              <span>Postal Collage HD</span>
            </button>
          )}
        </div>

        {/* PESTAÑA 1: TARJETÓN QR UNIVERSAL IMPRIMIBLE */}
        {tab === 'qr' && (
          <div className="space-y-6">
            <div className="no-print glass-bevel rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3.5">
              <div className="flex-1 space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A9E9F3]/85">
                  URL de destino del código QR (automática en Vercel):
                </label>
                <input
                  type="text"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  className="input-glass w-full text-sm px-4 py-2.5 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A9E9F3]/85">
                  Tarjetones por hoja
                </label>
                <select
                  value={copiesCount}
                  onChange={(e) => setCopiesCount(Number(e.target.value))}
                  className="select-glass text-sm px-3.5 py-2.5 rounded-xl font-semibold"
                >
                  <option value={1}>1 grande</option>
                  <option value={2}>2 por hoja</option>
                  <option value={4}>4 por hoja</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="btn-glass-crimson px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Tarjetones</span>
              </button>
            </div>

            <div
              className={`grid gap-6 ${
                copiesCount === 1
                  ? 'grid-cols-1 max-w-sm mx-auto'
                  : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {Array.from({ length: copiesCount }).map((_, idx) => (
                <div
                  key={idx}
                  className="print-card rounded-3xl p-4 shadow-2xl border border-[#A855F7]/50"
                  style={{
                    background: 'linear-gradient(135deg, #5AD0DF 0%, #7D7ED6 48%, #A81ACA 100%)'
                  }}
                >
                  <div className="bg-[#FFFFFF] text-slate-900 rounded-2xl p-6 text-center space-y-3.5 relative overflow-hidden border border-[#A855F7]">
                    <div
                      className="absolute -right-10 top-4 w-36 py-1 text-xs font-extrabold text-white shadow"
                      style={{ background: 'linear-gradient(90deg, #5AD0DF, #A81ACA)', transform: 'rotate(38deg)' }}
                    >
                      2026
                    </div>

                    <div>
                      <p className="text-[11px] font-extrabold tracking-[0.3em] uppercase text-[#3B2FB8]">
                        ÁLBUM DE GALA
                      </p>
                      <h2 className="font-script italic text-4xl font-bold text-[#08006D] leading-tight mt-0.5">
                        Captura la fiesta
                      </h2>
                      <div
                        className="inline-block mt-2.5 px-4 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase text-white"
                        style={{
                          background: 'linear-gradient(90deg, #08006D, #6D3FD8, #08006D)',
                          border: '1px solid #A855F7'
                        }}
                      >
                        COMPARTE TUS RECUERDOS DE LA NOCHE
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                      Escanea el código QR con tu cámara y sube al instante tus mejores fotografías de nuestra Fiesta de Fin de Año, sin registros.
                    </p>

                    <div className="inline-block p-3 rounded-2xl bg-white border-2 border-[#A855F7] shadow-sm">
                      {qrSvgUrl && (
                        <img
                          src={qrSvgUrl}
                          alt="Código QR Álbum Solcan Lab"
                          className="w-44 h-44 mx-auto"
                        />
                      )}
                    </div>

                    <p className="text-xs font-semibold text-[#3B2FB8]">
                      Vota con ♥ por tus fotografías favoritas durante la velada
                    </p>

                    <div className="pt-3 border-t border-slate-200 space-y-1.5">
                      <img src="/solcan-logo.png" alt="Solcan Lab" className="h-10 w-auto mx-auto" />
                      <p className="text-xs text-slate-500 font-medium">
                        Fiesta de Fin de Año · Sábado 12 de diciembre
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PESTAÑA 2: PODIO DE LIKES Y MODERACIÓN */}
        {tab === 'moderation' && (
          <div className="space-y-6">
            {topLiked.length > 0 && (
              <section className="glass-bevel-gold rounded-3xl p-5 space-y-3.5">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[#A9E9F3]" />
                  <h2 className="text-sm sm:text-base font-bold text-white">
                    Podio Actual de Fotografías Más Votadas
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {topLiked.slice(0, 3).map((p, idx) => (
                    <div
                      key={p.id}
                      className="glass-subpanel flex items-center gap-3 p-3 rounded-2xl"
                    >
                      <div className="photo-bevel-frame w-16 h-20 !rounded-xl shrink-0">
                        <img
                          src={p.thumb_url || p.original_url}
                          alt="Podio"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-gradient-to-b from-[#7DE3F0] to-[#A855F7] text-[#08006D]">
                          {idx === 0 ? '1er Lugar' : idx === 1 ? '2do Lugar' : '3er Lugar'}
                        </span>
                        <p className="text-xs font-semibold text-slate-300 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#A9E9F3] shrink-0" />
                          <span>{formatTimeShort(p.taken_at || p.created_at)}</span>
                        </p>
                        <p className="text-xs font-bold text-rose-300 inline-flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
                          <span>{p.likes_count || 0} likes</span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="glass-bevel rounded-3xl p-5 space-y-4">
              <h2 className="text-sm sm:text-base font-bold text-white">
                Todas las fotografías registradas ({photos.length})
              </h2>

              {photos.length === 0 ? (
                <p className="text-xs text-slate-300/75 py-8 text-center">
                  Aún no hay fotografías registradas en el álbum.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
                  {photos.map((photo) => {
                    const isHidden = photo.status === 'hidden';
                    return (
                      <div
                        key={photo.id}
                        className={`glass-subpanel rounded-2xl p-2.5 space-y-2.5 transition ${
                          isHidden ? 'opacity-55' : ''
                        }`}
                      >
                        <a
                          href={photo.original_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="photo-bevel-frame block relative aspect-[3/4] !rounded-xl"
                        >
                          <img
                            src={photo.thumb_url || photo.original_url}
                            alt="Fotografía"
                            className="w-full h-full object-cover"
                          />
                          {isHidden && (
                            <span className="absolute top-2 left-2 z-10 text-[11px] font-bold px-2 py-0.5 rounded-full bg-black/80 border border-white/25 text-white">
                              Oculta
                            </span>
                          )}
                        </a>

                        <div className="text-xs space-y-0.5">
                          <p className="text-[#A9E9F3] font-semibold">
                            {formatTimeShort(photo.taken_at || photo.created_at)}
                          </p>
                          <p className="text-slate-400">
                            ♥ {photo.likes_count || 0} · {formatFileSize(photo.file_size_bytes)}
                          </p>
                        </div>

                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleModerate(photo, isHidden ? 'show' : 'hide')
                            }
                            className="btn-glass-crystal flex-1 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1"
                          >
                            {isHidden ? (
                              <>
                                <Eye className="w-3.5 h-3.5" /> Mostrar
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" /> Ocultar
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleModerate(photo, 'delete')}
                            title="Borrar permanentemente"
                            className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-red-950/60 hover:bg-red-800/75 border border-red-400/30 text-rose-200 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {showCollage && (
        <CollageModal
          photos={photos.filter((p) => p.status === 'visible')}
          onClose={() => setShowCollage(false)}
        />
      )}
    </div>
  );
}
