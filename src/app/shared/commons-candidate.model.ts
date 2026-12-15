export type PhotoSource = 'commons' | 'inaturalist';

export interface CommonsPhotoCandidate {
  fileName: string;
  title: string;
  url: string;
  thumbnailUrl: string | null;
  width: number;
  height: number;
  attribution: string | null;
  sourcePageUrl: string | null;
  licenseName: string;
  licenseUrl: string | null;
  licenseId: string | null;
  usedOnAnimal: { id: number; commonName: string } | null;
}

export interface CommonsPhotoCandidatesResponse {
  source?: PhotoSource;
  category: string | null;
  categoryUrl: string | null;
  categoryFound: boolean;
  categorySource: string | null;
  subcategoryCount: number;
  totalFiles: number;
  candidates: CommonsPhotoCandidate[];
  nextCursor: string | null;
  hidden: { licence: number; notPhoto: number };
}
