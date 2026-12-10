/**
 * Agrupa fotografías cronológicamente en "Momentos" usando ventana deslizante (Gap Clustering).
 * Fotos tomadas con <= gapMinutes de diferencia entre sí se agrupan en el mismo bloque
 * para ver el mismo instante desde distintas mesas.
 */
export function clusterPhotosByMoment(photos = [], gapMinutes = 4) {
  if (!Array.isArray(photos) || photos.length === 0) {
    return [];
  }

  const gapMs = gapMinutes * 60 * 1000;
  const sorted = [...photos].sort(
    (a, b) => new Date(a.taken_at || a.created_at) - new Date(b.taken_at || b.created_at)
  );

  const clusters = [];
  let currentCluster = null;

  sorted.forEach((photo) => {
    const t = new Date(photo.taken_at || photo.created_at).getTime();
    if (!currentCluster) {
      currentCluster = {
        startTime: t,
        endTime: t,
        photos: [photo]
      };
      clusters.push(currentCluster);
      return;
    }

    if (t - currentCluster.endTime <= gapMs) {
      currentCluster.endTime = t;
      currentCluster.photos.push(photo);
    } else {
      currentCluster = {
        startTime: t,
        endTime: t,
        photos: [photo]
      };
      clusters.push(currentCluster);
    }
  });

  // Ordenar momentos del más reciente al más antiguo para la vista móvil
  return clusters
    .reverse()
    .map((cluster, idx) => {
      const startStr = formatTimeShort(cluster.startTime);
      const endStr = formatTimeShort(cluster.endTime);
      const uniqueMesas = Array.from(
        new Set(cluster.photos.map((p) => p.mesa_name).filter(Boolean))
      );
      const timeLabel = startStr === endStr ? startStr : `${startStr} – ${endStr}`;
      return {
        id: `moment-${cluster.startTime}-${idx}`,
        timeLabel,
        mesasCount: uniqueMesas.length,
        mesas: uniqueMesas,
        photos: cluster.photos
      };
    });
}

export function formatTimeShort(dateOrMs) {
  const d = new Date(dateOrMs);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('es-MX', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}
