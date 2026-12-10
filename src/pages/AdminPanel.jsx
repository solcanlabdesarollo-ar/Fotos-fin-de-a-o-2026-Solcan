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
  Sparkles
} from 'lucide-react';
import {
  fetchAlbumState,
  adminModeratePhoto,
  ADMIN_PIN,
  IS_SUPABASE_CONFIGURED
} from '../lib/storageEngine.js';
import { formatFileSize } from '../lib/imagePipeline.js';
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
      color: { dark: '#1A1A1A', light: '#FFFFFF' }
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
      const ok = window.confirm(`¿Eliminar permanentemente la foto de ${photo.author_name} (${photo.mesa_name})?`);
      if (!ok) return;
    }
    await adminModeratePhoto({ photo, action });
    await loadAll();
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#FCF6F5]">
        <form
          onSubmit={handleLogin}
          className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl border-2 border-[#D4A843] space-y-4 text-center"
        >
          <span className="inline-block text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-[#1E3F20] text-amber-200">
            🔒 Panel de Anfitrión · Solcan Lab
          </span>
          <h1 className="font-script italic text-2xl font-bold text-[#8B0D14]">
            Acceso de Moderación y QR
          </h1>
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Ingresa el PIN de anfitrión"
            className="w-full text-base px-4 py-2.5 rounded-xl border border-stone-300 bg-stone-50 text-center outline-none focus:border-[#8B0D14]"
          />
          {pinError && <p className="text-xs font-bold text-red-700">{pinError}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold border border-stone-300 text-stone-700"
            >
              Volver
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-[#8B0D14]"
            >
              Entrar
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
    <div className="min-h-screen bg-[#FCF6F5] pb-16">
      {/* Barra superior (oculta al imprimir) */}
      <header
        className="no-print shadow-md border-b-2 border-[#D4A843]"
        style={{ background: 'linear-gradient(90deg, #5E070C, #8B0D14)' }}
      >
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-white">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-3 py-1.5 rounded-xl bg-black/25 hover:bg-black/40 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Ir al Álbum</span>
            </button>
            <h1 className="text-sm sm:text-base font-extrabold">
              Panel de Anfitrión · Fiesta Solcan Lab
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#1E3F20] text-amber-200 border border-[#D4A843]/60">
              {IS_SUPABASE_CONFIGURED ? '☁️ Conectado a Supabase' : '💾 Modo Local (Disco sin límite)'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('/tv')}
              className="px-3 py-1.5 rounded-xl bg-amber-400 text-stone-950 text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <Tv className="w-3.5 h-3.5" />
              <span>Abrir Modo TV</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 pt-4 space-y-5">
        {/* Selector de pestaña (oculto al imprimir) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('qr')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition ${
                tab === 'qr' ? 'bg-[#8B0D14] text-white' : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>Tarjetón QR Universal Imprimible</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('moderation');
                loadAll();
              }}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition ${
                tab === 'moderation' ? 'bg-[#8B0D14] text-white' : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Podio de Likes & Moderación ({photos.length})</span>
            </button>
          </div>

          {photos.length > 0 && (
            <button
              type="button"
              onClick={() => setShowCollage(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#1E3F20] text-amber-200 border border-[#D4A843] inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Descargar Postal Collage HD</span>
            </button>
          )}
        </div>

        {/* PESTAÑA 1: TARJETÓN QR UNIVERSAL PARA IMPRIMIR EN TODAS LAS MESAS */}
        {tab === 'qr' && (
          <div className="space-y-5">
            <div className="no-print bg-white rounded-2xl p-4 border border-stone-200 shadow-sm flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1 space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  URL a la que apunta el código QR (se actualiza automáticamente al publicar en Vercel):
                </label>
                <input
                  type="text"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  className="w-full text-sm px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Tarjetones en pantalla
                </label>
                <select
                  value={copiesCount}
                  onChange={(e) => setCopiesCount(Number(e.target.value))}
                  className="text-sm px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 font-semibold"
                >
                  <option value={1}>1 grande</option>
                  <option value={2}>2 por hoja</option>
                  <option value={4}>4 por hoja</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 rounded-xl text-sm font-extrabold text-white shadow inline-flex items-center justify-center gap-2"
                style={{
                  background: 'linear-gradient(90deg, #8B0D14, #C8161D)',
                  borderBottom: '3px solid #D4A843'
                }}
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Tarjetones</span>
              </button>
            </div>

            {/* Tarjetones con el diseño navideño de Solcan Lab */}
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
                  className="print-card rounded-3xl p-5 shadow-xl"
                  style={{
                    background: 'linear-gradient(180deg, #6E090E 0%, #981219 50%, #6E090E 100%)'
                  }}
                >
                  <div className="bg-white rounded-2xl p-6 text-center space-y-3.5 relative overflow-hidden">
                    <div
                      className="absolute -right-10 top-4 w-36 py-1 text-xs font-extrabold text-white shadow"
                      style={{ background: '#C8161D', transform: 'rotate(38deg)' }}
                    >
                      2026
                    </div>

                    <div>
                      <p className="text-xs font-extrabold tracking-[0.28em] uppercase text-[#1E3F20]">
                        CAPTURA
                      </p>
                      <h2 className="font-script italic text-4xl font-bold text-[#9E141B] leading-tight">
                        la fiesta
                      </h2>
                      <div
                        className="inline-block mt-2 px-4 py-1 rounded-md text-xs font-bold text-white"
                        style={{
                          background: 'linear-gradient(90deg, #8B0D14, #C8161D, #8B0D14)',
                          borderTop: '2px solid #D4A843',
                          borderBottom: '2px solid #D4A843'
                        }}
                      >
                        🎄 ¡PONLE NOMBRE A TU MESA!
                      </div>
                    </div>

                    <p className="text-xs text-stone-600 leading-relaxed max-w-xs mx-auto">
                      Escanea el código QR con tu celular, bautiza a tu mesa y comparte las fotos más divertidas de nuestra Fiesta de Fin de Año.
                    </p>

                    <div className="inline-block p-3 rounded-2xl bg-stone-50 border-2 border-[#D4A843]">
                      {qrSvgUrl && (
                        <img
                          src={qrSvgUrl}
                          alt="Código QR Álbum Solcan Lab"
                          className="w-44 h-44 mx-auto"
                        />
                      )}
                    </div>

                    <p className="text-xs font-semibold text-[#8B0D14]">
                      ❤️ ¡Vota por tus fotos favoritas durante la noche!
                    </p>

                    <div className="pt-2 border-t border-stone-200">
                      <p className="text-lg font-extrabold text-[#0F256E]">
                        🎅 Solcan Lab
                      </p>
                      <p className="text-xs text-stone-500 font-medium">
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
            {/* Podio Top 3 para premiación */}
            {topLiked.length > 0 && (
              <section className="bg-white rounded-2xl p-4 sm:p-5 border border-[#D4A843] shadow-sm space-y-3">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <h2 className="text-sm sm:text-base font-extrabold text-stone-900">
                    Podio Actual "Con más Likes" (Para dinámica de premio)
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {topLiked.slice(0, 3).map((p, idx) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#FCF6F5] border border-[#8B0D14]/15"
                    >
                      <img
                        src={p.thumb_url || p.original_url}
                        alt={p.author_name}
                        className="w-16 h-20 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-amber-300 text-stone-950">
                          {idx === 0 ? '🏆 1er Lugar' : idx === 1 ? '🥈 2do Lugar' : '🥉 3er Lugar'}
                        </span>
                        <p className="text-sm font-bold text-[#1E3F20] truncate pt-0.5">
                          🪑 {p.mesa_name}
                        </p>
                        <p className="text-xs font-extrabold text-red-700">
                          ❤️ {p.likes_count || 0} likes
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Listado completo para moderar */}
            <section className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-sm space-y-3">
              <h2 className="text-sm sm:text-base font-extrabold text-stone-900">
                Todas las fotografías subidas ({photos.length})
              </h2>

              {photos.length === 0 ? (
                <p className="text-xs text-stone-500 py-8 text-center">
                  Aún no hay fotografías registradas en el álbum.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {photos.map((photo) => {
                    const isHidden = photo.status === 'hidden';
                    return (
                      <div
                        key={photo.id}
                        className={`rounded-2xl border p-2 space-y-2 ${
                          isHidden ? 'bg-stone-100 opacity-60 border-stone-300' : 'bg-white border-stone-200'
                        }`}
                      >
                        <a
                          href={photo.original_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block relative aspect-[3/4] rounded-xl overflow-hidden bg-stone-200"
                        >
                          <img
                            src={photo.thumb_url || photo.original_url}
                            alt={photo.author_name}
                            className="w-full h-full object-cover"
                          />
                          {isHidden && (
                            <span className="absolute top-2 left-2 text-xs font-bold px-2 py-0.5 rounded bg-black/80 text-white">
                              Oculta
                            </span>
                          )}
                        </a>

                        <div className="text-xs space-y-0.5">
                          <p className="text-[#1E3F20] font-bold truncate">🪑 {photo.mesa_name}</p>
                          <p className="text-stone-500">
                            ❤️ {photo.likes_count || 0} · {formatFileSize(photo.file_size_bytes)}
                          </p>
                        </div>

                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleModerate(photo, isHidden ? 'show' : 'hide')
                            }
                            className="flex-1 py-1.5 rounded-lg text-xs font-bold bg-stone-100 hover:bg-stone-200 text-stone-800 inline-flex items-center justify-center gap-1"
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
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-50 hover:bg-red-100 text-red-700"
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
          mesaFilter="Todas"
          onClose={() => setShowCollage(false)}
        />
      )}
    </div>
  );
}
