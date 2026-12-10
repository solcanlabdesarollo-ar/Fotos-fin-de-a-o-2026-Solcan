import React, { useState, useMemo } from 'react';
import { Heart, MessageCircle, Trash2, Camera } from 'lucide-react';
import WelcomeFormCard from './WelcomeFormCard.jsx';

export default function GuestProfileView({
  guestSession,
  existingMesas = [],
  onSaveIdentity,
  photos = [],
  maxQuota = 10,
  onOpenPhoto,
  onDeleteOwnPhoto,
  onGoUpload
}) {
  const [sortBy, setSortBy] = useState('likes');
  const [deletingId, setDeletingId] = useState(null);

  const myPhotos = useMemo(() => {
    const mine = photos.filter((p) => p.guest_token === guestSession?.guestToken);
    if (sortBy === 'likes') {
      mine.sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
    } else {
      mine.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    return mine;
  }, [photos, guestSession?.guestToken, sortBy]);

  const totalLikes = useMemo(
    () => myPhotos.reduce((acc, p) => acc + (p.likes_count || 0), 0),
    [myPhotos]
  );

  const handleConfirmDelete = async (e, photo) => {
    e.stopPropagation();
    const ok = window.confirm('¿Deseas eliminar esta foto del álbum? Recuperarás 1 espacio disponible.');
    if (!ok) return;
    setDeletingId(photo.id);
    try {
      await onDeleteOwnPhoto(photo);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4 pb-28 animate-pop">
      <WelcomeFormCard
        guestSession={guestSession}
        existingMesas={existingMesas}
        onSaveIdentity={onSaveIdentity}
      />

      {/* Resumen estilo 01:00 del video */}
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#8B0D14]/15 text-center space-y-2">
        <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-[#1E3F20] text-amber-200">
          🪑 Tu Mesa
        </span>
        <h2 className="font-script italic text-2xl sm:text-3xl font-bold text-[#8B0D14]">
          {guestSession?.mesaName || 'Sin mesa asignada'}
        </h2>
        <div className="flex items-center justify-center gap-4 text-xs sm:text-sm font-bold pt-1">
          <span className="inline-flex items-center gap-1 text-red-700">
            <Heart className="w-4 h-4 fill-red-600 text-red-600" />
            {totalLikes} {totalLikes === 1 ? 'like recibido' : 'likes recibidos'}
          </span>
          <span className="text-stone-400">•</span>
          <span className="text-stone-700">
            {myPhotos.length} de {maxQuota} fotos subidas
          </span>
        </div>

        {myPhotos.length > 1 && (
          <div className="pt-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs font-semibold rounded-xl px-3 py-2 bg-stone-50 border border-stone-200 text-stone-700 outline-none"
            >
              <option value="likes">Con más likes arriba</option>
              <option value="recent">Más recientes arriba</option>
            </select>
          </div>
        )}
      </div>

      {myPhotos.length === 0 ? (
        <div className="bg-white rounded-3xl p-7 text-center border border-stone-200 space-y-3">
          <p className="text-sm text-stone-600">
            Todavía no has subido fotos desde este celular.
          </p>
          <button
            type="button"
            onClick={onGoUpload}
            className="px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow inline-flex items-center gap-2"
            style={{ background: 'linear-gradient(90deg, #8B0D14, #C8161D)' }}
          >
            <Camera className="w-4 h-4" />
            <span>Subir mi primera foto</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {myPhotos.map((photo) => (
            <div
              key={photo.id}
              onClick={() => onOpenPhoto(photo.id, myPhotos)}
              className="relative aspect-square rounded-2xl overflow-hidden bg-stone-200 cursor-pointer group"
            >
              <img
                src={photo.thumb_url || photo.original_url}
                alt={photo.caption || 'Mi foto'}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                disabled={deletingId === photo.id}
                onClick={(e) => handleConfirmDelete(e, photo)}
                title="Eliminar mi foto"
                className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/65 hover:bg-red-700 text-white flex items-center justify-center transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent text-white text-xs font-bold flex items-center justify-between">
                <span className="inline-flex items-center gap-0.5">
                  <MessageCircle className="w-3.5 h-3.5" />
                  {photo.comments_count || 0}
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Heart className="w-3.5 h-3.5 fill-red-500 text-red-500" />
                  {photo.likes_count || 0}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
