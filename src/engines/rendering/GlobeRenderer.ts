import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import worldAtlas from "world-atlas/countries-110m.json";
import { COUNTRIES_DATA, OCEAN_REGIONS, type CountryFact, type OceanRegion } from "@/content/geography-data";

export type GlobeLayer = "terrain" | "political" | "climate" | "population";

interface GeoFeature {
  id?: string | number;
  properties?: { name?: string };
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
}

let cachedFeatures: GeoFeature[] | null = null;

export function getWorldCountryFeatures(): GeoFeature[] {
  if (cachedFeatures) return cachedFeatures;
  const topo = worldAtlas as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const geo = feature(topo, topo.objects.countries) as unknown as {
    features: GeoFeature[];
  };
  cachedFeatures = geo.features;
  return cachedFeatures;
}

function pointInRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0],
      yi = ring[i][1];
    const xj = ring[j][0],
      yj = ring[j][1];
    const intersect =
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInPolygon(lon: number, lat: number, rings: number[][][]): boolean {
  if (!rings.length || !pointInRing(lon, lat, rings[0])) return false;
  for (let i = 1; i < rings.length; i++) {
    if (pointInRing(lon, lat, rings[i])) return false;
  }
  return true;
}

export interface GeoLookupHit {
  type: "country" | "ocean";
  id: string;
  name: string;
  fact?: CountryFact;
  ocean?: OceanRegion;
  lat: number;
  lon: number;
}

/**
 * Performs exact point-in-polygon lookup against Natural Earth 110m world geometry.
 */
export function lookupLocationAtLatLon(lat: number, lon: number): GeoLookupHit {
  const features = getWorldCountryFeatures();
  for (const feat of features) {
    const geom = feat.geometry;
    let matched = false;
    if (geom.type === "Polygon") {
      matched = pointInPolygon(lon, lat, geom.coordinates as number[][][]);
    } else if (geom.type === "MultiPolygon") {
      for (const poly of geom.coordinates as number[][][][]) {
        if (pointInPolygon(lon, lat, poly)) {
          matched = true;
          break;
        }
      }
    }

    if (matched) {
      const idStr = String(feat.id ?? "").padStart(3, "0");
      const fact = COUNTRIES_DATA.find((c) => c.id === idStr);
      return {
        type: "country",
        id: idStr,
        name: fact?.name ?? feat.properties?.name ?? "Land Region",
        fact,
        lat: Math.round(lat * 10) / 10,
        lon: Math.round(lon * 10) / 10,
      };
    }
  }

  // Ocean fallback by latitude & longitude zones
  let ocean = OCEAN_REGIONS[0];
  if (lat > 66) {
    ocean = OCEAN_REGIONS.find((o) => o.id === "arctic") ?? ocean;
  } else if (lon > -70 && lon < 20) {
    ocean = OCEAN_REGIONS.find((o) => o.id === "atlantic") ?? ocean;
  } else if (lon >= 20 && lon <= 120 && lat < 25) {
    ocean = OCEAN_REGIONS.find((o) => o.id === "indian") ?? ocean;
  } else {
    ocean = OCEAN_REGIONS.find((o) => o.id === "pacific") ?? ocean;
  }

  return {
    type: "ocean",
    id: ocean.id,
    name: ocean.name,
    ocean,
    lat: Math.round(lat * 10) / 10,
    lon: Math.round(lon * 10) / 10,
  };
}

/**
 * Generates an equirectangular 2048x1024 HTML5 canvas texture from real Natural Earth country polygons
 * styled dynamically for Terrain, Political, Climate Zones, or Population Density layers.
 */
export function buildEarthLayerCanvas(
  layer: GlobeLayer,
  highlightedCountryId?: string | null
): HTMLCanvasElement {
  const w = 1536;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Base Ocean Gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (layer === "climate") {
    oceanGrad.addColorStop(0, "#bae6fd");
    oceanGrad.addColorStop(0.5, "#0284c7");
    oceanGrad.addColorStop(1, "#bae6fd");
  } else if (layer === "population") {
    oceanGrad.addColorStop(0, "#0f172a");
    oceanGrad.addColorStop(1, "#1e293b");
  } else {
    oceanGrad.addColorStop(0, "#1d4ed8");
    oceanGrad.addColorStop(0.5, "#0ea5e9");
    oceanGrad.addColorStop(1, "#1d4ed8");
  }
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle latitude/longitude grid lines
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let lon = -150; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Equator accent
  ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const features = getWorldCountryFeatures();
  const politicalPalette = [
    "#34d399",
    "#fbbf24",
    "#f472b6",
    "#60a5fa",
    "#a78bfa",
    "#fb923c",
  ];

  const project = (lon: number, lat: number) => [
    ((lon + 180) / 360) * w,
    ((90 - lat) / 180) * h,
  ];

  const drawPolygonRings = (rings: number[][][]) => {
    ctx.beginPath();
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i++) {
        const [px, py] = project(ring[i][0], ring[i][1]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
  };

  features.forEach((feat, idx) => {
    const idStr = String(feat.id ?? "").padStart(3, "0");
    const isHighlighted = highlightedCountryId && idStr === highlightedCountryId;

    let fill = "#22c55e";
    if (isHighlighted) {
      fill = "#facc15";
    } else if (layer === "political") {
      fill = politicalPalette[idx % politicalPalette.length];
    } else if (layer === "climate") {
      // Sample rough centroid latitude from first coordinate
      const firstCoord =
        feat.geometry.type === "Polygon"
          ? (feat.geometry.coordinates as number[][][])[0][0]
          : (feat.geometry.coordinates as number[][][][])[0][0][0];
      const latAbs = Math.abs(firstCoord?.[1] ?? 20);
      if (latAbs < 20) fill = "#16a34a"; // Tropical
      else if (latAbs < 35) fill = "#eab308"; // Arid/Subtropical
      else if (latAbs < 58) fill = "#4ade80"; // Temperate
      else fill = "#e2e8f0"; // Polar/Boreal
    } else if (layer === "population") {
      const highPop = ["356", "156", "840", "360", "586", "076", "566", "050", "608", "392"];
      const medPop = ["250", "276", "826", "484", "818", "404", "704", "764"];
      if (highPop.includes(idStr)) fill = "#ef4444";
      else if (medPop.includes(idStr)) fill = "#f97316";
      else fill = "#334155";
    } else {
      // Terrain look
      const firstCoord =
        feat.geometry.type === "Polygon"
          ? (feat.geometry.coordinates as number[][][])[0][0]
          : (feat.geometry.coordinates as number[][][][])[0][0][0];
      const latAbs = Math.abs(firstCoord?.[1] ?? 25);
      fill = latAbs > 65 ? "#f1f5f9" : latAbs < 18 ? "#15803d" : "#4d7c0f";
    }

    ctx.fillStyle = fill;
    ctx.strokeStyle = isHighlighted
      ? "#ffffff"
      : layer === "political"
      ? "#1e293b"
      : "rgba(255,255,255,0.4)";
    ctx.lineWidth = isHighlighted ? 2.5 : 0.8;

    if (feat.geometry.type === "Polygon") {
      drawPolygonRings(feat.geometry.coordinates as number[][][]);
      ctx.fill();
      ctx.stroke();
    } else if (feat.geometry.type === "MultiPolygon") {
      for (const poly of feat.geometry.coordinates as number[][][][]) {
        drawPolygonRings(poly);
        ctx.fill();
        ctx.stroke();
      }
    }
  });

  return canvas;
}
