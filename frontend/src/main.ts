import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { API_BASE_URL } from './app/core/http/api-base-url.token';
import { loadApiUrl } from './app/core/config/runtime-config';
import { environment } from './environments/environment';

// The API URL comes from /config.json (written by the container), so one build runs anywhere.
// Under `ng serve` there is no such file and the URL of the environment file is used.
loadApiUrl(environment.apiUrl)
  .then((apiUrl) =>
    bootstrapApplication(App, {
      ...appConfig,
      providers: [...appConfig.providers, { provide: API_BASE_URL, useValue: apiUrl }],
    }),
  )
  .catch((err) => console.error(err));
