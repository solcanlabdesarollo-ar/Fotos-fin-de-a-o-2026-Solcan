import React, { useState, useEffect } from 'react';
import { Sparkles, Camera, Edit3, Check, Wine } from 'lucide-react';

export default function WelcomeFormCard({
  guestSession,
  existingMesas = [],
  onSaveIdentity,
  onGoUpload,
  forceExpanded = false
}) {
  const isRegistered = Boolean(guestSession && guestSession.mesaName);
  const [editing, setEditing] = useState(!isRegistered || forceExpanded);
  const [mesa, setMesa] = useState(guestSession?.mesaName || '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setMesa(guestSession?.mesaName || '');
    if (!guestSession?.mesaName) {
      setEditing(true);
    }
  }, [guestSession?.mesaName]);

  useEffect(() => {
    if (forceExpanded) {
      setEditing(true);
    }
  }, [forceExpanded]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanMesa = mesa.trim();

    if (!cleanMesa) {
      setErrorMsg('Escribe el nombre de tu mesa o elige una de la lista.');
      return;
    }

    setErrorMsg('');
    setSaving(true);
    try {
      await onSaveIdentity({ mesaName: cleanMesa });
      setEditing(false);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo guardar. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  if (isRegistered && !editing) {
    return (
      <div className="glass-bevel rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="badge-glass-gala inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold truncate">
            <Wine className="w-3.5 h-3.5 text-[#F8E8B8] shrink-0" />
            <span className="truncate">{guestSession.mesaName}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="btn-glass-crystal text-xs font-semibold inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#F8E8B8]" />
            <span>Cambiar mesa</span>
          </button>
          {typeof onGoUpload === 'function' && (
            <button
              type="button"
              onClick={onGoUpload}
              className="btn-glass-crimson text-xs font-bold px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Subir foto</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-bevel-gold rounded-3xl p-5 sm:p-6 space-y-4 animate-pop"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <span className="badge-glass-gala inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] px-3 py-1 rounded-full">
            <Sparkles className="w-3 h-3 text-[#F8E8B8]" />
            <span>Fiesta de Fin de Año · Solcan Lab</span>
          </span>
          <h2 className="font-script italic text-2xl sm:text-3xl font-semibold bg-gradient-to-r from-white via-[#FDF3DC] to-[#E6C77B] bg-clip-text text-transparent pt-0.5">
            Bienvenido al Álbum de Recuerdos
          </h2>
          <p className="text-xs sm:text-sm text-stone-300/90 leading-relaxed">
            Registra el nombre de tu mesa para compartir fotografías en resolución original y votar con Me gusta.
          </p>
        </div>
        {isRegistered && (
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="btn-glass-crystal text-xs font-semibold px-3 py-1.5 rounded-full shrink-0"
          >
            Cancelar
          </button>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#F8E8B8]/85 mb-1.5">
          Nombre de tu mesa
        </label>
        <input
          type="text"
          maxLength={50}
          value={mesa}
          onChange={(e) => setMesa(e.target.value)}
          placeholder="Ej. Mesa Imperial · Los del Brindis"
          className="input-glass w-full text-base px-4 py-3 rounded-2xl"
        />
      </div>

      {existingMesas.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-stone-300/80 font-medium">
            ¿Un compañero ya registró tu mesa? Selecciónala para unirte:
          </p>
          <div className="flex flex-wrap gap-2">
            {existingMesas.slice(0, 14).map((m) => {
              const selected = mesa.trim().toLowerCase() === m.toLowerCase();
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMesa(m)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                    selected ? 'btn-glass-gold text-[#FFF6DE]' : 'btn-glass-crystal text-stone-200'
                  }`}
                >
                  <Wine className="w-3 h-3 text-[#F8E8B8]" />
                  <span>{m}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {errorMsg && (
        <p className="text-xs font-semibold text-red-200 bg-red-950/60 border border-red-400/35 rounded-2xl px-3.5 py-2.5">
          {errorMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="btn-glass-crimson w-full py-3.5 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {saving ? (
          <span>Guardando...</span>
        ) : (
          <>
            <Check className="w-4 h-4" />
            <span>Confirmar mesa y entrar al álbum</span>
            <Sparkles className="w-4 h-4 text-[#F8E8B8]" />
          </>
        )}
      </button>
    </form>
  );
}
