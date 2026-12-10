import React, { useState, useMemo } from 'react';
import { Heart, MessageCircle, Trash2, Camera, Wine } from 'lucide-react';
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

      {/* Resumen de Mesa en cristal biselado dorado */}
      <div className="glass-bevel-gold rounded-3xl p-6 text-center space-y-3">
        <span className="badge-glass-gala inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] px-3 py-1 rounded-full">
          <Wine className="w-3.5 h-3.5 text-[#F8E8B8]" />
          <span>Tu Mesa</span>
        </span>
        <h2 className="font-script italic text-2xl sm:text-3xl font-semibold bg-gradient-to-b from-white via-[#FDF3DC] to-[#DFB960] bg-clip-text text-transparent">
          {guestSession?.mesaName || 'Sin mesa asignada'}
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs sm:text-sm font-semibold pt-1">
          <span className="glass-subpanel inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-rose-200">
            <Heart className="w-4 h-4 fill-rose-400 text-rose-400" />
            <span>{totalLikes} {totalLikes === 1 ? 'like recibido' : 'likes recibidos'}</span>
          </span>
          <span className="glass-subpanel inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-stone-200">
            <span>{myPhotos.length} de {maxQuota} fotos publicadas</span>
          </span>
        </div>

        {myPhotos.length > 1 && (
          <div className="pt-2 flex justify-center">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="select-glass text-xs font-semibold rounded-xl px-3.5 py-2"
            >
              <option value="likes">Con más likes arriba</option>
              <option value="recent">Más recientes arriba</option>
            </select>
          </div>
        )}
      </div>

      {myPhotos.length === 0 ? (
        <div className="glass-bevel rounded-3xl p-8 text-center space-y-3.5">
          <p className="text-sm text-stone-300">
            Todavía no has publicado fotografías desde este dispositivo.
          </p>
          <button
            type="button"
            onClick={onGoUpload}
            className="btn-glass-crimson px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold inline-flex items-center gap-2"
          >
            <Camera className="w-4 h-4" />
            <span>Subir mi primera fotografía</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-3">
          {myPhotos.map((photo) => (
            <div
              key={photo.id}
              onClick={() => onOpenPhoto(photo.id, myPhotos)}
              className="photo-bevel-frame relative aspect-square !rounded-2xl cursor-pointer group"
            >
              <img
                src={photo.thumb_url || photo.original_url}
                alt={photo.caption || 'Mi foto'}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <button
                type="button"
                disabled={deletingId === photo.id}
                onClick={(e) => handleConfirmDelete(e, photo)}
                title="Eliminar mi foto"
                className="absolute top-1.5 right-1.5 z-10 w-7 h-7 rounded-full backdrop-blur-md bg-black/55 hover:bg-red-600 border border-white/25 text-white flex items-center justify-center transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <div className="absolute inset-x-0 bottom-0 z-10 p-2 bg-gradient-to-t from-black/85 to-transparent text-white text-xs font-bold flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5" />
                  {photo.comments_count || 0}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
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
