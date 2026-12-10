import React, { useState, useRef } from 'react';
import { Camera, ImagePlus, UploadCloud, X, CheckCircle2, Sparkles, Film } from 'lucide-react';
import { preparePhotoWithoutQualityLoss, formatFileSize } from '../lib/imagePipeline.js';
import { generateSafeUuid } from '../lib/guestSession.js';
import WelcomeFormCard from './WelcomeFormCard.jsx';

export default function UploadView({
  guestSession,
  existingMesas = [],
  onSaveIdentity,
  myPhotosCount = 0,
  maxQuota = 10,
  onUploadBatch,
  onGoGallery
}) {
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const [stagedItems, setStagedItems] = useState([]);
  const [preparing, setPreparing] = useState(false);
  const [step, setStep] = useState('select'); // 'select' | 'uploading' | 'done'
  const [progressPct, setProgressPct] = useState(0);
  const [lastUploadedCount, setLastUploadedCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  const isRegistered = Boolean(guestSession?.mesaName);
  const remainingQuota = Math.max(0, maxQuota - myPhotosCount);
  const slotsLeftForStaging = Math.max(0, remainingQuota - stagedItems.length);

  const handleFilesSelected = async (event) => {
    const fileList = Array.from(event.target.files || []);
    event.target.value = '';
    if (fileList.length === 0) return;

    setErrorMsg('');

    if (slotsLeftForStaging <= 0) {
      setErrorMsg(`Solo puedes subir hasta ${maxQuota} fotos activas. Borra alguna tuya en "Mis fotos" si deseas cambiarla.`);
      return;
    }

    const allowedFiles = fileList.slice(0, slotsLeftForStaging);
    if (fileList.length > allowedFiles.length) {
      setErrorMsg(`Se seleccionaron las primeras ${allowedFiles.length} fotos para respetar tu límite de ${maxQuota}.`);
    }

    setPreparing(true);
    const preparedList = [];
    try {
      for (let i = 0; i < allowedFiles.length; i += 1) {
        const f = allowedFiles[i];
        const prep = await preparePhotoWithoutQualityLoss(f);
        preparedList.push({
          localId: generateSafeUuid(),
          prepared: prep,
          caption: ''
        });
      }
      setStagedItems((prev) => [...prev, ...preparedList]);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo leer una de las imágenes seleccionadas.');
    } finally {
      setPreparing(false);
    }
  };

  const handleRemoveStaged = (localId) => {
    setStagedItems((prev) => {
      const target = prev.find((item) => item.localId === localId);
      if (target?.prepared?.previewUrl) {
        URL.revokeObjectURL(target.prepared.previewUrl);
      }
      return prev.filter((item) => item.localId !== localId);
    });
  };

  const handleCaptionChange = (localId, text) => {
    setStagedItems((prev) =>
      prev.map((item) =>
        item.localId === localId ? { ...item, caption: text.slice(0, 200) } : item
      )
    );
  };

  const handleStartUpload = async () => {
    if (!isRegistered) {
      setErrorMsg('Primero confirma arriba el nombre de tu mesa.');
      return;
    }
    if (stagedItems.length === 0) return;

    setErrorMsg('');
    setStep('uploading');
    setProgressPct(2);

    try {
      const count = stagedItems.length;
      await onUploadBatch(stagedItems, (pct) => {
        setProgressPct(pct);
      });
      stagedItems.forEach((item) => {
        if (item?.prepared?.previewUrl) {
          URL.revokeObjectURL(item.prepared.previewUrl);
        }
      });
      setStagedItems([]);
      setLastUploadedCount(count);
      setStep('done');
    } catch (err) {
      setErrorMsg(err.message || 'Ocurrió un error al subir las fotos.');
      setStep('select');
    }
  };

  if (step === 'uploading') {
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (progressPct / 100) * circumference;

    return (
      <div className="glass-bevel-gold rounded-3xl p-8 sm:p-11 text-center space-y-6 my-4 animate-pop">
        <div className="relative w-40 h-40 mx-auto rounded-full glass-subpanel flex items-center justify-center">
          <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
            <defs>
              <linearGradient id="galaGlassRing" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F8E8B8" />
                <stop offset="55%" stopColor="#E11D2E" />
                <stop offset="100%" stopColor="#8B0D14" />
              </linearGradient>
            </defs>
            <circle
              cx="70"
              cy="70"
              r={radius}
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="9"
              fill="none"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              stroke="url(#galaGlassRing)"
              strokeWidth="9"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          </svg>
          <span className="absolute text-2xl font-extrabold bg-gradient-to-b from-white to-[#F8E8B8] bg-clip-text text-transparent">
            {progressPct}%
          </span>
        </div>

        <div className="space-y-1.5">
          <p className="text-base sm:text-lg font-bold text-white">
            {progressPct < 95
              ? 'Revelando tus fotografías en calidad 100% original...'
              : 'Integrando recuerdos en el álbum de gala...'}
          </p>
          <p className="text-xs text-stone-300/80">
            Sin compresión ni pérdida de nitidez · Mantén abierta esta pantalla
          </p>
        </div>
      </div>
    );
  }

  if (step === 'done') {
    const newRemaining = Math.max(0, remainingQuota);
    return (
      <div className="glass-bevel-gold rounded-3xl p-7 sm:p-9 text-center space-y-5 my-4 animate-pop">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/20 border border-emerald-300/45 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.45)] text-emerald-200 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <h3 className="font-script italic text-2xl sm:text-3xl font-semibold bg-gradient-to-b from-white via-[#FDF3DC] to-[#DFB960] bg-clip-text text-transparent">
            ¡Publicado, {guestSession.mesaName}!
          </h3>
          <p className="text-sm text-stone-300">
            Ya compartimos {lastUploadedCount === 1 ? 'tu fotografía' : `tus ${lastUploadedCount} fotografías`} en calidad original.
          </p>
        </div>

        <div className="space-y-2.5 pt-2 max-w-xs mx-auto">
          <button
            type="button"
            onClick={onGoGallery}
            className="btn-glass-crimson w-full py-3.5 rounded-2xl text-sm font-bold"
          >
            Ver álbum de gala
          </button>

          {newRemaining > 0 && (
            <button
              type="button"
              onClick={() => setStep('select')}
              className="btn-glass-crystal w-full py-2.5 rounded-2xl text-xs font-semibold"
            >
              Subir más fotografías (disponibles: {newRemaining})
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-28 animate-pop">
      <WelcomeFormCard
        guestSession={guestSession}
        existingMesas={existingMesas}
        onSaveIdentity={onSaveIdentity}
      />

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFilesSelected}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFilesSelected}
        className="hidden"
      />

      <div className="glass-bevel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="text-center space-y-1">
          <h2 className="font-script italic text-2xl sm:text-3xl font-semibold bg-gradient-to-b from-white via-[#FDF3DC] to-[#DFB960] bg-clip-text text-transparent">
            Comparte tu Perspectiva
          </h2>
          <p className="text-xs sm:text-sm text-stone-300/85">
            Conservamos la <strong className="text-[#F8E8B8] font-semibold">resolución y nitidez 100% original</strong> de cada toma.
          </p>
        </div>

        {/* Medidor de cupo de 10 fotografías en cristal rehundido */}
        <div className="glass-subpanel rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-200">
            <span className="inline-flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-[#F8E8B8]" />
              <span>Tu espacio en el álbum</span>
            </span>
            <span className="text-[#F8E8B8] font-bold">
              {remainingQuota} de {maxQuota} disponibles
            </span>
          </div>
          <div className="grid grid-cols-10 gap-1.5">
            {Array.from({ length: maxQuota }).map((_, idx) => {
              const isUsed = idx < myPhotosCount;
              const isStaged = !isUsed && idx < myPhotosCount + stagedItems.length;
              return (
                <span
                  key={idx}
                  className={`h-2.5 rounded-full transition-all ${
                    isUsed
                      ? 'bg-white/15 border border-white/10'
                      : isStaged
                        ? 'bg-gradient-to-r from-[#FFF0BE] to-[#D4A843] shadow-[0_0_10px_rgba(212,168,67,0.55),inset_0_1px_0.5px_rgba(255,255,255,0.7)]'
                        : 'bg-gradient-to-r from-[#E11D2E] to-[#9E111B] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.45)]'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Acciones principales: Cámara y Galería en cristal glossy */}
        {remainingQuota > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={slotsLeftForStaging <= 0 || preparing}
              onClick={() => cameraInputRef.current?.click()}
              className="btn-glass-crimson py-4 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2.5 disabled:opacity-50"
            >
              <Camera className="w-5 h-5" />
              <span>Abrir Cámara</span>
            </button>

            <button
              type="button"
              disabled={slotsLeftForStaging <= 0 || preparing}
              onClick={() => galleryInputRef.current?.click()}
              className="btn-glass-gold py-4 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2.5 disabled:opacity-50"
            >
              <ImagePlus className="w-5 h-5 text-[#F8E8B8]" />
              <span>Elegir de Galería</span>
            </button>
          </div>
        ) : (
          <div className="glass-subpanel rounded-2xl p-4 text-xs sm:text-sm text-[#F8E8B8] text-center">
            Ya completaste tus {maxQuota} fotografías activas. Puedes administrar o reemplazar alguna desde <strong>Mis fotos</strong>.
          </div>
        )}

        {preparing && (
          <p className="text-xs font-semibold text-center text-[#F8E8B8] animate-pulse">
            Procesando archivo original sin pérdida...
          </p>
        )}

        {errorMsg && (
          <div className="rounded-2xl bg-red-950/60 border border-red-400/35 px-4 py-3 text-xs font-semibold text-red-200">
            {errorMsg}
          </div>
        )}

        {/* Cola de fotografías seleccionadas con pie de foto opcional */}
        {stagedItems.length > 0 && (
          <div className="space-y-3.5 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-bold text-stone-100">
                {stagedItems.length} {stagedItems.length === 1 ? 'fotografía lista' : 'fotografías listas'}
              </span>
              {slotsLeftForStaging > 0 && (
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="text-xs font-bold text-[#F8E8B8] hover:underline"
                >
                  + Agregar más
                </button>
              )}
            </div>

            <div className="space-y-3">
              {stagedItems.map((item) => (
                <div
                  key={item.localId}
                  className="glass-subpanel flex gap-3 items-start p-3 rounded-2xl"
                >
                  <div className="photo-bevel-frame relative w-20 h-24 !rounded-xl shrink-0">
                    <img
                      src={item.prepared.previewUrl}
                      alt="Vista previa"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveStaged(item.localId)}
                      aria-label="Quitar foto"
                      className="absolute top-1 right-1 z-10 w-6 h-6 rounded-full bg-black/70 hover:bg-red-600 border border-white/30 text-white flex items-center justify-center shadow"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-300">
                      <span className="font-semibold text-[#F8E8B8]">
                        Original ({formatFileSize(item.prepared.fileSizeBytes)})
                      </span>
                      {item.prepared.width > 0 && (
                        <span className="text-stone-400">
                          · {item.prepared.width}×{item.prepared.height}px
                        </span>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      maxLength={200}
                      value={item.caption}
                      onChange={(e) => handleCaptionChange(item.localId, e.target.value)}
                      placeholder="Añadir dedicatoria o descripción opcional..."
                      className="input-glass w-full text-sm p-2.5 rounded-xl resize-none"
                    />
                    <p className="text-[11px] text-right text-stone-400">
                      {item.caption.length}/200
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleStartUpload}
              className="btn-glass-crimson w-full py-3.5 rounded-2xl text-sm sm:text-base font-bold flex items-center justify-center gap-2"
            >
              <UploadCloud className="w-5 h-5" />
              <span>
                Publicar {stagedItems.length} {stagedItems.length === 1 ? 'fotografía' : 'fotografías'}
              </span>
              <Sparkles className="w-4 h-4 text-[#F8E8B8]" />
            </button>
          </div>
        )}

        <ul className="text-xs text-stone-400 space-y-1 list-disc pl-4 pt-1">
          <li>Puedes administrar o retirar tus fotografías en cualquier momento desde "Mis fotos".</li>
          <li>Cada toma se publica asociada a tu mesa conservando el archivo original intacto.</li>
        </ul>
      </div>
    </div>
  );
}
