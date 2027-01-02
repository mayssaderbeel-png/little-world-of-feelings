import { supabase } from './client';

export interface AuthUser {
  id: string;
  email?: string | null;
}

export interface AuthSession {
  access_token: string;
  user: AuthUser;
}

export interface AuthImplementation {
  getUser(): Promise<{ data: { user: AuthUser | null }; error: Error | null }>;
  getSession(): Promise<{ data: { session: AuthSession | null }; error: Error | null }>;
}

let override: AuthImplementation | null = null;

export function setAuth(auth: AuthImplementation): void {
  override = auth;
}

export async function getAuth(): Promise<AuthImplementation> {
  return override ?? (supabase.auth as unknown as AuthImplementation);
}

export async function getCloudAccessToken(): Promise<null> {
  return null;
}

export async function getRealtimeAccessToken(): Promise<null> {
  return null;
}
