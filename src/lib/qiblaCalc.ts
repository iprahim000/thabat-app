/**
 * Qibla Bearing and Distance Calculation
 * Kaaba coordinates: 21.4225° N, 39.8262° E
 */

// Calculate true Qibla direction from observer to Kaaba (21.4225° N, 39.8262° E)
export function calculateQiblaBearing(lat: number, lng: number): number {
  const makkahLat = (21.4225 * Math.PI) / 180;
  const makkahLng = (39.8262 * Math.PI) / 180;
  const userLatRad = (lat * Math.PI) / 180;
  const userLngRad = (lng * Math.PI) / 180;

  const deltaLng = makkahLng - userLngRad;
  const y = Math.sin(deltaLng);
  const x =
    Math.cos(userLatRad) * Math.tan(makkahLat) -
    Math.sin(userLatRad) * Math.cos(deltaLng);

  const qibla = (Math.atan2(y, x) * 180) / Math.PI;
  return (qibla + 360) % 360;
}

// Calculate great circle distance to Makkah in kilometers
export function calculateMakkahDistanceKm(lat: number, lng: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((21.4225 - lat) * Math.PI) / 180;
  const dLng = ((39.8262 - lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat * Math.PI) / 180) *
      Math.cos((21.4225 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}
