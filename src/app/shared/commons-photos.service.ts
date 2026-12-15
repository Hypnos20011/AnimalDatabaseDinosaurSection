import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import type {
  CommonsPhotoCandidatesResponse,
  PhotoSource,
} from '../shared-form/commons-candidate.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CommonsPhotosService {
  private readonly http = inject(HttpClient);
  private readonly candidatesUrl = `${environment.apiUrl}/images/commons-candidates`;

  getCandidates(
    scientificName: string,
    cursor?: string | null,
    animalId?: number | null,
    source: PhotoSource = 'commons',
  ): Observable<CommonsPhotoCandidatesResponse> {
    let params = new HttpParams().set('scientificName', scientificName).set('source', source);
    if (cursor) params = params.set('cursor', cursor);
    if (animalId !== null && animalId !== undefined) params = params.set('animalId', animalId);
    return this.http.get<CommonsPhotoCandidatesResponse>(this.candidatesUrl, { params });
  }
}
