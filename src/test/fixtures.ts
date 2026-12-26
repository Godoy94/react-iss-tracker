export function rawPosition(overrides: Record<string, unknown> = {}) {
  return {
    name: "iss",
    id: 25544,
    latitude: -23.5505,
    longitude: -46.6333,
    altitude: 419.0443,
    velocity: 27601.0763,
    visibility: "daylight",
    footprint: 4502.598,
    timestamp: 1798308386,
    daynum: 2461401.25,
    solar_lat: -23.34,
    solar_lon: 268.55,
    units: "kilometers",
    ...overrides,
  };
}

export function rawHistory(count = 6, start = 1798308000) {
  return Array.from({ length: count }, (_, i) =>
    rawPosition({
      timestamp: start + i * 300,
      latitude: -20 + i * 5,
      longitude: 170 + i * 5 > 180 ? 170 + i * 5 - 360 : 170 + i * 5,
      altitude: 418 + i * 0.5,
      visibility: i % 2 === 0 ? "daylight" : "eclipsed",
    }),
  );
}
