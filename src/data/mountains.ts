import terrain from "./terrain.json";
import type { PhotoId } from "./photos";

export const mountainSlugs = ["cam", "dai-nam-gieng", "co-to", "dai", "tuong", "ket", "nuoc"] as const;
export type MountainSlug = (typeof mountainSlugs)[number];

export interface Mountain {
  slug: MountainSlug;
  hanViet: string;
  /** Headline elevation in metres. Other published figures live in `altElevations`. */
  elevation: number;
  altElevations: { value: number; source: SourceId }[];
  photo: PhotoId;
  gallery: PhotoId[];
  sources: SourceId[];
}

export const sources = {
  osm: { label: "OpenStreetMap", url: "https://www.openstreetmap.org/#map=12/10.495/104.96" },
  tiles: { label: "Terrain Tiles, AWS Open Data (SRTM)", url: "https://registry.opendata.aws/terrain-tiles/" },
  resolution: { label: "Nghị quyết 1654/NQ-UBTVQH15", url: "https://hoatieu.vn/phap-luat/nghi-quyet-1654-nq-ubtvqh15-2025-233557" },
  wikiBayNui: { label: "Wikipedia: Bảy Núi", url: "https://vi.wikipedia.org/wiki/B%E1%BA%A3y_N%C3%BAi" },
  wikiCam: { label: "Wikipedia: Núi Cấm", url: "https://vi.wikipedia.org/wiki/N%C3%BAi_C%E1%BA%A5m" },
  wikiDaiNamGieng: { label: "Wikipedia: Núi Dài Năm Giếng", url: "https://vi.wikipedia.org/wiki/N%C3%BAi_D%C3%A0i_N%C4%83m_Gi%E1%BA%BFng" },
  wikiCoTo: { label: "Wikipedia: Núi Cô Tô", url: "https://vi.wikipedia.org/wiki/N%C3%BAi_C%C3%B4_T%C3%B4" },
  wikiDai: { label: "Wikipedia: Núi Dài", url: "https://vi.wikipedia.org/wiki/N%C3%BAi_D%C3%A0i" },
  wikiTuong: { label: "Wikipedia: Núi Tượng", url: "https://vi.wikipedia.org/wiki/N%C3%BAi_T%C6%B0%E1%BB%A3ng" },
  wikiKet: { label: "Wikipedia: Núi Két", url: "https://vi.wikipedia.org/wiki/N%C3%BAi_K%C3%A9t" },
  wikiNuoc: { label: "Wikipedia: Núi Nước", url: "https://vi.wikipedia.org/wiki/N%C3%BAi_N%C6%B0%E1%BB%9Bc" },
  wikiVanLinh: { label: "Wikipedia: Chùa Vạn Linh", url: "https://vi.wikipedia.org/wiki/Ch%C3%B9a_V%E1%BA%A1n_Linh" },
  wikiXaTon: { label: "Wikipedia: Chùa Xà Tón", url: "https://vi.wikipedia.org/wiki/Ch%C3%B9a_X%C3%A0_T%C3%B3n" },
  wikiTraSu: { label: "Wikipedia: Rừng tràm Trà Sư", url: "https://vi.wikipedia.org/wiki/R%E1%BB%ABng_tr%C3%A0m_Tr%C3%A0_S%C6%B0" },
  wikiDuaBo: { label: "Wikipedia: Lễ hội đua bò Bảy Núi", url: "https://vi.wikipedia.org/wiki/L%E1%BB%85_h%E1%BB%99i_%C4%91ua_b%C3%B2_B%E1%BA%A3y_N%C3%BAi" },
  wikiTuAn: { label: "Wikipedia: Tứ Ân Hiếu Nghĩa", url: "https://vi.wikipedia.org/wiki/T%E1%BB%A9_%C3%82n_Hi%E1%BA%BFu_Ngh%C4%A9a" },
  baoQuocTe: { label: "Báo Quốc tế: Lên non xây tượng Phật", url: "https://baoquocte.vn/len-non-xay-tuong-phat-6862.html" },
  nguoiQuanSat: { label: "Người Quan Sát: núi Cô Tô", url: "https://nguoiquansat.vn/ngon-nui-cao-hon-600m-co-tang-da-phat-ra-tieng-chuong-chua-duoc-menh-danh-dep-nhat-cum-that-son-120382.html" },
  vnexpressTaPa: { label: "VnExpress: Tà Pạ", url: "https://vnexpress.net/ta-pa-xanh-muot-trong-mua-lua-moi-3998002.html" },
} as const;
export type SourceId = keyof typeof sources;

export const mountains: Record<MountainSlug, Mountain> = {
  cam: { slug: "cam", hanViet: "Thiên Cấm Sơn", elevation: 705, altElevations: [{ value: 716, source: "baoQuocTe" }], photo: "maitreya", gallery: ["van-linh", "phat-lon", "van-linh-tower"], sources: ["wikiCam", "wikiVanLinh", "baoQuocTe", "osm"] },
  "dai-nam-gieng": { slug: "dai-nam-gieng", hanViet: "Ngũ Hồ Sơn", elevation: 265, altElevations: [], photo: "palm-fields", gallery: ["nam-can", "paddy-stream"], sources: ["wikiDaiNamGieng", "wikiBayNui", "osm"] },
  "co-to": { slug: "co-to", hanViet: "Phụng Hoàng Sơn", elevation: 614, altElevations: [], photo: "ta-pa-view", gallery: ["tuc-dup", "poles", "ta-pa-lake"], sources: ["wikiCoTo", "nguoiQuanSat", "osm"] },
  dai: { slug: "dai", hanViet: "Ngọa Long Sơn", elevation: 554, altElevations: [{ value: 580, source: "wikiDai" }], photo: "ta-miet", gallery: ["buffalo", "dusk-field"], sources: ["wikiDai", "osm"] },
  tuong: { slug: "tuong", hanViet: "Liên Hoa Sơn", elevation: 145, altElevations: [], photo: "tam-buu", gallery: ["phi-lai"], sources: ["wikiTuong", "wikiTuAn", "osm"] },
  ket: { slug: "ket", hanViet: "Anh Vũ Sơn", elevation: 266, altElevations: [{ value: 225, source: "wikiKet" }], photo: "ket-rock", gallery: ["nam-can", "palms-sunset"], sources: ["wikiKet", "osm"] },
  nuoc: { slug: "nuoc", hanViet: "Thủy Đài Sơn", elevation: 54, altElevations: [], photo: "flood-trees", gallery: ["flood-gold", "flood-storm"], sources: ["wikiNuoc", "osm"] },
};

export const geo = terrain.mountains;
export const route = { ...terrain.route, order: terrain.route.order as MountainSlug[] };
export const isMountain = (slug: string): slug is MountainSlug => mountainSlugs.includes(slug as MountainSlug);
