import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Tv, Shield, Sparkles, Camera } from 'lucide-react';
import { loadGuestSession } from '../lib/guestSession.js';
import {
  fetchAlbumState,
  uploadPreparedPhotosBatch,
  togglePhotoLike,
  addPhotoComment,
  deleteOwnPhoto,
  subscribeToAlbumChanges,
  MAX_PHOTOS_PER_GUEST
} from '../lib/storageEngine.js';
import SharedAlbumView from '../components/SharedAlbumView.jsx';
import UploadView from '../components/UploadView.jsx';
import BottomNavPill from '../components/BottomNavPill.jsx';
import PhotoLightbox from '../components/PhotoLightbox.jsx';
import CollageModal from '../components/CollageModal.jsx';
import FireworksBackground from '../components/FireworksBackground.jsx';

export default function GuestApp({ onNavigate }) {
  const [guestSession] = useState(() => loadGuestSession());
  const [activeTab, setActiveTab] = useState('gallery'); // 'gallery' | 'upload'
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);

  const [sortMode, setSortMode] = useState('recent');
  const [lightboxState, setLightboxState] = useState({ photoId: null, list: [] });
  const [showCollage, setShowCollage] = useState(false);

  const refreshInFlightRef = useRef(false);
  const refreshQueuedRef = useRef(false);

  const refreshAlbum = useCallback(async () => {
    // Blindaje single-flight: nunca encimar dos consultas de álbum al mismo tiempo por dispositivo
    if (refreshInFlightRef.current) {
      refreshQueuedRef.current = true;
      return;
    }
    refreshInFlightRef.current = true;
    try {
      const data = await fetchAlbumState(guestSession.guestToken, false);
      setPhotos(data.photos || []);
    } catch (_err) {
      // Silencioso en reintentos de fondo
    } finally {
      setLoading(false);
      refreshInFlightRef.current = false;
      if (refreshQueuedRef.current) {
        refreshQueuedRef.current = false;
        refreshAlbum();
      }
    }
  }, [guestSession.guestToken]);

  useEffect(() => {
    refreshAlbum();
    const unsubscribe = subscribeToAlbumChanges(() => {
      refreshAlbum();
    });
    return () => unsubscribe();
  }, [refreshAlbum]);

  const myPhotosCount = useMemo(
    () => photos.filter((p) => p.guest_token === guestSession.guestToken).length,
    [photos, guestSession.guestToken]
  );

  const activeLightboxPhoto = useMemo(() => {
    if (!lightboxState.photoId) return null;
    return photos.find((p) => p.id === lightboxState.photoId) || null;
  }, [photos, lightboxState.photoId]);

  const handleUploadBatch = async (items, onProgress) => {
    await uploadPreparedPhotosBatch({
      items,
      guestSession,
      onProgress
    });
    await refreshAlbum();
  };

  const handleToggleLike = async (photo) => {
    const wasLiked = Boolean(photo.liked_by_me);
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === photo.id
          ? {
              ...p,
              liked_by_me: !wasLiked,
              likes_count: Math.max(0, (p.likes_count || 0) + (wasLiked ? -1 : 1))
            }
          : p
      )
    );

    try {
      await togglePhotoLike({
        photoId: photo.id,
        guestToken: guestSession.guestToken,
        currentlyLiked: wasLiked
      });
      await refreshAlbum();
    } catch (_err) {
      await refreshAlbum();
    }
  };

  const handleAddComment = async (photo, text) => {
    await addPhotoComment({
      photoId: photo.id,
      guestSession,
      body: text
    });
    await refreshAlbum();
  };

  const handleDeleteOwn = async (photo) => {
    await deleteOwnPhoto({
      photo,
      guestToken: guestSession.guestToken
    });
    await refreshAlbum();
  };

  const headerTitle =
    activeTab === 'upload'
      ? 'Subir Fotografías'
      : 'Álbum de Gala';

  return (
    <div className="gala-shell min-h-screen flex flex-col">
      {/* Fuegos artificiales de fondo (no bloquean clics ni el contenido) */}
      <FireworksBackground />

      {/* Encabezado de cristal biselado translúcido */}
      <header className="glass-header sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className="flex items-center gap-2.5 text-left group"
          >
            <span className="logo-chip inline-flex items-center px-3 py-1.5 rounded-full">
              <img src="/solcan-logo.png" alt="Solcan Lab" className="h-5 sm:h-6 w-auto" />
            </span>
            <span className="hidden md:inline text-xs text-slate-300/80 font-medium tracking-wide">
              Gala Fin de Año 2026
            </span>
          </button>

          <h1 className="font-script italic text-xl sm:text-2xl font-semibold tracking-wide bg-gradient-to-b from-white via-[#DDE4FF] to-[#B79BFF] bg-clip-text text-transparent truncate drop-shadow-sm">
            {headerTitle}
          </h1>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/tv')}
              title="Modo Pantalla en Vivo / Proyector"
              className="btn-glass-crystal hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full"
            >
              <Tv className="w-3.5 h-3.5 text-[#A9E9F3]" />
              <span>Mural TV</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              title="Panel de Anfitrión y QR Imprimible"
              className="btn-glass-crystal inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full"
            >
              <Shield className="w-3.5 h-3.5 text-[#A9E9F3]" />
              <span className="hidden sm:inline">Anfitrión</span>
            </button>
          </div>
        </div>
      </header>

      {/* Contenido principal sin fricción ni formularios de registro */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 pt-4 sm:pt-5">
        {activeTab === 'gallery' && (
          <div className="space-y-4">
            <div className="glass-bevel rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-slate-100">
                  Fiesta de Fin de Año · Solcan Lab
                </p>
                <p className="text-[11px] sm:text-xs text-slate-300/80">
                  Sube tus mejores momentos de la noche y vota con ♥
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className="btn-glass-crimson text-xs font-bold px-4 py-2 rounded-full inline-flex items-center gap-1.5 shrink-0"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Subir foto</span>
              </button>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-6 sm:gap-x-6 sm:gap-y-8 pt-3 pb-24">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="polaroid animate-pulse pb-12"
                    style={{ '--tilt': `${idx % 2 === 0 ? -2 : 2}deg` }}
                  >
                    <div className="polaroid-photo aspect-square" />
                  </div>
                ))}
              </div>
            ) : (
              <SharedAlbumView
                photos={photos}
                guestToken={guestSession.guestToken}
                sortMode={sortMode}
                onChangeSortMode={setSortMode}
                onOpenPhoto={(photoId, currentList) =>
                  setLightboxState({ photoId, list: currentList })
                }
                onToggleLike={handleToggleLike}
                onGoUpload={() => setActiveTab('upload')}
                onOpenCollage={() => setShowCollage(true)}
              />
            )}
          </div>
        )}

        {activeTab === 'upload' && (
          <UploadView
            myPhotosCount={myPhotosCount}
            maxQuota={MAX_PHOTOS_PER_GUEST}
            onUploadBatch={handleUploadBatch}
            onGoGallery={() => setActiveTab('gallery')}
          />
        )}
      </main>

      {/* Barra flotante inferior de cristal líquido biselado */}
      <BottomNavPill
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        myPhotosCount={myPhotosCount}
        maxQuota={MAX_PHOTOS_PER_GUEST}
      />

      {/* Visor inmersivo en calidad 100% original */}
      {activeLightboxPhoto && (
        <PhotoLightbox
          photo={activeLightboxPhoto}
          photoList={lightboxState.list.length > 0 ? lightboxState.list : photos}
          guestSession={guestSession}
          onClose={() => setLightboxState({ photoId: null, list: [] })}
          onSelectPhotoId={(nextId) =>
            setLightboxState((prev) => ({ ...prev, photoId: nextId }))
          }
          onToggleLike={handleToggleLike}
          onAddComment={handleAddComment}
          onDeletePhoto={handleDeleteOwn}
        />
      )}

      {/* Generador de Postal Collage HD descargable */}
      {showCollage && (
        <CollageModal
          photos={photos}
          onClose={() => setShowCollage(false)}
        />
      )}
    </div>
  );
}
