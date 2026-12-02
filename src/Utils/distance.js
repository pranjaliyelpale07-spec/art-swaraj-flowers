/**
 * Calculate the great-circle distance between two coordinates using the Haversine formula.
 * @param {number} lat1
 * @param {number} lon1
 * @param {number} lat2
 * @param {number} lon2
 * @returns {number} Distance in kilometers rounded to 2 decimal places
 */
export function calculateHaversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth mean radius in km

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function isValidCoordinate(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Extracts latitude and longitude from a Google Maps URL or raw "lat, lng" string.
 */
export function parseGoogleMapsCoords(input) {
  const raw = String(input || '').trim();
  if (!raw) return null;

  const patterns = [
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|ll|destination|center)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/,
  ];

  for (const regex of patterns) {
    const match = raw.match(regex);
    if (match) {
      const lat = Number(match[1]);
      const lng = Number(match[2]);
      if (isValidCoordinate(lat, lng)) {
        return { lat, lng, label: `Coordinates (${lat.toFixed(5)}, ${lng.toFixed(5)})` };
      }
    }
  }
  return null;
}

/**
 * Resolves coordinates from a Google Maps link, raw coordinates, or address query
 * using OpenStreetMap Nominatim with Komoot Photon fallback.
 */
export async function geocodeAddressQuery(queryStr) {
  const clean = String(queryStr || '').trim();
  if (!clean) return null;

  const direct = parseGoogleMapsCoords(clean);
  if (direct) return direct;

  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(clean)}`
    );
    if (resp.ok) {
      const data = await resp.json();
      if (Array.isArray(data) && data.length > 0) {
        const lat = Number(data[0].lat);
        const lng = Number(data[0].lon);
        if (isValidCoordinate(lat, lng)) {
          return { lat, lng, label: data[0].display_name || clean };
        }
      }
    }
  } catch {
    // Fall back to Photon below
  }

  try {
    const resp = await fetch(
      `https://photon.komoot.io/api/?limit=1&q=${encodeURIComponent(clean)}`
    );
    if (resp.ok) {
      const data = await resp.json();
      const feat = data?.features?.[0];
      const coords = feat?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        const lng = Number(coords[0]);
        const lat = Number(coords[1]);
        if (isValidCoordinate(lat, lng)) {
          const props = feat.properties || {};
          const label = [props.name, props.city || props.county, props.state, props.postcode]
            .filter(Boolean)
            .join(', ');
          return { lat, lng, label: label || clean };
        }
      }
    }
  } catch {
    // Ignore and return null
  }

  return null;
}
