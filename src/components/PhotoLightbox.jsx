import React, { useState, useEffect } from 'react';
import {
  X,
  Heart,
  MessageCircle,
  Download,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Send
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
    <div className="fixed inset-0 z-50 bg-black/95 text-white flex flex-col justify-between p-3 sm:p-5 animate-pop">
      {/* Barra superior idéntica al segundo 00:14 del video */}
      <div className="flex items-center justify-between gap-2 z-20">
        <span className="text-xs sm:text-sm font-bold text-stone-200 px-2.5 py-1 rounded-full bg-white/10">
          {currentIndex >= 0 ? `${currentIndex + 1} / ${photoList.length}` : '1 / 1'}
        </span>

        <span className="text-xs sm:text-sm font-bold px-3 py-1 rounded-full bg-[#1E3F20] text-amber-200 border border-[#D4A843] truncate max-w-[55%]">
          🪑 {photo.mesa_name}
        </span>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Área central: carga el archivo 100% ORIGINAL sin pérdida */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center my-2">
        {hasPrev && (
          <button
            type="button"
            onClick={() => onSelectPhotoId(photoList[currentIndex - 1].id)}
            aria-label="Foto anterior"
            className="absolute left-1 sm:left-4 z-20 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 flex items-center justify-center"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <img
          src={photo.original_url}
          alt={photo.caption || `Foto de ${photo.author_name}`}
          className="max-h-full max-w-full object-contain rounded-xl shadow-2xl"
        />

        {hasNext && (
          <button
            type="button"
            onClick={() => onSelectPhotoId(photoList[currentIndex + 1].id)}
            aria-label="Siguiente foto"
            className="absolute right-14 sm:right-20 z-20 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 flex items-center justify-center"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}

        {/* Columna derecha de acciones estilo Reels/TikTok como en el video (01:18) */}
        <div className="absolute right-1.5 sm:right-4 bottom-3 z-20 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={() => onToggleLike(photo)}
            className="flex flex-col items-center gap-1 active:scale-90 transition"
          >
            <span className="w-11 h-11 rounded-full bg-black/65 border border-white/20 flex items-center justify-center shadow-lg">
              <Heart
                className={`w-6 h-6 ${
                  photo.liked_by_me ? 'fill-red-500 text-red-500' : 'text-white'
                }`}
              />
            </span>
            <span className="text-xs font-extrabold">{photo.likes_count || 0}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            className="flex flex-col items-center gap-1 active:scale-90 transition"
          >
            <span className="w-11 h-11 rounded-full bg-black/65 border border-white/20 flex items-center justify-center shadow-lg">
              <MessageCircle className="w-6 h-6" />
            </span>
            <span className="text-xs font-extrabold">{photo.comments_count || 0}</span>
          </button>

          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadOriginal}
            title="Descargar archivo original sin pérdida"
            className="flex flex-col items-center gap-1 active:scale-90 transition"
          >
            <span className="w-11 h-11 rounded-full bg-black/65 border border-[#D4A843]/70 flex items-center justify-center shadow-lg">
              <Download className="w-5 h-5 text-amber-300" />
            </span>
            <span className="text-xs font-bold text-amber-200">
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
              <span className="w-10 h-10 rounded-full bg-red-900/80 border border-red-400/40 flex items-center justify-center shadow-lg">
                <Trash2 className="w-4 h-4 text-red-200" />
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Pie con Mesa, Descripción y Metadatos reales */}
      <div className="flex items-end justify-between gap-3 pt-1 z-20 max-w-3xl w-full mx-auto">
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm sm:text-base font-bold text-amber-300 truncate">
            🪑 {photo.mesa_name}
          </p>
          {photo.caption && (
            <p className="text-xs sm:text-sm text-stone-200 leading-snug">{photo.caption}</p>
          )}
          <p className="text-xs text-stone-400">
            {formatTimeShort(photo.taken_at || photo.created_at)}
            {photo.width > 0 ? ` · ${photo.width}×${photo.height}px` : ''}
            {photo.file_size_bytes > 0 ? ` · ${formatFileSize(photo.file_size_bytes)} (Original)` : ''}
          </p>
        </div>

        <div className="w-10 h-10 rounded-full bg-[#8B0D14] border-2 border-[#D4A843] flex items-center justify-center text-sm font-extrabold shrink-0">
          {(photo.mesa_name || 'M').charAt(0).toUpperCase()}
        </div>
      </div>

      {/* Cajón deslizable de Comentarios */}
      {showComments && (
        <div className="fixed inset-x-0 bottom-0 z-30 bg-white text-stone-900 rounded-t-3xl p-4 sm:p-5 max-h-[65vh] flex flex-col shadow-2xl max-w-xl mx-auto animate-pop">
          <div className="flex items-center justify-between border-b border-stone-200 pb-2.5 mb-3">
            <h4 className="text-sm font-extrabold text-[#8B0D14]">
              Comentarios ({photo.comments?.length || 0})
            </h4>
            <button
              type="button"
              onClick={() => setShowComments(false)}
              className="text-xs font-bold text-stone-500 px-2 py-1"
            >
              Cerrar ✕
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 mb-3">
            {(!photo.comments || photo.comments.length === 0) ? (
              <p className="text-xs text-stone-500 text-center py-6">
                Sé el primero en dejar un comentario en esta foto 🎄
              </p>
            ) : (
              photo.comments.map((c) => (
                <div key={c.id} className="bg-stone-50 rounded-2xl px-3 py-2 text-xs space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0F256E]">
                      🪑 {c.mesa_name || c.author_name}
                    </span>
                    <span className="text-stone-400">{formatTimeShort(c.created_at)}</span>
                  </div>
                  <p className="text-stone-800">{c.body}</p>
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
              className="flex-1 text-base px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-[#8B0D14] outline-none"
            />
            <button
              type="submit"
              disabled={sendingComment || !commentText.trim()}
              className="px-4 py-2 rounded-xl text-white font-bold bg-[#8B0D14] disabled:opacity-50 flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
