import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { FactSource } from '../dinosaur-model/dinosaur.model';

export interface NameMatch {
  id: number;
  commonName: string;
  scientificName: string | null;
}

export interface ScientificNameCheck {
  exact: NameMatch | null;
  near: NameMatch[];
}

export interface DinosaurFormOptions {
  periods: string[];
  diets: string[];
  locomotions: string[];
  fossilAreas: { id: string; name: string }[];
}

export interface DinosaurImportDraft {
  commonName?: string | null;
  scientificName?: string | null;
  nameMeaning?: string | null;
  clade?: string | null;
  family?: string | null;
  group?: string | null;
  period?: string | null;
  periodStage?: string | null;
  livedMyaMin?: number | null;
  livedMyaMax?: number | null;
  diet?: string | null;
  locomotion?: string | null;
  lengthMmMin?: number | null;
  lengthMmMax?: number | null;
  heightMmMin?: number | null;
  heightMmMax?: number | null;
  weightGramsMin?: number | null;
  weightGramsMax?: number | null;
  wingspanMmMin?: number | null;
  wingspanMmMax?: number | null;
  fossilAreas?: string[] | null;
  fossilRegion?: string | null;
  discoveredYear?: number | null;
  namedBy?: string | null;
  extinctionYear?: number | null;
  profile?: string | null;
  funFact?: string | null;
  sourceUrl?: string | null;
  factSources?: FactSource[] | null;
  imageUrl?: string | null;
}

export interface DinosaurTrustedSuggestion {
  sourceLabel: string | null;
  sourceUrl: string | null;
  period: string | null;
  periodStage: string | null;
  livedMyaMin: number | null;
  livedMyaMax: number | null;
  fossilAreas: string[];
  fossilRegion: string | null;
  clade: string | null;
  family: string | null;
  diet: string | null;
  factSources: FactSource[];
}

export interface DinosaurTextDraftRequest {
  name?: string;
  commonName?: string;
  scientificName?: string;
  clade?: string;
}

export interface DinosaurTextDraft {
  profile: string | null;
  funFact: string | null;
}

export interface ImageCreditLookup {
  url: string;
  attribution: string | null;
  sourcePageUrl: string | null;
  licenseName: string | null;
  licenseUrl: string | null;
}

@Injectable({ providedIn: 'root' })
export class ExtinctAnimalFormService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/extinct`;

  checkScientificName(scientificName: string): Observable<ScientificNameCheck> {
    const params = new HttpParams().set('scientificName', scientificName);
    return this.http
      .get<ScientificNameCheck | NameMatch[]>(`${this.apiUrl}/check`, { params })
      .pipe(map(normalizeNameCheck));
  }

  getFormOptions(): Observable<DinosaurFormOptions> {
    return this.http.get<DinosaurFormOptions>(`${this.apiUrl}/form-options`);
  }

  importFromWikipedia(query: string): Observable<DinosaurImportDraft> {
    const params = new HttpParams().set('q', query);
    return this.http.get<DinosaurImportDraft>(`${this.apiUrl}/import/wikipedia`, { params });
  }

  getSuggestions(scientificName: string): Observable<DinosaurTrustedSuggestion[]> {
    const params = new HttpParams().set('scientificName', scientificName);
    return this.http
      .get<DinosaurTrustedSuggestion[] | { suggestions?: DinosaurTrustedSuggestion[] }>(
        `${this.apiUrl}/suggestions`,
        { params },
      )
      .pipe(map(normalizeSuggestions));
  }

  draftTexts(request: DinosaurTextDraftRequest): Observable<DinosaurTextDraft> {
    return this.http.post<DinosaurTextDraft>(`${this.apiUrl}/ai/text-draft`, request);
  }

  lookupImage(url: string): Observable<ImageCreditLookup> {
    const params = new HttpParams().set('url', url);
    return this.http.get<ImageCreditLookup>(`${environment.apiUrl}/images/lookup`, { params });
  }
}

export { ExtinctAnimalFormService as DinosaurFormService };

function normalizeNameCheck(body: ScientificNameCheck | NameMatch[]): ScientificNameCheck {
  if (Array.isArray(body)) return { exact: null, near: body };
  return { exact: body?.exact ?? null, near: body?.near ?? [] };
}

function normalizeSuggestions(
  body: DinosaurTrustedSuggestion[] | { suggestions?: DinosaurTrustedSuggestion[] } | null,
): DinosaurTrustedSuggestion[] {
  if (Array.isArray(body)) return body;
  return body?.suggestions ?? [];
}
