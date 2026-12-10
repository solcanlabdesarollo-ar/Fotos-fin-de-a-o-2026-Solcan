import React, { useState, useRef } from 'react';
import { Camera, ImagePlus, UploadCloud, X, CheckCircle2, Sparkles } from 'lucide-react';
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
      setErrorMsg('Primero escribe arriba el nombre de tu mesa.');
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
      // Liberar URLs temporales en memoria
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

  // Pantalla circular de progreso 0% -> 100% (inspirada en el video 00:45)
  if (step === 'uploading') {
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (progressPct / 100) * circumference;

    return (
      <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-lg border border-[#8B0D14]/15 text-center space-y-5 my-4 animate-pop">
        <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
          <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
            <circle
              cx="70"
              cy="70"
              r={radius}
              stroke="#F3E2E3"
              strokeWidth="10"
              fill="none"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              stroke="#8B0D14"
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          </svg>
          <span className="absolute text-2xl font-extrabold text-[#8B0D14]">
            {progressPct}%
          </span>
        </div>

        <div className="space-y-1">
          <p className="text-base font-bold text-stone-900">
            {progressPct < 95
              ? 'Subiendo tus fotos en calidad 100% original...'
              : 'Posicionando tus fotos en el álbum colectivo...'}
          </p>
          <p className="text-xs text-stone-500">
            Sin pérdida de nitidez ni recorte de resolución · No cierres esta ventana
          </p>
        </div>
      </div>
    );
  }

  // Modal de éxito (inspirado en el video 00:55)
  if (step === 'done') {
    const newRemaining = Math.max(0, remainingQuota);
    return (
      <div className="bg-white rounded-3xl p-7 sm:p-8 shadow-xl border-2 border-[#D4A843] text-center space-y-4 my-4 animate-pop">
        <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h3 className="font-script italic text-2xl sm:text-3xl font-bold text-[#8B0D14]">
            ¡Listo, {guestSession.mesaName}!
          </h3>
          <p className="text-sm text-stone-600">
            Ya publicamos {lastUploadedCount === 1 ? 'tu foto' : `tus ${lastUploadedCount} fotos`} en el álbum colectivo en calidad original.
          </p>
        </div>

        <div className="space-y-2.5 pt-2 max-w-xs mx-auto">
          <button
            type="button"
            onClick={onGoGallery}
            className="w-full py-3 rounded-xl text-sm font-bold text-white shadow-md transition active:scale-95"
            style={{
              background: 'linear-gradient(90deg, #8B0D14, #C8161D)',
              borderBottom: '3px solid #D4A843'
            }}
          >
            Ver álbum compartido
          </button>

          {newRemaining > 0 && (
            <button
              type="button"
              onClick={() => setStep('select')}
              className="w-full py-2.5 rounded-xl text-xs font-bold border border-stone-300 text-stone-700 hover:bg-stone-50 transition"
            >
              Subir más fotos (te quedan {newRemaining})
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-28 animate-pop">
      {/* Si aún no pone su nombre y nombre de mesa, lo pide aquí mismo sin fricción */}
      <WelcomeFormCard
        guestSession={guestSession}
        existingMesas={existingMesas}
        onSaveIdentity={onSaveIdentity}
      />

      {/* Inputs ocultos nativos: uno abre CÁMARA directo y el otro GALERÍA múltiple */}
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

      <div className="bg-white rounded-3xl p-4 sm:p-6 shadow-sm border border-[#8B0D14]/15 space-y-4">
        <div className="text-center space-y-1">
          <h2 className="font-script italic text-2xl sm:text-3xl font-bold text-[#8B0D14]">
            Comparte tus fotos
          </h2>
          <p className="text-xs sm:text-sm text-stone-600">
            Se guardan en su <strong>calidad y resolución 100% original</strong> sin límite de peso.
          </p>
        </div>

        {/* Barra visual de rollo de 10 fotos */}
        <div className="rounded-2xl p-3 bg-[#FDF7E9] border border-[#D4A843]/70 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-stone-800">
            <span>🎞️ Tu espacio en el álbum</span>
            <span className="text-[#8B0D14]">
              Disponibles: {remainingQuota} de {maxQuota} fotos
            </span>
          </div>
          <div className="grid grid-cols-10 gap-1">
            {Array.from({ length: maxQuota }).map((_, idx) => {
              const isUsed = idx < myPhotosCount;
              const isStaged = !isUsed && idx < myPhotosCount + stagedItems.length;
              return (
                <span
                  key={idx}
                  className={`h-2.5 rounded-full transition ${
                    isUsed
                      ? 'bg-stone-300'
                      : isStaged
                        ? 'bg-[#D4A843]'
                        : 'bg-[#C8161D]'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Dos botones grandes directos: Abrir Cámara o Elegir de Galería */}
        {remainingQuota > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={slotsLeftForStaging <= 0 || preparing}
              onClick={() => cameraInputRef.current?.click()}
              className="py-4 px-4 rounded-2xl text-white font-bold text-sm shadow-md flex items-center justify-center gap-2.5 transition active:scale-95 disabled:opacity-50"
              style={{
                background: 'linear-gradient(90deg, #8B0D14, #C8161D)',
                borderBottom: '3px solid #D4A843'
              }}
            >
              <Camera className="w-5 h-5" />
              <span>Abrir Cámara</span>
            </button>

            <button
              type="button"
              disabled={slotsLeftForStaging <= 0 || preparing}
              onClick={() => galleryInputRef.current?.click()}
              className="py-4 px-4 rounded-2xl font-bold text-sm shadow-sm flex items-center justify-center gap-2.5 bg-[#1E3F20] text-amber-100 border-b-4 border-[#D4A843] transition active:scale-95 disabled:opacity-50"
            >
              <ImagePlus className="w-5 h-5" />
              <span>Elegir de Galería</span>
            </button>
          </div>
        ) : (
          <div className="rounded-2xl p-4 bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 text-center">
            Ya subiste tus {maxQuota} fotos. Si quieres cambiar alguna, ve a la pestaña <strong>Mis fotos</strong> y borra la que desees reemplazar.
          </div>
        )}

        {preparing && (
          <p className="text-xs font-semibold text-center text-[#8B0D14] animate-pulse">
            Leyendo imagen en calidad original...
          </p>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-800">
            {errorMsg}
          </div>
        )}

        {/* Lista de vista previa con campo de descripción por foto (00:39 del video) */}
        {stagedItems.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-stone-100">
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-bold text-stone-800">
                {stagedItems.length} {stagedItems.length === 1 ? 'archivo seleccionado' : 'archivos seleccionados'}
              </span>
              {slotsLeftForStaging > 0 && (
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="text-xs font-bold text-[#8B0D14] underline"
                >
                  + Seleccionar más
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {stagedItems.map((item) => (
                <div
                  key={item.localId}
                  className="flex gap-3 items-start bg-[#FCF6F5] p-2.5 rounded-2xl border border-[#8B0D14]/15"
                >
                  <div className="relative w-20 h-24 rounded-xl overflow-hidden bg-stone-200 shrink-0">
                    <img
                      src={item.prepared.previewUrl}
                      alt="Vista previa"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveStaged(item.localId)}
                      aria-label="Quitar foto"
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                      <span className="font-semibold text-[#1E3F20]">
                        ✓ Original intacta ({formatFileSize(item.prepared.fileSizeBytes)})
                      </span>
                      {item.prepared.width > 0 && (
                        <span>
                          · {item.prepared.width}×{item.prepared.height}px
                        </span>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      maxLength={200}
                      value={item.caption}
                      onChange={(e) => handleCaptionChange(item.localId, e.target.value)}
                      placeholder="Agregar descripción opcional..."
                      className="w-full text-base p-2 rounded-xl border border-stone-200 bg-white focus:border-[#8B0D14] outline-none resize-none"
                    />
                    <p className="text-xs text-right text-stone-400">
                      {item.caption.length}/200
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleStartUpload}
              className="w-full py-3.5 rounded-2xl text-sm sm:text-base font-extrabold text-white shadow-lg flex items-center justify-center gap-2 transition active:scale-[0.99]"
              style={{
                background: 'linear-gradient(90deg, #8B0D14, #C8161D)',
                borderBottom: '3px solid #D4A843'
              }}
            >
              <UploadCloud className="w-5 h-5" />
              <span>
                Publicar {stagedItems.length} {stagedItems.length === 1 ? 'foto' : 'fotos'} en el Álbum
              </span>
              <Sparkles className="w-4 h-4 text-amber-200" />
            </button>
          </div>
        )}

        <ul className="text-xs text-stone-500 space-y-1 list-disc pl-4 pt-1">
          <li>Como autor de tus fotos, podrás borrarlas en cualquier momento desde "Mis fotos".</li>
          <li>Tus fotos se guardan con el nombre de tu mesa y sin reducir su calidad original.</li>
        </ul>
      </div>
    </div>
  );
}
