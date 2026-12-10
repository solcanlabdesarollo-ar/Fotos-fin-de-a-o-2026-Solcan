import React, { useState, useEffect } from 'react';
import {
  X,
  Heart,
  MessageCircle,
  Download,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Send,
  Wine
} from 'lucide-react';
import { formatFileSize } from '../lib/imagePipeline.js';
import { formatTimeShort } from '../lib/momentCluster.js';

export default function PhotoLightbox({
  photo,
  photoList = [],
  guestSession,
  isAdmin = false,
  onClose,
  onSelectPhotoId,
  onToggleLike,
  onAddComment,
  onDeletePhoto
}) {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (!photo || photoList.length <= 1) return;
      const idx = photoList.findIndex((p) => p.id === photo.id);
      if (idx < 0) return;
      if (e.key === 'ArrowRight' && idx < photoList.length - 1) {
        onSelectPhotoId(photoList[idx + 1].id);
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        onSelectPhotoId(photoList[idx - 1].id);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [photo, photoList, onClose, onSelectPhotoId]);

  if (!photo) return null;

  const currentIndex = photoList.findIndex((p) => p.id === photo.id);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < photoList.length - 1;
  const isOwner = Boolean(guestSession?.guestToken && photo.guest_token === guestSession.guestToken);

  const handleDownloadOriginal = async () => {
    setDownloading(true);
    try {
      const response = await fetch(photo.original_url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const extMatch = String(photo.original_path || photo.original_url).match(/\.[a-zA-Z0-9]{3,4}(?=$|\?)/);
      const ext = extMatch ? extMatch[0] : '.jpg';
      a.href = blobUrl;
      a.download = `Solcan_Fiesta_${photo.mesa_name.replace(/\s+/g, '_')}_${photo.id.slice(0, 6)}${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch (_err) {
      window.open(photo.original_url, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(false);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    const clean = commentText.trim();
    if (!clean) return;
    setSendingComment(true);
    try {
      await onAddComment(photo, clean);
      setCommentText('');
    } finally {
      setSendingComment(false);
    }
  };

  const handleDelete = async () => {
    const ok = window.confirm('¿Seguro que deseas eliminar esta fotografía del álbum?');
    if (!ok) return;
    await onDeletePhoto(photo);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#070305]/90 backdrop-blur-2xl text-white flex flex-col justify-between p-3 sm:p-5 animate-pop">
      {/* Barra superior en cristal biselado */}
      <div className="flex items-center justify-between gap-2 z-20 max-w-5xl w-full mx-auto">
        <span className="btn-glass-crystal text-xs sm:text-sm font-bold text-stone-100 px-3.5 py-1.5 rounded-full">
          {currentIndex >= 0 ? `${currentIndex + 1} / ${photoList.length}` : '1 / 1'}
        </span>

        <span className="badge-glass-gala inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3.5 py-1.5 rounded-full truncate max-w-[55%]">
          <Wine className="w-3.5 h-3.5 text-[#F8E8B8] shrink-0" />
          <span className="truncate">{photo.mesa_name}</span>
        </span>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="btn-glass-crystal w-10 h-10 rounded-full flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Escenario central con archivo 100% original */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center my-2.5">
        {hasPrev && (
          <button
            type="button"
            onClick={() => onSelectPhotoId(photoList[currentIndex - 1].id)}
            aria-label="Foto anterior"
            className="btn-glass-crystal absolute left-1 sm:left-4 z-20 w-11 h-11 rounded-full flex items-center justify-center"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <img
          src={photo.original_url}
          alt={photo.caption || `Foto de ${photo.author_name}`}
          className="max-h-full max-w-full object-contain rounded-2xl ring-1 ring-white/25 shadow-[0_26px_70px_rgba(0,0,0,0.88)]"
        />

        {hasNext && (
          <button
            type="button"
            onClick={() => onSelectPhotoId(photoList[currentIndex + 1].id)}
            aria-label="Siguiente foto"
            className="btn-glass-crystal absolute right-16 sm:right-20 z-20 w-11 h-11 rounded-full flex items-center justify-center"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}

        {/* Orbes laterales de acción en vidrio biselado glossy */}
        <div className="absolute right-1.5 sm:right-4 bottom-3 z-20 flex flex-col items-center gap-3.5">
          <button
            type="button"
            onClick={() => onToggleLike(photo)}
            className="flex flex-col items-center gap-1 active:scale-90 transition"
          >
            <span
              className={`w-11 h-11 rounded-full flex items-center justify-center ${
                photo.liked_by_me ? 'btn-glass-crimson' : 'btn-glass-crystal'
              }`}
            >
              <Heart
                className={`w-5 h-5 ${
                  photo.liked_by_me ? 'fill-white text-white' : 'text-white'
                }`}
              />
            </span>
            <span className="text-xs font-bold drop-shadow">{photo.likes_count || 0}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            className="flex flex-col items-center gap-1 active:scale-90 transition"
          >
            <span className="btn-glass-crystal w-11 h-11 rounded-full flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </span>
            <span className="text-xs font-bold drop-shadow">{photo.comments_count || 0}</span>
          </button>

          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadOriginal}
            title="Descargar archivo original sin pérdida"
            className="flex flex-col items-center gap-1 active:scale-90 transition"
          >
            <span className="btn-glass-gold w-11 h-11 rounded-full flex items-center justify-center">
              <Download className="w-5 h-5 text-[#F8E8B8]" />
            </span>
            <span className="text-[11px] font-bold text-[#F8E8B8] drop-shadow">
              {downloading ? '...' : 'Original'}
            </span>
          </button>

          {(isOwner || isAdmin) && (
            <button
              type="button"
              onClick={handleDelete}
              title="Eliminar foto"
              className="flex flex-col items-center gap-1 active:scale-90 transition"
            >
              <span className="w-10 h-10 rounded-full backdrop-blur-md bg-red-950/75 hover:bg-red-800/80 border border-red-300/40 shadow-lg flex items-center justify-center">
                <Trash2 className="w-4 h-4 text-red-200" />
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Cápsula inferior con Mesa, Descripción y Metadatos */}
      <div className="glass-bevel rounded-2xl px-4 py-3 flex items-center justify-between gap-3 z-20 max-w-3xl w-full mx-auto">
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm sm:text-base font-bold text-[#F8E8B8] truncate">
            {photo.mesa_name}
          </p>
          {photo.caption && (
            <p className="text-xs sm:text-sm text-stone-100 leading-snug">{photo.caption}</p>
          )}
          <p className="text-[11px] text-stone-300/75">
            {formatTimeShort(photo.taken_at || photo.created_at)}
            {photo.width > 0 ? ` · ${photo.width}×${photo.height}px` : ''}
            {photo.file_size_bytes > 0 ? ` · ${formatFileSize(photo.file_size_bytes)} (Original)` : ''}
          </p>
        </div>

        <div className="btn-glass-crimson w-10 h-10 rounded-full flex items-center justify-center text-sm font-extrabold shrink-0">
          {(photo.mesa_name || 'M').charAt(0).toUpperCase()}
        </div>
      </div>

      {/* Cajón deslizable de Comentarios en cristal esmerilado biselado */}
      {showComments && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 glass-bevel-gold rounded-t-3xl p-4 sm:p-5 max-h-[68vh] flex flex-col max-w-xl mx-auto animate-pop"
          style={{
            background: 'linear-gradient(160deg, rgba(28, 11, 16, 0.92) 0%, rgba(12, 5, 9, 0.96) 100%)'
          }}
        >
          <div className="flex items-center justify-between border-b border-white/12 pb-3 mb-3">
            <h4 className="text-sm font-bold text-[#F8E8B8] tracking-wide">
              Comentarios ({photo.comments?.length || 0})
            </h4>
            <button
              type="button"
              onClick={() => setShowComments(false)}
              className="btn-glass-crystal text-xs font-semibold px-3 py-1 rounded-full"
            >
              Cerrar
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 mb-3.5">
            {!photo.comments || photo.comments.length === 0 ? (
              <p className="text-xs text-stone-300/75 text-center py-8">
                Sé el primero en dejar un mensaje en este recuerdo.
              </p>
            ) : (
              photo.comments.map((c) => (
                <div key={c.id} className="glass-subpanel rounded-2xl px-3.5 py-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#F8E8B8]">
                      {c.mesa_name || c.author_name}
                    </span>
                    <span className="text-stone-400 text-[11px]">{formatTimeShort(c.created_at)}</span>
                  </div>
                  <p className="text-stone-100 leading-relaxed">{c.body}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleCommentSubmit} className="flex gap-2">
            <input
              type="text"
              maxLength={200}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={
                guestSession?.mesaName
                  ? `Comentar desde ${guestSession.mesaName}...`
                  : 'Escribe un comentario...'
              }
              className="input-glass flex-1 text-base px-4 py-2.5 rounded-2xl"
            />
            <button
              type="submit"
              disabled={sendingComment || !commentText.trim()}
              className="btn-glass-crimson px-4 py-2.5 rounded-2xl font-bold disabled:opacity-50 flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
