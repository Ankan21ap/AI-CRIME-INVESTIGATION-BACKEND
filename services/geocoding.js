const axios = require("axios");

async function getCoordinates(location) {
  if (!location) {
    return { latitude: 22.5726, longitude: 88.3639 };
  }

  // 1. Try Google Maps Geocoding if API key exists
  const googleApiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (googleApiKey && !googleApiKey.startsWith("AQ.")) { // Check if valid Google Maps key (Gemini keys usually start with AQ)
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        location
      )}&key=${googleApiKey}`;
      const response = await axios.get(url);
      if (response.data.status === "OK" && response.data.results.length > 0) {
        const place = response.data.results[0].geometry.location;
        return { latitude: place.lat, longitude: place.lng };
      }
    } catch (err) {
      console.warn("Google Maps Geocoding failed, trying fallback:", err.message);
    }
  }

  // 2. Fallback to OpenStreetMap Nominatim API (Free, no API key required)
  try {
    const osmUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location)}`;
    const response = await axios.get(osmUrl, {
      headers: { "User-Agent": "CrimeInvestigationApp/1.0" }
    });
    if (response.data && response.data.length > 0) {
      return {
        latitude: parseFloat(response.data[0].lat),
        longitude: parseFloat(response.data[0].lon)
      };
    }
  } catch (err) {
    console.warn("OSM Geocoding failed:", err.message);
  }

  // 3. Fallback to default coordinates if geocoding fails
  return { latitude: 22.5726, longitude: 88.3639 };
}

module.exports = { getCoordinates };