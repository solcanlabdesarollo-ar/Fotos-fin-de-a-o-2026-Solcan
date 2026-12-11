import React, { useMemo, useState, useEffect } from 'react';
import { Heart, MessageCircle, Camera, Sparkles, Clock, Crown, Images, ChevronDown } from 'lucide-react';
import { clusterPhotosByMoment, formatTimeShort } from '../lib/momentCluster.js';

const PAGE_SIZE = 24;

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
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Al cambiar el ordenamiento vuelve a mostrar los primeros 24 para ahorrar ancho de banda y mantener fluidez
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [sortMode]);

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

  const visiblePhotos = useMemo(
    () => sortedPhotos.slice(0, visibleCount),
    [sortedPhotos, visibleCount]
  );

  const remainingPhotosCount = Math.max(0, sortedPhotos.length - visiblePhotos.length);

  const momentClusters = useMemo(() => {
    if (sortMode !== 'moments') return [];
    return clusterPhotosByMoment(photos, 4);
  }, [photos, sortMode]);

  const visibleMomentClusters = useMemo(() => {
    if (sortMode !== 'moments') return [];
    const out = [];
    let count = 0;
    for (let i = 0; i < momentClusters.length; i += 1) {
      const c = momentClusters[i];
      if (count >= visibleCount) break;
      const take = c.photos.slice(0, visibleCount - count);
      out.push({ ...c, photos: take });
      count += take.length;
    }
    return out;
  }, [momentClusters, sortMode, visibleCount]);

  return (
    <div className="space-y-4 pb-28">
      {/* Barra de ordenamiento y Postal Collage en cristal biselado */}
      <div className="flex flex-wrap items-center gap-2.5 justify-between">
        <div className="flex items-center gap-2.5 flex-1 min-w-[240px]">
          <span className="glass-subpanel hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2.5 rounded-2xl text-[#A9E9F3] shrink-0">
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
            <Sparkles className="w-3.5 h-3.5 text-[#A9E9F3]" />
            <span>Postal Collage HD</span>
          </button>
        )}
      </div>

      {/* Estado vacío de cristal biselado champagne */}
      {sortedPhotos.length === 0 && (
        <div className="glass-bevel-gold rounded-3xl p-8 sm:p-11 text-center space-y-4 my-4 animate-pop">
          <div className="w-16 h-16 mx-auto rounded-2xl btn-glass-gold flex items-center justify-center">
            <Sparkles className="w-7 h-7 text-[#A9E9F3]" />
          </div>
          <div className="space-y-1.5 max-w-sm mx-auto">
            <h3 className="font-script italic text-2xl sm:text-3xl font-semibold bg-gradient-to-b from-white via-[#DDE4FF] to-[#B79BFF] bg-clip-text text-transparent">
              Inaugura el álbum de esta noche
            </h3>
            <p className="text-xs sm:text-sm text-slate-300/85 leading-relaxed">
              Captura un momento con tu cámara o elige fotografías de tu galería para compartirlas al instante.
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

      {/* Vista agrupada "Por Momentos" (carga progresiva por bloques de 24) */}
      {sortMode === 'moments' && visibleMomentClusters.length > 0 && (
        <div className="space-y-5">
          {visibleMomentClusters.map((cluster) => (
            <section
              key={cluster.id}
              className="glass-bevel rounded-3xl p-4 sm:p-5 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="badge-glass-gala inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full">
                    <Clock className="w-3.5 h-3.5 text-[#A9E9F3]" />
                    {cluster.timeLabel}
                  </span>
                  <span className="text-xs font-semibold text-slate-300">
                    {cluster.photos.length} {cluster.photos.length === 1 ? 'fotografía' : 'fotografías'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-4 gap-y-6 sm:gap-x-5 sm:gap-y-7 pt-3">
                {cluster.photos.map((photo, idx) => (
                  <PhotoGridCard
                    key={photo.id}
                    photo={photo}
                    index={idx}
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

      {/* Vista principal: Collage de fotos con marco Polaroid (carga progresiva de 24 en 24) */}
      {sortMode !== 'moments' && visiblePhotos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-6 sm:gap-x-6 sm:gap-y-8 pt-3 px-1">
          {visiblePhotos.map((photo, index) => {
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
                index={index}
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

      {/* Botón elegante de carga progresiva cuando hay más de 24 fotografías */}
      {remainingPhotosCount > 0 && (
        <div className="pt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="btn-glass-gold px-6 py-3 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2"
          >
            <span>
              Ver más recuerdos ({remainingPhotosCount}{' '}
              {remainingPhotosCount === 1 ? 'restante' : 'restantes'})
            </span>
            <ChevronDown className="w-4 h-4 text-[#A9E9F3]" />
          </button>
        </div>
      )}
    </div>
  );
}

const TILTS = [-3.2, 2.4, -1.6, 3, -2.4, 1.4, -0.8, 2];

function tiltFor(id = '', index = 0) {
  let hash = index;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return TILTS[Math.abs(hash) % TILTS.length];
}

function PhotoGridCard({ photo, index = 0, isMine = false, rankBadge, onOpen, onToggleLike }) {
  const tilt = tiltFor(photo.id, index);
  const style = {
    '--tilt': `${tilt}deg`,
    '--tape-tilt': `${tilt > 0 ? -4 : 4}deg`,
    '--delay': `${Math.min(index, 12) * 55}ms`
  };

  return (
    <article
      onClick={onOpen}
      style={style}
      className="polaroid polaroid-hover polaroid-enter cursor-pointer select-none"
    >
      <span className="polaroid-tape" aria-hidden="true" />

      <div className="polaroid-photo aspect-square">
        <img
          src={photo.thumb_url || photo.original_url}
          alt={photo.caption || 'Recuerdo Solcan Lab'}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            const img = e.currentTarget;
            const stage = img.dataset.retryStage || '0';
            if (stage === '0' && photo.original_url && img.src !== photo.original_url) {
              img.dataset.retryStage = '1';
              img.src = photo.original_url;
            } else if (stage !== '2') {
              img.dataset.retryStage = '2';
              const base = photo.original_url || photo.thumb_url;
              if (base) {
                img.src = `${base}${base.includes('?') ? '&' : '?'}r=${Date.now()}`;
              }
            }
          }}
          className="w-full h-full object-cover"
        />

        {(isMine || rankBadge) && (
          <div className="absolute top-2 left-2 right-2 z-10 flex items-start justify-between gap-1.5 pointer-events-none">
            {isMine ? (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-white bg-[#08006D]/70 backdrop-blur-md border border-white/40">
                Tuya
              </span>
            ) : (
              <span />
            )}

            {rankBadge && (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#5AD0DF] via-[#7D7ED6] to-[#A81ACA] text-white border border-white/70 shadow-md">
                <Crown className="w-3 h-3" />
                <span>{rankBadge}</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Franja inferior del Polaroid: dedicatoria manuscrita, likes y hora */}
      <div className="px-1 pt-1.5 pb-2">
        <p className="font-hand text-[19px] sm:text-[21px] leading-tight text-[#08006D] truncate">
          {photo.caption || 'Gala Solcan 2026'}
        </p>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <div className="flex items-center gap-2.5 text-[11px] font-bold text-[#08006D]/80">
            <button
              type="button"
              onClick={onToggleLike}
              aria-label="Dar Me gusta"
              className="inline-flex items-center gap-1 transition active:scale-90 hover:text-rose-600"
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  photo.liked_by_me ? 'fill-rose-500 text-rose-500' : 'text-[#08006D]/70'
                }`}
              />
              <span>{photo.likes_count || 0}</span>
            </button>

            <span className="inline-flex items-center gap-1">
              <MessageCircle className="w-3.5 h-3.5 text-[#08006D]/70" />
              <span>{photo.comments_count || 0}</span>
            </span>
          </div>

          <span className="text-[10px] text-[#7D7ED6] font-semibold truncate">
            {formatTimeShort(photo.taken_at || photo.created_at)}
          </span>
        </div>
      </div>
    </article>
  );
}
