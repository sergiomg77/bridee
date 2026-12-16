// Types shared by the try-on worker and service.

export interface ImageInput {
  base64: string;
  mimeType: string;
}

export interface ImageOutput {
  base64: string;
  mimeType: string;
}

// Catalogue facts about the dress, read from public.dresses.
// Every field is optional: boutiques fill in what they know.
export interface DressSpec {
  title: string | null;
  silhouette: string | null;
  neckline: string | null;
  sleeve: string | null;
  back_style: string | null;
  length: string | null;
  train: string | null;
  color_name: string | null;
  fabric: string[] | null;
  details: string[] | null;
}

export interface TryOnInput {
  person: ImageInput;
  // First image is the photo the bride picked; the rest are other views of the same dress.
  dressImages: ImageInput[];
  dress: DressSpec | null;
}
