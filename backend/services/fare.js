const BASE_FARE = 50, FREE_KM = 2;
const RATES = { Mini: 12, Sedan: 15, SUV: 20 };
const fareFor = (type, km) => Math.round(BASE_FARE + Math.max(0, km - FREE_KM) * RATES[type]);

async function getRoute(pickup, drop) {
  const base = process.env.OSRM_URL || "https://router.project-osrm.org";
  const url = `${base}/route/v1/driving/${+pickup.lng},${+pickup.lat};${+drop.lng},${+drop.lat}?overview=full&geometries=geojson`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    const data = await res.json();
    const r = data.routes[0];
    const km = Math.round(r.distance / 10) / 100;
    if (!(km > 0)) throw new Error("empty route");
    return { distanceKm: km, path: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]) };
  } catch (e) {
    const error = new Error("Route nahi mil paya, dobara try karo");
    error.status = 502;
    error.expose = true;
    throw error;
  }
}

module.exports = { RATES, fareFor, getRoute };
