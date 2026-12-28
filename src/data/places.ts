import type { PhotoId } from "./photos";
import type { MountainSlug, SourceId } from "./mountains";

export const placeIds = ["ta-pa", "tuc-dup", "soai-so", "van-linh", "phat-lon", "xa-ton", "tra-su"] as const;
export type PlaceId = (typeof placeIds)[number];

/** Communes follow Resolution 1654/NQ-UBTVQH15 (2025), checked against OpenStreetMap boundaries. */
export const places: Record<PlaceId, { commune: string; lat: number; lon: number; photo: PhotoId | null; near: MountainSlug; source: SourceId }> = {
  "ta-pa": { commune: "Tri Tôn", lat: 10.4135, lon: 104.9885, photo: "ta-pa-lake", near: "co-to", source: "vnexpressTaPa" },
  "tuc-dup": { commune: "Ô Lâm", lat: 10.3622, lon: 104.9803, photo: "tuc-dup", near: "co-to", source: "wikiCoTo" },
  "soai-so": { commune: "Tri Tôn", lat: 10.3914, lon: 105.0001, photo: null, near: "co-to", source: "wikiCoTo" },
  "van-linh": { commune: "Núi Cấm", lat: 10.503, lon: 104.9809, photo: "van-linh", near: "cam", source: "wikiVanLinh" },
  "phat-lon": { commune: "Núi Cấm", lat: 10.5037, lon: 104.9853, photo: "phat-lon", near: "cam", source: "baoQuocTe" },
  "xa-ton": { commune: "Tri Tôn", lat: 10.4235, lon: 105.0004, photo: "xa-ton", near: "co-to", source: "wikiXaTon" },
  "tra-su": { commune: "An Cư", lat: 10.585, lon: 105.058, photo: "tra-su", near: "ket", source: "wikiTraSu" },
};
