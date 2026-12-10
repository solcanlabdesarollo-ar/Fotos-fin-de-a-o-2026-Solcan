import React, { useState, useEffect } from 'react';
import { Sparkles, Camera, Edit3, Check } from 'lucide-react';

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
      <div className="bg-white rounded-2xl px-3.5 py-2.5 shadow-sm border border-[#8B0D14]/15 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs sm:text-sm font-bold bg-[#1E3F20] text-amber-100 border border-[#D4A843]/70 truncate">
            🪑 {guestSession.mesaName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-xs font-semibold text-stone-500 hover:text-[#8B0D14] inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-stone-100 transition"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Cambiar mesa
          </button>
          {typeof onGoUpload === 'function' && (
            <button
              type="button"
              onClick={onGoUpload}
              className="text-xs font-bold text-white px-3 py-1.5 rounded-xl shadow-sm inline-flex items-center gap-1.5 transition active:scale-95"
              style={{
                background: 'linear-gradient(90deg, #8B0D14, #C8161D)',
                borderBottom: '2px solid #D4A843'
              }}
            >
              <Camera className="w-3.5 h-3.5" />
              Subir foto
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl p-4 sm:p-5 shadow-md border-2 border-[#D4A843] space-y-3.5 animate-pop"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#1E3F20] text-amber-200">
            🎄 Fiesta de Fin de Año · Solcan Lab
          </span>
          <h2 className="font-script italic text-xl sm:text-2xl font-bold text-[#8B0D14] mt-1">
            ¡Bienvenido al Álbum de Recuerdos!
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 leading-snug">
            Ponle nombre a tu mesa para empezar a compartir fotos y votar con ❤️.
          </p>
        </div>
        {isRegistered && (
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="text-xs font-semibold text-stone-500 hover:text-stone-800 px-2 py-1"
          >
            Cancelar
          </button>
        )}
      </div>

      <div>
        <label className="block text-xs font-bold text-stone-700 mb-1">
          Nombre de tu mesa
        </label>
        <input
          type="text"
          maxLength={50}
          value={mesa}
          onChange={(e) => setMesa(e.target.value)}
          placeholder="Ej. Los del Brindis"
          className="w-full text-base px-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-[#8B0D14] focus:ring-2 focus:ring-[#8B0D14]/15 outline-none transition"
        />
      </div>

      {existingMesas.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs text-stone-500 font-medium">
            ¿Un compañero ya registró tu mesa? Tócala para unirte:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {existingMesas.slice(0, 14).map((m) => {
              const selected = mesa.trim().toLowerCase() === m.toLowerCase();
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMesa(m)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                    selected
                      ? 'bg-[#1E3F20] text-amber-200 border-[#D4A843] shadow-sm'
                      : 'bg-stone-100 hover:bg-amber-50 text-stone-700 border-stone-200'
                  }`}
                >
                  🪑 {m}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {errorMsg && (
        <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {errorMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full py-3 rounded-xl text-sm font-bold text-white shadow-md inline-flex items-center justify-center gap-2 transition active:scale-[0.99] disabled:opacity-60"
        style={{
          background: 'linear-gradient(90deg, #8B0D14, #C8161D)',
          borderBottom: '3px solid #D4A843'
        }}
      >
        {saving ? (
          <span>Guardando...</span>
        ) : (
          <>
            <Check className="w-4 h-4" />
            <span>Guardar y compartir fotos</span>
            <Sparkles className="w-4 h-4 text-amber-200" />
          </>
        )}
      </button>
    </form>
  );
}
