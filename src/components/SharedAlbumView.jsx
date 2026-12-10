import React, { useMemo } from 'react';
import { Heart, MessageCircle, Camera, Sparkles, Trophy, Clock } from 'lucide-react';
import { clusterPhotosByMoment, formatTimeShort } from '../lib/momentCluster.js';

export default function SharedAlbumView({
  photos = [],
  mesas = [],
  mesaFilter = 'Todas',
  onChangeMesaFilter,
  sortMode = 'recent',
  onChangeSortMode,
  onOpenPhoto,
  onToggleLike,
  onGoUpload,
  onOpenCollage
}) {
  const filteredAndSorted = useMemo(() => {
    let list = mesaFilter === 'Todas'
      ? [...photos]
      : photos.filter((p) => p.mesa_name === mesaFilter);

    if (sortMode === 'likes') {
      list.sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
    } else if (sortMode === 'comments') {
      list.sort((a, b) => (b.comments_count || 0) - (a.comments_count || 0));
    } else {
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    return list;
  }, [photos, mesaFilter, sortMode]);

  const momentClusters = useMemo(() => {
    if (sortMode !== 'moments') return [];
    const baseList = mesaFilter === 'Todas'
      ? photos
      : photos.filter((p) => p.mesa_name === mesaFilter);
    return clusterPhotosByMoment(baseList, 4);
  }, [photos, mesaFilter, sortMode]);

  const allMesasOptions = useMemo(() => {
    const set = new Set(mesas);
    photos.forEach((p) => {
      if (p && p.mesa_name) set.add(p.mesa_name);
    });
    return ['Todas', ...Array.from(set).sort((a, b) => a.localeCompare(b, 'es'))];
  }, [mesas, photos]);

  return (
    <div className="space-y-3.5 pb-28">
      {/* Controles de Filtro por Nombre de Mesa y Ordenamiento (idénticos al video + Momentos) */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
        <div className="grid grid-cols-2 gap-2 flex-1">
          <select
            value={mesaFilter}
            onChange={(e) => onChangeMesaFilter(e.target.value)}
            aria-label="Filtrar por mesa"
            className="w-full text-xs sm:text-sm font-semibold rounded-xl px-3 py-2.5 bg-white border border-[#8B0D14]/20 text-stone-800 shadow-sm focus:border-[#8B0D14] outline-none"
          >
            {allMesasOptions.map((m) => (
              <option key={m} value={m}>
                {m === 'Todas' ? `🪑 Todas las mesas (${photos.length})` : `🪑 ${m}`}
              </option>
            ))}
          </select>

          <select
            value={sortMode}
            onChange={(e) => onChangeSortMode(e.target.value)}
            aria-label="Ordenar fotos"
            className="w-full text-xs sm:text-sm font-semibold rounded-xl px-3 py-2.5 bg-white border border-[#8B0D14]/20 text-stone-800 shadow-sm focus:border-[#8B0D14] outline-none"
          >
            <option value="recent">🕒 Más recientes arriba</option>
            <option value="likes">❤️ Con más likes arriba 🏆</option>
            <option value="comments">💬 Más comentadas arriba</option>
            <option value="moments">🥂 Por momentos (Perspectivas)</option>
          </select>
        </div>

        {photos.length >= 2 && typeof onOpenCollage === 'function' && (
          <button
            type="button"
            onClick={onOpenCollage}
            className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-[#1E3F20] text-amber-200 border border-[#D4A843] shadow-sm inline-flex items-center justify-center gap-1.5 hover:bg-[#163018] transition shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Crear Postal Collage</span>
          </button>
        )}
      </div>

      {/* Estado vacío cuando aún no hay fotos */}
      {filteredAndSorted.length === 0 && (
        <div className="bg-white rounded-3xl p-8 text-center shadow-sm border border-[#8B0D14]/10 space-y-4 my-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#FCF6F5] border-2 border-[#D4A843] flex items-center justify-center text-2xl">
            🎄
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="font-script italic text-2xl font-bold text-[#8B0D14]">
              {mesaFilter === 'Todas'
                ? '¡Estrena el álbum de la fiesta!'
                : `Aún no hay fotos de "${mesaFilter}"`}
            </h3>
            <p className="text-xs sm:text-sm text-stone-600">
              Abre tu cámara o elige fotos de tu galería en calidad 100% original para compartir la perspectiva de tu mesa.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoUpload}
            className="px-5 py-3 rounded-xl text-sm font-bold text-white shadow-md inline-flex items-center gap-2 transition active:scale-95"
            style={{
              background: 'linear-gradient(90deg, #8B0D14, #C8161D)',
              borderBottom: '3px solid #D4A843'
            }}
          >
            <Camera className="w-4 h-4" />
            <span>Subir la primera foto</span>
          </button>
        </div>
      )}

      {/* Vista agrupada "Por Momentos / Perspectivas" */}
      {sortMode === 'moments' && momentClusters.length > 0 && (
        <div className="space-y-5">
          {momentClusters.map((cluster) => (
            <section
              key={cluster.id}
              className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-sm border border-[#8B0D14]/15 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-[#1E3F20] text-amber-200">
                    <Clock className="w-3.5 h-3.5" />
                    {cluster.timeLabel}
                  </span>
                  <span className="text-xs font-semibold text-stone-600">
                    {cluster.photos.length} {cluster.photos.length === 1 ? 'foto' : 'perspectivas'}
                  </span>
                </div>
                {cluster.mesasCount > 1 && (
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-900 border border-[#D4A843]">
                    🥂 {cluster.mesasCount} mesas al mismo tiempo
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {cluster.photos.map((photo) => (
                  <PhotoGridCard
                    key={photo.id}
                    photo={photo}
                    rankBadge={null}
                    onOpen={() => onOpenPhoto(photo.id, filteredAndSorted)}
                    onToggleLike={(e) => {
                      e.stopPropagation();
                      onToggleLike(photo);
                    }}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Vista principal: Cuadrícula vertical 2 columnas en móvil (idéntica al video) */}
      {sortMode !== 'moments' && filteredAndSorted.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          {filteredAndSorted.map((photo, index) => {
            let rankBadge = null;
            if (sortMode === 'likes' && (photo.likes_count || 0) > 0) {
              if (index === 0) rankBadge = '🏆 #1';
              else if (index === 1) rankBadge = '🥈 #2';
              else if (index === 2) rankBadge = '🥉 #3';
            }
            return (
              <PhotoGridCard
                key={photo.id}
                photo={photo}
                rankBadge={rankBadge}
                onOpen={() => onOpenPhoto(photo.id, filteredAndSorted)}
                onToggleLike={(e) => {
                  e.stopPropagation();
                  onToggleLike(photo);
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function PhotoGridCard({ photo, rankBadge, onOpen, onToggleLike }) {
  return (
    <article
      onClick={onOpen}
      className="relative rounded-2xl overflow-hidden bg-stone-200 aspect-[3/4] shadow-sm cursor-pointer group select-none"
    >
      <img
        src={photo.thumb_url || photo.original_url}
        alt={photo.caption || `Foto de ${photo.author_name}`}
        loading="lazy"
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
      />

      {/* Insignia del Nombre de la Mesa */}
      <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-1 pointer-events-none">
        <span
          className="text-xs font-semibold px-2 py-0.5 rounded-full text-white shadow truncate max-w-[80%]"
          style={{
            background: 'rgba(30, 63, 32, 0.88)',
            border: '1px solid rgba(212, 168, 67, 0.65)'
          }}
        >
          🪑 {photo.mesa_name}
        </span>

        {rankBadge && (
          <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-[#FFD452] text-stone-950 shadow shrink-0">
            {rankBadge}
          </span>
        )}
      </div>

      {/* Degradado inferior con Me Gusta, Comentarios y Autor */}
      <div className="absolute inset-x-0 bottom-0 pt-10 pb-2.5 px-2.5 bg-gradient-to-t from-black/85 via-black/40 to-transparent text-white">
        {photo.caption && (
          <p className="text-xs text-stone-100 line-clamp-1 mb-1 opacity-95">
            {photo.caption}
          </p>
        )}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs font-bold">
            <button
              type="button"
              onClick={onToggleLike}
              aria-label="Dar Me gusta"
              className="inline-flex items-center gap-1 hover:scale-110 active:scale-90 transition"
            >
              <Heart
                className={`w-4 h-4 ${
                  photo.liked_by_me ? 'fill-red-500 text-red-500' : 'text-white'
                }`}
              />
              <span>{photo.likes_count || 0}</span>
            </button>

            <span className="inline-flex items-center gap-1">
              <MessageCircle className="w-4 h-4" />
              <span>{photo.comments_count || 0}</span>
            </span>
          </div>

          <span className="text-xs text-amber-200/90 font-medium truncate">
            {formatTimeShort(photo.taken_at || photo.created_at)}
          </span>
        </div>
      </div>
    </article>
  );
}
