import { BASE_URL } from './constants.js';
import { httpJson } from './http.js';

export type UsersMe = {
  user?: {
    userId?: string;
    currentDevice?: { id?: string };
  };
};

export type Temperature = {
  currentLevel?: number;
  currentState?: { type?: string };
};

export async function usersMe(bearer: string) {
  return httpJson<UsersMe>({ method: 'GET', url: `${BASE_URL}/users/me`, bearer });
}

export async function temperature(bearer: string, userId: string) {
  return httpJson<Temperature>({ method: 'GET', url: `${BASE_URL}/users/${userId}/temperature`, bearer });
}
