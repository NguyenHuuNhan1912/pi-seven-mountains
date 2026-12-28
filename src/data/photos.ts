import data from "./photos.json";

export type PhotoId = keyof typeof data;
export interface Photo { src: string; width: number; height: number; blur: string; author: string; license: string; licenseUrl: string; source: string; title: string }
export const photos: Record<PhotoId, Photo> = data;

export type GalleryCategory = "mountain" | "dusk" | "temple" | "culture" | "water" | "above";
/** Order is editorial: it sets the rhythm of the asymmetric grid. */
export const galleryItems: { id: PhotoId; category: GalleryCategory }[] = [
  { id: "palms-sunset", category: "dusk" },
  { id: "ket-rock", category: "mountain" },
  { id: "ox-race", category: "culture" },
  { id: "flood-storm", category: "water" },
  { id: "van-linh", category: "temple" },
  { id: "tra-su", category: "above" },
  { id: "flood-trees", category: "dusk" },
  { id: "ta-pa-lake", category: "mountain" },
  { id: "xa-ton-stupas", category: "temple" },
  { id: "paddy-stream", category: "mountain" },
  { id: "palm-fruit", category: "culture" },
  { id: "flood-mountain", category: "water" },
  { id: "maitreya", category: "temple" },
  { id: "ta-pa-view", category: "above" },
  { id: "buffalo", category: "culture" },
  { id: "flood-gold", category: "dusk" },
  { id: "buddhas", category: "temple" },
  { id: "flood-canal", category: "water" },
];
