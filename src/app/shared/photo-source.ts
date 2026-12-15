import { wikimediaSrcset } from './wikimedia-image';

export interface PhotoMedia {
  src: string;
  srcset: string;
  width: number;
  height: number;
}

export interface PhotoSource {
  src: string;
  srcset: string | null;
  width: number | null;
  height: number | null;
  selfHosted: boolean;
}

export function photoSource(
  url: string | null | undefined,
  media: PhotoMedia | null | undefined,
): PhotoSource | null {
  const original = url?.trim() ?? '';
  if (!original) return null;
  if (media) {
    return {
      src: media.src,
      srcset: media.srcset,
      width: media.width,
      height: media.height,
      selfHosted: true,
    };
  }
  return {
    src: original,
    srcset: wikimediaSrcset(original),
    width: null,
    height: null,
    selfHosted: false,
  };
}
