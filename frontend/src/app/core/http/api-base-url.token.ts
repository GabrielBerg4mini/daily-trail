import { InjectionToken } from '@angular/core';

/** Endereço base da API (ex.: http://localhost:8000/api). Vem de `environment.apiUrl`. */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');
