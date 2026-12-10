import React, { useMemo } from 'react';
import { Heart, MessageCircle, Camera, Sparkles, Clock, Crown, Images } from 'lucide-react';
import { clusterPhotosByMoment, formatTimeShort } from '../lib/momentCluster.js';

export default function SharedAlbumView({
  photos = [],
  guestToken = '',
  sortMode = 'recent',
  onChangeSortMode,
  onOpenPhoto,
  onToggleLike,
  onGoUpload,
  onOpenCollage
}) {
  const sortedPhotos = useMemo(() => {
    const list = [...photos];
    if (sortMode === 'likes') {
      list.sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
    } else if (sortMode === 'comments') {
      list.sort((a, b) => (b.comments_count || 0) - (a.comments_count || 0));
    } else {
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    return list;
  }, [photos, sortMode]);

  const momentClusters = useMemo(() => {
    if (sortMode !== 'moments') return [];
    return clusterPhotosByMoment(photos, 4);
  }, [photos, sortMode]);

  return (
    <div className="space-y-4 pb-28">
      {/* Barra de ordenamiento y Postal Collage en cristal biselado */}
      <div className="flex flex-wrap items-center gap-2.5 justify-between">
        <div className="flex items-center gap-2.5 flex-1 min-w-[240px]">
          <span className="glass-subpanel hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2.5 rounded-2xl text-[#F8E8B8] shrink-0">
            <Images className="w-3.5 h-3.5" />
            <span>{photos.length} {photos.length === 1 ? 'recuerdo' : 'recuerdos'}</span>
          </span>

          <select
            value={sortMode}
            onChange={(e) => onChangeSortMode(e.target.value)}
            aria-label="Ordenar fotos"
            className="select-glass w-full sm:max-w-xs text-xs sm:text-sm font-semibold rounded-2xl px-3.5 py-2.5"
          >
            <option value="recent">Más recientes primero</option>
            <option value="likes">Más votadas (Podio)</option>
            <option value="comments">Más comentadas</option>
            <option value="moments">Por momentos de la noche</option>
          </select>
        </div>

        {photos.length >= 2 && typeof onOpenCollage === 'function' && (
          <button
            type="button"
            onClick={onOpenCollage}
            className="btn-glass-gold px-4 py-2.5 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F8E8B8]" />
            <span>Postal Collage HD</span>
          </button>
        )}
      </div>

      {/* Estado vacío de cristal biselado champagne */}
      {sortedPhotos.length === 0 && (
        <div className="glass-bevel-gold rounded-3xl p-8 sm:p-11 text-center space-y-4 my-4 animate-pop">
          <div className="w-16 h-16 mx-auto rounded-2xl btn-glass-gold flex items-center justify-center">
            <Sparkles className="w-7 h-7 text-[#F8E8B8]" />
          </div>
          <div className="space-y-1.5 max-w-sm mx-auto">
            <h3 className="font-script italic text-2xl sm:text-3xl font-semibold bg-gradient-to-b from-white via-[#FDF3DC] to-[#DFB960] bg-clip-text text-transparent">
              Inaugura el álbum de esta noche
            </h3>
            <p className="text-xs sm:text-sm text-stone-300/85 leading-relaxed">
              Captura un momento con tu cámara o elige fotografías de tu galería en calidad 100% original para compartirlas al instante.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoUpload}
            className="btn-glass-crimson px-6 py-3 rounded-2xl text-sm font-bold inline-flex items-center gap-2"
          >
            <Camera className="w-4 h-4" />
            <span>Publicar la primera fotografía</span>
          </button>
        </div>
      )}

      {/* Vista agrupada "Por Momentos" */}
      {sortMode === 'moments' && momentClusters.length > 0 && (
        <div className="space-y-5">
          {momentClusters.map((cluster) => (
            <section
              key={cluster.id}
              className="glass-bevel rounded-3xl p-4 sm:p-5 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="badge-glass-gala inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full">
                    <Clock className="w-3.5 h-3.5 text-[#F8E8B8]" />
                    {cluster.timeLabel}
                  </span>
                  <span className="text-xs font-semibold text-stone-300">
                    {cluster.photos.length} {cluster.photos.length === 1 ? 'fotografía' : 'fotografías'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {cluster.photos.map((photo) => (
                  <PhotoGridCard
                    key={photo.id}
                    photo={photo}
                    isMine={Boolean(guestToken && photo.guest_token === guestToken)}
                    rankBadge={null}
                    onOpen={() => onOpenPhoto(photo.id, sortedPhotos)}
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

      {/* Vista principal: Mosaico de marcos de cristal biselado */}
      {sortMode !== 'moments' && sortedPhotos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {sortedPhotos.map((photo, index) => {
            let rankBadge = null;
            if (sortMode === 'likes' && (photo.likes_count || 0) > 0) {
              if (index === 0) rankBadge = '#1';
              else if (index === 1) rankBadge = '#2';
              else if (index === 2) rankBadge = '#3';
            }
            return (
              <PhotoGridCard
                key={photo.id}
                photo={photo}
                isMine={Boolean(guestToken && photo.guest_token === guestToken)}
                rankBadge={rankBadge}
                onOpen={() => onOpenPhoto(photo.id, sortedPhotos)}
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

function PhotoGridCard({ photo, isMine = false, rankBadge, onOpen, onToggleLike }) {
  return (
    <article
      onClick={onOpen}
      className="photo-bevel-frame aspect-[3/4] cursor-pointer group select-none"
    >
      <img
        src={photo.thumb_url || photo.original_url}
        alt={photo.caption || 'Recuerdo Solcan Lab'}
        loading="lazy"
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
      />

      {(isMine || rankBadge) && (
        <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-start justify-between gap-1.5 pointer-events-none">
          {isMine ? (
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full text-[#F8E8B8] backdrop-blur-md bg-black/45 border border-white/25">
              Tuya
            </span>
          ) : (
            <span />
          )}

          {rankBadge && (
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-gradient-to-b from-[#FFF0BE] to-[#D4A843] text-[#2A0609] border border-white/70 shadow-md">
              <Crown className="w-3 h-3" />
              <span>{rankBadge}</span>
            </span>
          )}
        </div>
      )}

      {/* Barra inferior esmerilada con Me gusta, Comentarios y Hora */}
      <div className="absolute inset-x-0 bottom-0 z-10 pt-12 pb-2.5 px-2.5 bg-gradient-to-t from-black/90 via-black/45 to-transparent text-white">
        {photo.caption && (
          <p className="text-xs text-stone-100/95 line-clamp-1 mb-1.5 font-medium drop-shadow">
            {photo.caption}
          </p>
        )}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <button
              type="button"
              onClick={onToggleLike}
              aria-label="Dar Me gusta"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full backdrop-blur-md border transition active:scale-90 ${
                photo.liked_by_me
                  ? 'bg-red-600/35 border-red-300/50 text-white shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.4)]'
                  : 'bg-white/12 hover:bg-white/20 border-white/20 border-t-white/40 text-white'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  photo.liked_by_me ? 'fill-rose-400 text-rose-400' : 'text-white'
                }`}
              />
              <span>{photo.likes_count || 0}</span>
            </button>

            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-black/35 backdrop-blur-md border border-white/15 text-stone-200">
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{photo.comments_count || 0}</span>
            </span>
          </div>

          <span className="text-[11px] text-[#F8E8B8]/90 font-medium truncate drop-shadow">
            {formatTimeShort(photo.taken_at || photo.created_at)}
          </span>
        </div>
      </div>
    </article>
  );
}
