import type { Role } from './roles.js';

export type AuthMode = 'none' | 'local' | 'jwt' | 'oauth_stub';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  token: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

export interface AuthSubject {
  userId: string;
  email: string;
  role: Role;
  mode: AuthMode;
}

export interface ProjectAclEntry {
  projectId: string;
  userId: string;
  role: Role;
  createdAt: string;
}
