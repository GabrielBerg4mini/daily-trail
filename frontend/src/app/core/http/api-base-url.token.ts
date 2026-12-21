import { InjectionToken } from '@angular/core';

/** Base URL of the API (e.g. http://localhost:8000/api). Comes from `environment.apiUrl`. */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');
