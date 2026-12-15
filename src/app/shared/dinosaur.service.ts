import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Dinosaur,
  DinosaurImage,
  DinosaurListFilters,
  NewDinosaur,
} from '../dinosaur-model/dinosaur.model';

@Injectable({ providedIn: 'root' })
export class ExtinctAnimalService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/extinct`;
  private readonly reviewUrl = `${environment.apiUrl}/extinct/review`;

  getAll(filters: DinosaurListFilters = {}): Observable<Dinosaur[]> {
    let params = new HttpParams();
    const period = filters.period?.trim();
    const diet = filters.diet?.trim();
    const group = filters.group?.trim();
    if (period) params = params.set('period', period);
    if (diet) params = params.set('diet', diet);
    if (group) params = params.set('group', group);
    return this.http.get<Dinosaur[]>(this.apiUrl, { params });
  }

  getById(id: number): Observable<Dinosaur> {
    return this.http.get<Dinosaur>(`${this.apiUrl}/${id}`);
  }

  getImages(id: number): Observable<DinosaurImage[]> {
    return this.http.get<DinosaurImage[]>(`${this.apiUrl}/${id}/images`);
  }

  create(dinosaur: NewDinosaur): Observable<Dinosaur> {
    return this.http.post<Dinosaur>(this.apiUrl, dinosaur);
  }

  update(id: number, dinosaur: NewDinosaur): Observable<Dinosaur> {
    return this.http.put<Dinosaur>(`${this.apiUrl}/${id}`, dinosaur);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  pendingReview(): Observable<Dinosaur[]> {
    return this.http.get<Dinosaur[]>(this.reviewUrl);
  }

  approve(id: number): Observable<void> {
    return this.http.post<void>(`${this.reviewUrl}/${id}/approve`, null);
  }

  reject(id: number, note: string): Observable<void> {
    const trimmed = note.trim();
    return this.http.post<void>(
      `${this.reviewUrl}/${id}/reject`,
      trimmed ? { note: trimmed } : null,
    );
  }
}

export { ExtinctAnimalService as DinosaurService };
