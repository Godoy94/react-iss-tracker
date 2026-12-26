export type Visibility = "daylight" | "eclipsed" | string;

export interface IssPosition {
  latitude: number;
  longitude: number;
  altitude: number;
  velocity: number;
  visibility: Visibility;
  footprint: number;
  solarLat: number;
  solarLon: number;
  timestamp: number;
}

export interface GeoPoint {
  lat: number;
  lon: number;
}
