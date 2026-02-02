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

export type Presence = {
  // unknown full schema; keep it loose
  [k: string]: unknown;
};

export type TrendsResponse = {
  days?: Array<Record<string, unknown>>;
};

export type Alarm = {
  id?: string;
  enabled?: boolean;
  time?: string;
  daysOfWeek?: number[];
  vibration?: boolean;
  sound?: string | null;
};

export type AlarmsListResponse = {
  alarms?: Alarm[];
};

export async function usersMe(bearer: string) {
  return httpJson<UsersMe>({ method: 'GET', url: `${BASE_URL}/users/me`, bearer });
}

export async function temperature(bearer: string, userId: string) {
  return httpJson<Temperature>({ method: 'GET', url: `${BASE_URL}/users/${userId}/temperature`, bearer });
}

export async function presence(bearer: string, userId: string) {
  // per eightctl: GET /users/{userId}/presence
  return httpJson<Presence>({ method: 'GET', url: `${BASE_URL}/users/${userId}/presence`, bearer });
}

export async function trends(
  bearer: string,
  userId: string,
  opts: {
    from: string; // YYYY-MM-DD
    to: string; // YYYY-MM-DD
    tz?: string; // IANA timezone or 'local'
  }
) {
  const tz = opts.tz && opts.tz !== 'local' ? opts.tz : Intl.DateTimeFormat().resolvedOptions().timeZone;
  const qs = new URLSearchParams({
    tz,
    from: opts.from,
    to: opts.to,
    'include-main': 'false',
    'include-all-sessions': 'true',
    'model-version': 'v2'
  });
  return httpJson<TrendsResponse>({
    method: 'GET',
    url: `${BASE_URL}/users/${userId}/trends?${qs.toString()}`,
    bearer
  });
}

export async function deviceInfo(bearer: string, deviceId: string) {
  return httpJson<Record<string, unknown>>({ method: 'GET', url: `${BASE_URL}/devices/${deviceId}`, bearer });
}

export async function deviceOnline(bearer: string, deviceId: string) {
  return httpJson<Record<string, unknown>>({ method: 'GET', url: `${BASE_URL}/devices/${deviceId}/online`, bearer });
}

export async function devicePeripherals(bearer: string, deviceId: string) {
  return httpJson<Record<string, unknown>>({ method: 'GET', url: `${BASE_URL}/devices/${deviceId}/peripherals`, bearer });
}
