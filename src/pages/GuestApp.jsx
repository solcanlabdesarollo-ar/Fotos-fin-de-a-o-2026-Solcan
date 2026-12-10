import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Tv, Shield, Sparkles } from 'lucide-react';
import { loadGuestSession, saveGuestSession } from '../lib/guestSession.js';
import {
  fetchAlbumState,
  upsertGuestIdentity,
  uploadPreparedPhotosBatch,
  togglePhotoLike,
  addPhotoComment,
  deleteOwnPhoto,
  subscribeToAlbumChanges,
  MAX_PHOTOS_PER_GUEST
} from '../lib/storageEngine.js';
import WelcomeFormCard from '../components/WelcomeFormCard.jsx';
import SharedAlbumView from '../components/SharedAlbumView.jsx';
import UploadView from '../components/UploadView.jsx';
import GuestProfileView from '../components/GuestProfileView.jsx';
import BottomNavPill from '../components/BottomNavPill.jsx';
import PhotoLightbox from '../components/PhotoLightbox.jsx';
import CollageModal from '../components/CollageModal.jsx';

export default function GuestApp({ onNavigate }) {
  const [guestSession, setGuestSession] = useState(() => loadGuestSession());
  const [activeTab, setActiveTab] = useState('gallery'); // 'gallery' | 'upload' | 'profile'
  const [photos, setPhotos] = useState([]);
  const [mesas, setMesas] = useState([]);
  const [loading, setLoading] = useState(true);

  const [mesaFilter, setMesaFilter] = useState('Todas');
  const [sortMode, setSortMode] = useState('recent');
  const [lightboxState, setLightboxState] = useState({ photoId: null, list: [] });
  const [showCollage, setShowCollage] = useState(false);
  const [promptRegister, setPromptRegister] = useState(false);

  const refreshAlbum = useCallback(async () => {
    try {
      const data = await fetchAlbumState(guestSession.guestToken, false);
      setPhotos(data.photos || []);
      setMesas(data.mesas || []);
    } catch (_err) {
      // Silencioso en reintentos de fondo
    } finally {
      setLoading(false);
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

  const handleSaveIdentity = async ({ mesaName }) => {
    const nextSession = saveGuestSession({ displayName: mesaName, mesaName });
    setGuestSession(nextSession);
    setPromptRegister(false);
    await upsertGuestIdentity(nextSession);
    await refreshAlbum();
  };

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
    if (!guestSession.mesaName) {
      setLightboxState({ photoId: null, list: [] });
      setActiveTab('gallery');
      setPromptRegister(true);
      return;
    }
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
      : activeTab === 'profile'
        ? 'Mis Recuerdos'
        : 'Álbum de Gala';

  return (
    <div className="gala-shell min-h-screen flex flex-col">
      {/* Encabezado de cristal biselado translúcido */}
      <header className="glass-header sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className="flex items-center gap-2.5 text-left group"
          >
            <span className="badge-glass-gala inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.16em]">
              <Sparkles className="w-3.5 h-3.5 text-[#F8E8B8]" />
              <span>Solcan Lab</span>
            </span>
            <span className="hidden md:inline text-xs text-stone-300/80 font-medium tracking-wide">
              Gala Fin de Año 2026
            </span>
          </button>

          <h1 className="font-script italic text-xl sm:text-2xl font-semibold tracking-wide bg-gradient-to-b from-white via-[#FDF3DC] to-[#DFB960] bg-clip-text text-transparent truncate drop-shadow-sm">
            {headerTitle}
          </h1>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/tv')}
              title="Modo Pantalla en Vivo / Proyector"
              className="btn-glass-crystal hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full"
            >
              <Tv className="w-3.5 h-3.5 text-[#F8E8B8]" />
              <span>Mural TV</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              title="Panel de Anfitrión y QR Imprimible"
              className="btn-glass-crystal inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full"
            >
              <Shield className="w-3.5 h-3.5 text-[#F8E8B8]" />
              <span className="hidden sm:inline">Anfitrión</span>
            </button>
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 pt-4 sm:pt-5">
        {activeTab === 'gallery' && (
          <div className="space-y-4">
            <WelcomeFormCard
              guestSession={guestSession}
              existingMesas={mesas}
              onSaveIdentity={handleSaveIdentity}
              onGoUpload={() => setActiveTab('upload')}
              forceExpanded={promptRegister}
            />

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 pb-24">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="glass-bevel rounded-[22px] animate-pulse aspect-[3/4]"
                  />
                ))}
              </div>
            ) : (
              <SharedAlbumView
                photos={photos}
                mesas={mesas}
                mesaFilter={mesaFilter}
                onChangeMesaFilter={setMesaFilter}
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
            guestSession={guestSession}
            existingMesas={mesas}
            onSaveIdentity={handleSaveIdentity}
            myPhotosCount={myPhotosCount}
            maxQuota={MAX_PHOTOS_PER_GUEST}
            onUploadBatch={handleUploadBatch}
            onGoGallery={() => setActiveTab('gallery')}
          />
        )}

        {activeTab === 'profile' && (
          <GuestProfileView
            guestSession={guestSession}
            existingMesas={mesas}
            onSaveIdentity={handleSaveIdentity}
            photos={photos}
            maxQuota={MAX_PHOTOS_PER_GUEST}
            onOpenPhoto={(photoId, currentList) =>
              setLightboxState({ photoId, list: currentList })
            }
            onDeleteOwnPhoto={handleDeleteOwn}
            onGoUpload={() => setActiveTab('upload')}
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
          mesaFilter={mesaFilter}
          onClose={() => setShowCollage(false)}
        />
      )}
    </div>
  );
}
