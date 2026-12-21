/** Endereços do ambiente local (docker compose). Podem ser trocados por variáveis de ambiente. */
export const FRONT_URL = process.env['FRONT_URL'] ?? 'http://localhost:4200';
export const STORYBOOK_URL = process.env['STORYBOOK_URL'] ?? 'http://localhost:6006';
export const API_URL = process.env['API_URL'] ?? 'http://localhost:8000/api';

/** Mesma máquina, mas outra *origem* para o navegador: o CORS da API não deve liberá-la. */
export const FRONT_URL_OTHER_ORIGIN = FRONT_URL.replace('localhost', '127.0.0.1');
