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

const TENT_THEMES = [
  {
    id: 'custom-gold-navy',
    name: 'Gala Azul & Oro',
    bg: '/tent-custom-1.jpg',
    layoutMode: 'split-light'
  },
  {
    id: 'custom-emerald-lab',
    name: 'Fiesta Científica',
    bg: '/tent-custom-2.jpg',
    layoutMode: 'center-light'
  },
  {
    id: 'custom-night-toast',
    name: 'Brindis Nocturno',
    bg: '/tent-custom-3.jpg',
    layoutMode: 'left-dark'
  }
];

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
  const [tentLayout, setTentLayout] = useState('single'); // 'single' (1 grande Carta) | 'double' (2 medianos Carta)
  const [tentThemeId, setTentThemeId] = useState('custom-gold-navy');
  const [qrSvgUrl, setQrSvgUrl] = useState('');

  const activeTheme = TENT_THEMES.find((t) => t.id === tentThemeId) || TENT_THEMES[0];

  const [photos, setPhotos] = useState([]);
  const [showCollage, setShowCollage] = useState(false);

  useEffect(() => {
    const cleanUrl = targetUrl.trim() || window.location.origin;
    QRCode.toDataURL(cleanUrl, {
      width: 600,
      margin: 1,
      errorCorrectionLevel: 'H',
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
    <div className="gala-shell min-h-screen pb-16 print:pb-0">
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

      <div className="print-reset max-w-6xl mx-auto px-4 pt-5 space-y-5 print:space-y-0">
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

        {/* PESTAÑA 1: CABALLETE QR TAMAÑO CARTA PARA HOJA OPALINA (DOBLE CARA AL DOBLAR) */}
        {tab === 'qr' && (
          <div className="space-y-5 print:space-y-0">
            <div className="no-print glass-bevel rounded-2xl p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5">
                <div className="flex-1 space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A9E9F3]/85">
                    URL del código QR (automática en Vercel):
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
                    Formato en Hoja Carta (Opalina)
                  </label>
                  <select
                    value={tentLayout}
                    onChange={(e) => setTentLayout(e.target.value)}
                    className="select-glass text-sm px-3.5 py-2.5 rounded-xl font-semibold"
                  >
                    <option value="single">1 caballete grande (solo doblar)</option>
                    <option value="double">2 caballetes medianos (cortar y doblar)</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-glass-crimson px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir Hoja Carta</span>
                </button>
              </div>

              {/* Selector visual de 4 diseños de Posada / Fin de Año Solcan Lab */}
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A9E9F3]/85">
                  Elige el diseño de Posada / Fin de Año:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {TENT_THEMES.map((theme) => {
                    const selected = theme.id === activeTheme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setTentThemeId(theme.id)}
                        className={`group rounded-2xl p-1.5 text-left transition-all border ${
                          selected
                            ? 'bg-white/15 border-[#5AD0DF] shadow-[0_0_20px_-4px_rgba(90,208,223,0.55)]'
                            : 'bg-white/[0.04] border-white/15 hover:bg-white/10'
                        }`}
                      >
                        <div className="aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#08006D] mb-1.5">
                          <img
                            src={theme.bg}
                            alt={theme.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <p className="text-xs font-bold text-white text-center truncate px-1">
                          {theme.name}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-xs text-slate-300/85 leading-relaxed">
                <strong className="text-[#A9E9F3]">Armado en opalina Carta (8.5&quot; × 11&quot;):</strong> La mitad superior viene invertida a 180° a propósito para que, al doblar por la línea central punteada, el código QR quede derecho <strong>de lado a lado</strong>. Dobla las dos pestañas hacia adentro y pégalas en la base. Al imprimir elige <em>Tamaño: Carta · Escala: 100% · Gráficos de fondo activados</em>.
              </p>
            </div>

            {/* HOJA CARTA EXACTA (215.9 mm × 279.4 mm) */}
            <div className="letter-tent-sheet">
              {tentLayout === 'single' ? (
                <div className="flex-1 flex flex-col">
                  {/* Pestaña base superior (13%) */}
                  <div className="h-[13%] flex flex-col items-center justify-center border-b border-dashed border-slate-400 text-center px-4">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                      ▲ Doblar hacia adentro · Pestaña de base (pegar con la pestaña inferior) ▲
                    </span>
                  </div>

                  {/* Cara posterior (37% · invertida 180° para quedar derecha al doblar en vertical) */}
                  <div className="h-[37%] py-1.5 flex">
                    <div
                      className="w-full h-full rotate-180"
                      style={{ transform: 'rotate(180deg)' }}
                    >
                      <TentFaceWide qrSvgUrl={qrSvgUrl} theme={activeTheme} />
                    </div>
                  </div>

                  {/* Línea de doblez superior (cresta del triángulo) */}
                  <div className="relative flex items-center justify-between border-t border-dashed border-[#7D7ED6] my-0">
                    <span className="text-[8px] font-bold uppercase tracking-widest text-[#7D7ED6] bg-white pr-2 -mt-2">
                      ▸ Doblar aquí (cresta)
                    </span>
                    <span className="text-[8px] font-bold uppercase tracking-widest text-[#7D7ED6] bg-white pl-2 -mt-2">
                      Doblar aquí (cresta) ◂
                    </span>
                  </div>

                  {/* Cara frontal (37% · derecha) */}
                  <div className="h-[37%] py-1.5 flex">
                    <div className="w-full h-full">
                      <TentFaceWide qrSvgUrl={qrSvgUrl} theme={activeTheme} />
                    </div>
                  </div>

                  {/* Pestaña base inferior (13%) */}
                  <div className="h-[13%] flex flex-col items-center justify-center border-t border-dashed border-slate-400 text-center px-4">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                      ▼ Doblar hacia adentro · Pegar aquí con cinta o pegamento (Base) ▼
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex-1 grid grid-cols-2">
                  {[0, 1].map((col) => (
                    <div
                      key={col}
                      className={`flex flex-col h-full ${
                        col === 0
                          ? 'pr-2.5 border-r border-dashed border-slate-400'
                          : 'pl-2.5'
                      }`}
                    >
                      {/* Pestaña base superior */}
                      <div className="h-[13%] flex items-center justify-center border-b border-dashed border-slate-400 text-center px-1">
                        <span className="text-[8px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                          ▲ Doblar base hacia adentro ▲
                        </span>
                      </div>

                      {/* Cara posterior (180° invertida para doblar en vertical) */}
                      <div className="h-[37%] py-1.5 flex">
                        <div
                          className="w-full h-full rotate-180"
                          style={{ transform: 'rotate(180deg)' }}
                        >
                          <TentFaceSquare qrSvgUrl={qrSvgUrl} theme={activeTheme} />
                        </div>
                      </div>

                      {/* Cresta de doblez */}
                      <div className="flex items-center justify-center border-t border-dashed border-[#7D7ED6]">
                        <span className="text-[7px] font-bold uppercase tracking-widest text-[#7D7ED6] bg-white px-2 -mt-1.5">
                          Doblar aquí (parte superior)
                        </span>
                      </div>

                      {/* Cara frontal */}
                      <div className="h-[37%] py-1.5 flex">
                        <div className="w-full h-full">
                          <TentFaceSquare qrSvgUrl={qrSvgUrl} theme={activeTheme} />
                        </div>
                      </div>

                      {/* Pestaña base inferior */}
                      <div className="h-[13%] flex items-center justify-center border-t border-dashed border-slate-400 text-center px-1">
                        <span className="text-[8px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                          ▼ Doblar y pegar en la base ▼
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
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


function TentFaceWide({ qrSvgUrl, theme }) {
  // Diseño 2: Fiesta Científica (área luminosa central entre el microscopio y la placa Petri)
  if (theme.layoutMode === 'center-light') {
    return (
      <div className="relative w-full h-full rounded-lg overflow-hidden bg-[#062447]">
        <img
          src={theme.bg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-fill select-none pointer-events-none"
        />

        <div className="absolute top-[13%] bottom-[15%] left-[29%] right-[29%] flex flex-col items-center justify-between text-center px-2 py-0.5">
          <div className="bg-white/95 px-3.5 py-1 rounded-full border border-[#D4A843] shadow-sm">
            <img src="/solcan-logo.png" alt="Solcan Lab" className="h-6 sm:h-7 print:h-[9mm] w-auto object-contain" />
          </div>

          <div className="leading-none">
            <p className="text-[8px] sm:text-[9px] print:text-[8pt] font-bold uppercase tracking-[0.2em] text-[#08006D]">
              CAPTURA NUESTRA
            </p>
            <h2 className="font-script italic text-xl sm:text-2xl print:text-[19pt] font-bold text-[#08006D] leading-tight">
              Fiesta de <span className="text-[#B68116]">Fin de Año</span>
            </h2>
          </div>

          <div className="p-1.5 rounded-xl bg-white border-2 border-[#D4A843] shadow-md">
            {qrSvgUrl && (
              <img
                src={qrSvgUrl}
                alt="Código QR Álbum Solcan Lab"
                className="w-20 h-20 sm:w-28 sm:h-28 print:w-[34mm] print:h-[34mm] object-contain"
              />
            )}
          </div>

          <div
            className="px-3 py-0.5 rounded-full text-[8px] sm:text-[9px] print:text-[7.5pt] font-extrabold tracking-[0.14em] uppercase text-white border border-[#D4A843] shadow-sm"
            style={{ background: 'linear-gradient(90deg, #065A4E 0%, #0D7A67 100%)' }}
          >
            ESCANEA Y SUBE TUS FOTOS ♥
          </div>
        </div>
      </div>
    );
  }

  // Diseño 3: Brindis Nocturno (columna izquierda limpia sobre azul noche; copas, matraces y ADN a la derecha)
  if (theme.layoutMode === 'left-dark') {
    return (
      <div className="relative w-full h-full rounded-lg overflow-hidden bg-[#060E2B]">
        <img
          src={theme.bg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-fill select-none pointer-events-none"
        />

        <div className="absolute top-[10%] bottom-[13%] left-[6%] w-[42%] flex flex-col justify-between text-left px-2 py-1">
          <div className="inline-flex items-center self-start bg-white/95 px-3 py-1 rounded-full border border-[#D4A843]/80 shadow-md">
            <img src="/solcan-logo.png" alt="Solcan Lab" className="h-6 sm:h-7 print:h-[9mm] w-auto object-contain" />
          </div>

          <div className="space-y-0.5">
            <h2 className="font-script italic text-xl sm:text-3xl print:text-[21pt] font-bold text-white leading-tight drop-shadow">
              ¡Feliz <span className="text-[#F4D078]">Fin de Año!</span>
            </h2>
            <p className="text-[9px] sm:text-[11px] print:text-[8.5pt] text-slate-200 leading-snug">
              Escanea el código QR con tu cámara y sube tus fotos al álbum en vivo.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-1.5 rounded-xl bg-white border-2 border-[#D4A843] shadow-lg shrink-0">
              {qrSvgUrl && (
                <img
                  src={qrSvgUrl}
                  alt="Código QR Álbum Solcan Lab"
                  className="w-20 h-20 sm:w-28 sm:h-28 print:w-[34mm] print:h-[34mm] object-contain"
                />
              )}
            </div>
            <div className="space-y-1">
              <span
                className="inline-block px-2.5 py-0.5 rounded-full text-[8px] sm:text-[9px] print:text-[7.5pt] font-extrabold uppercase tracking-wider text-[#08006D]"
                style={{ background: 'linear-gradient(90deg, #F8E3A3 0%, #D4A843 100%)' }}
              >
                ESCANEA AQUÍ
              </span>
              <p className="text-[8px] sm:text-[10px] print:text-[8pt] font-semibold text-[#F4D078] leading-tight">
                Comparte tus recuerdos y vota con ♥
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Diseño 1 (por defecto): Gala Azul & Oro (izquierda arriba logo + título sobre microscopio; derecha arriba QR sobre esferas)
  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden bg-[#081A4B]">
      <img
        src={theme.bg}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-fill select-none pointer-events-none"
      />

      <div className="absolute top-[11%] bottom-[24%] left-[12%] right-[8.5%] flex items-start justify-between gap-4 px-2 py-1">
        {/* Columna izquierda superior (despejada arriba del microscopio y tubos) */}
        <div className="flex-1 flex flex-col justify-between h-full text-left min-w-0">
          <div className="space-y-1.5">
            <img src="/solcan-logo.png" alt="Solcan Lab" className="h-7 sm:h-9 print:h-[11mm] w-auto object-contain" />
            <div
              className="inline-block px-3 py-0.5 rounded-full text-[8px] sm:text-[9px] print:text-[8pt] font-extrabold tracking-[0.16em] uppercase text-white border border-[#D4A843] shadow-sm"
              style={{ background: 'linear-gradient(90deg, #08006D 0%, #1B368F 100%)' }}
            >
              ✦ GALA DE FIN DE AÑO 2026 ✦
            </div>
          </div>

          <div className="space-y-0.5">
            <h2 className="font-script italic text-2xl sm:text-3xl print:text-[23pt] font-bold text-[#08006D] leading-tight">
              Captura la <span className="text-[#B68116]">Fiesta</span>
            </h2>
            <p className="text-[10px] sm:text-xs print:text-[9pt] text-slate-700 leading-snug max-w-[245px]">
              Escanea el QR con tu cámara y sube tus fotos al instante al álbum en vivo.
            </p>
          </div>
        </div>

        {/* Columna derecha superior (QR despejado arriba de las esferas) */}
        <div className="flex flex-col items-center justify-center shrink-0 pt-0.5">
          <div className="p-1.5 rounded-xl bg-white border-2 border-[#D4A843] shadow-md">
            {qrSvgUrl && (
              <img
                src={qrSvgUrl}
                alt="Código QR Álbum Solcan Lab"
                className="w-24 h-24 sm:w-36 sm:h-36 print:w-[44mm] print:h-[44mm] object-contain"
              />
            )}
          </div>
          <span className="mt-1 px-2.5 py-0.5 rounded-full bg-white/95 border border-[#D4A843]/70 text-[8px] sm:text-[9px] print:text-[7.5pt] font-extrabold uppercase tracking-[0.16em] text-[#08006D]">
            ESCANEA AQUÍ
          </span>
        </div>
      </div>
    </div>
  );
}

function TentFaceSquare({ qrSvgUrl, theme }) {
  const isDark = theme.layoutMode === 'left-dark';
  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden bg-[#08006D]">
      <img
        src={theme.bg}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
      />
      <div
        className={`absolute inset-[10%] rounded-xl px-2.5 py-2 flex flex-col items-center justify-between text-center border ${
          isDark
            ? 'bg-[#060E2B]/80 border-[#D4A843]/80 text-white'
            : 'bg-white/92 border-[#D4A843]/80 text-[#08006D]'
        }`}
      >
        <div className={isDark ? 'bg-white/95 px-2.5 py-0.5 rounded-full' : ''}>
          <img src="/solcan-logo.png" alt="Solcan Lab" className="h-5 sm:h-6 print:h-[8mm] w-auto object-contain" />
        </div>

        <h2
          className={`font-script italic text-lg sm:text-xl print:text-[14pt] font-bold leading-none ${
            isDark ? 'text-[#F4D078]' : 'text-[#08006D]'
          }`}
        >
          Captura la Fiesta
        </h2>

        <div className="p-1 rounded-lg bg-white border-[1.5px] border-[#D4A843] shadow-sm">
          {qrSvgUrl && (
            <img
              src={qrSvgUrl}
              alt="Código QR Álbum Solcan Lab"
              className="w-20 h-20 sm:w-28 sm:h-28 print:w-[34mm] print:h-[34mm] object-contain"
            />
          )}
        </div>

        <p
          className={`text-[8px] sm:text-[9px] print:text-[7pt] font-extrabold uppercase tracking-[0.12em] ${
            isDark ? 'text-[#F4D078]' : 'text-[#08006D]'
          }`}
        >
          ESCANEA · ÁLBUM EN VIVO ♥
        </p>
      </div>
    </div>
  );
}
