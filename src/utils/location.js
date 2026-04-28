/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} Distance in meters
 */
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c * 1000; // Convert to meters
  return distance;
};

/**
 * Check if a point is within a geofence
 * @param {number} userLat - User's latitude
 * @param {number} userLon - User's longitude
 * @param {number} centerLat - Geofence center latitude
 * @param {number} centerLon - Geofence center longitude
 * @param {number} radiusMeters - Geofence radius in meters
 * @param {number} toleranceMeters - Tolerance for GPS accuracy
 * @returns {object} Object with isInside and distance
 */
export const isPointInGeofence = (
  userLat,
  userLon,
  centerLat,
  centerLon,
  radiusMeters,
  toleranceMeters = 10,
) => {
  const distance = calculateDistance(userLat, userLon, centerLat, centerLon);
  return {
    isInside: distance <= radiusMeters + toleranceMeters,
    distance: Math.round(distance),
    tolerance: toleranceMeters,
  };
};

/**
 * Validate GPS coordinates
 * @param {number} latitude - Latitude to validate
 * @param {number} longitude - Longitude to validate
 * @returns {boolean} True if valid coordinates
 */
export const validateCoordinates = (latitude, longitude) => {
  const lat = parseFloat(latitude);
  const lon = parseFloat(longitude);

  return (
    !isNaN(lat) &&
    !isNaN(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
};

/**
 * Check if GPS position seems spoofed based on movement
 * @param {object} previousLocation - Previous location {lat, lon, time}
 * @param {object} currentLocation - Current location {lat, lon, time}
 * @param {number} maxSpeedKmh - Maximum realistic speed
 * @returns {object} Object with isSpoofed and actualSpeed
 */
export const detectLocationSpoofing = (
  previousLocation,
  currentLocation,
  maxSpeedKmh = 50,
) => {
  if (!previousLocation || !currentLocation) {
    return { isSpoofed: false, actualSpeed: null };
  }

  const distance = calculateDistance(
    previousLocation.lat,
    previousLocation.lon,
    currentLocation.lat,
    currentLocation.lon,
  );

  const timeDiffSeconds = (currentLocation.time - previousLocation.time) / 1000;
  const timeDiffHours = timeDiffSeconds / 3600;

  const actualSpeedKmh =
    timeDiffHours > 0 ? distance / 1000 / timeDiffHours : 0;
  const isSpoofed = actualSpeedKmh > maxSpeedKmh;

  return {
    isSpoofed,
    actualSpeed: Math.round(actualSpeedKmh),
    distance: Math.round(distance),
    timeDiffSeconds,
  };
};

/**
 * Get bearing between two points
 * @param {number} lat1 - First latitude
 * @param {number} lon1 - First longitude
 * @param {number} lat2 - Second latitude
 * @param {number} lon2 - Second longitude
 * @returns {number} Bearing in degrees (0-360)
 */
export const getBearing = (lat1, lon1, lat2, lon2) => {
  const y =
    Math.sin((lon2 - lon1) * (Math.PI / 180)) *
    Math.cos(lat2 * (Math.PI / 180));
  const x =
    Math.cos(lat1 * (Math.PI / 180)) * Math.sin(lat2 * (Math.PI / 180)) -
    Math.sin(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.cos((lon2 - lon1) * (Math.PI / 180));
  const bearing = (Math.atan2(y, x) * 180) / Math.PI;
  return (bearing + 360) % 360;
};

/**
 * Generate coordinates nearby for testing
 * @param {number} centerLat - Center latitude
 * @param {number} centerLon - Center longitude
 * @param {number} radiusMeters - Radius in meters
 * @returns {object} Random coordinates within radius
 */
export const generateRandomCoordinatesWithinRadius = (
  centerLat,
  centerLon,
  radiusMeters,
) => {
  const radius = radiusMeters / 111000; // Convert meters to degrees (approximately)
  const u = Math.random();
  const v = Math.random();
  const w = radius * Math.sqrt(u);
  const t = 2 * Math.PI * v;

  const latitude = centerLat + w * Math.cos(t);
  const longitude =
    centerLon + (w * Math.sin(t)) / Math.cos(centerLat * (Math.PI / 180));

  return { latitude, longitude };
};

/**
 * Format location for display
 * @param {object} location - Location object {latitude, longitude}
 * @returns {string} Formatted location string
 */
export const formatLocation = (location) => {
  if (!location || !location.latitude || !location.longitude) {
    return "Unknown Location";
  }
  return `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
};

export default {
  calculateDistance,
  isPointInGeofence,
  validateCoordinates,
  detectLocationSpoofing,
  getBearing,
  generateRandomCoordinatesWithinRadius,
  formatLocation,
};
