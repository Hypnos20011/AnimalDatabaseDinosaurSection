import type { PhotoMedia } from '../shared/photo-source';

export interface FactSource {
  fact: string;
  sourceKind: string;
  datasetKey: string | null;
  label: string | null;
  sourceUrl: string | null;
  detail: string | null;
  licenceName: string | null;
  licenceUrl: string | null;
  citation: string | null;
  nonCommercialOnly: boolean | null;
}

export interface DinosaurImage {
  id: number;
  dinosaurId: number;
  kind: string;
  url: string;
  caption: string | null;
  attribution: string | null;
  sourcePageUrl: string | null;
  licenseName: string | null;
  licenseUrl: string | null;
  openverseId?: string | null;
  focusX: number | null;
  focusY: number | null;
  media: PhotoMedia | null;
  sortOrder: number;
  createdAt: string;
}

export interface Dinosaur {
  id: number;
  commonName: string;
  scientificName: string | null;
  nameMeaning: string | null;
  clade: string | null;
  family: string | null;
  group: string | null;
  period: string | null;
  periodStage: string | null;
  livedMyaMin: number | null;
  livedMyaMax: number | null;
  diet: string | null;
  locomotion: string | null;
  lengthMmMin: number | null;
  lengthMmMax: number | null;
  heightMmMin: number | null;
  heightMmMax: number | null;
  weightGramsMin: number | null;
  weightGramsMax: number | null;
  wingspanMmMin: number | null;
  wingspanMmMax: number | null;
  fossilAreas: string[];
  fossilRegion: string | null;
  discoveredYear: number | null;
  namedBy: string | null;
  extinctionYear: number | null;
  unknownFacts: string[];
  profile: string | null;
  sourceUrl: string | null;
  factSources?: FactSource[] | null;
  thumbnailUrl: string | null;
  thumbnail: PhotoMedia | null;
  thumbnailFocusX: number | null;
  thumbnailFocusY: number | null;
  status: string;
  submittedBy: string;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewDinosaurImage {
  kind: string;
  url: string;
  caption: string | null;
  attribution: string | null;
  sourcePageUrl: string | null;
  licenseName: string | null;
  licenseUrl: string | null;
  focusX: number | null;
  focusY: number | null;
}

export interface NewDinosaur {
  commonName: string;
  scientificName: string | null;
  nameMeaning: string | null;
  clade: string | null;
  family: string | null;
  group: string | null;
  period: string;
  periodStage: string | null;
  livedMyaMin: number | null;
  livedMyaMax: number | null;
  diet: string;
  locomotion: string;
  lengthMmMin: number | null;
  lengthMmMax: number | null;
  heightMmMin: number | null;
  heightMmMax: number | null;
  weightGramsMin: number | null;
  weightGramsMax: number | null;
  wingspanMmMin: number | null;
  wingspanMmMax: number | null;
  fossilAreas: string[];
  fossilRegion: string;
  discoveredYear: number | null;
  namedBy: string | null;
  extinctionYear: number | null;
  unknownFacts: string[];
  profile: string | null;
  sourceUrl: string | null;
  images: NewDinosaurImage[];
  factSources: FactSource[];
}

export interface DinosaurListFilters {
  period?: string | null;
  diet?: string | null;
  group?: string | null;
}
