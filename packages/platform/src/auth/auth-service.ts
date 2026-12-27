import { SignJWT, jwtVerify } from 'jose';
import { parseRole, roleAtLeast, type Role } from './roles.js';
import type { AuthMode, AuthSubject, AuthUser } from './types.js';
import { UserStore } from './user-store.js';
import { readOwnerId } from '../projects/file-project-store.js';
import type { ProjectDocument } from '@cartoon/shared-types';

export function getAuthMode(raw = process.env.CARTOON_AUTH_MODE): AuthMode {
  if (raw === 'local' || raw === 'jwt' || raw === 'oauth_stub') return raw;
  return 'none';
}

function jwtSecret(): Uint8Array {
  const value = process.env.CARTOON_JWT_SECRET ?? 'dev-only-cartoon-jwt-secret-change-me';
  return new TextEncoder().encode(value);
}

export class AuthService {
  readonly mode: AuthMode;
  readonly users: UserStore;

  constructor(opts?: { mode?: AuthMode; users?: UserStore }) {
    this.mode = opts?.mode ?? getAuthMode();
    this.users = opts?.users ?? new UserStore();
  }

  get enabled(): boolean {
    return this.mode !== 'none';
  }

  async bootstrap(): Promise<void> {
    if (this.mode === 'none') return;
    await this.users.ensureBootstrapAdmin();
  }

  async register(input: {
    email: string;
    password: string;
    displayName?: string;
  }): Promise<{ user: AuthUser; token: string }> {
    if (this.mode === 'none') throw new Error('Auth disabled');
    if (this.mode === 'oauth_stub') {
      throw new Error('OAuth stub mode: use /auth/oauth/callback simulation, not password register');
    }
    const user = await this.users.createUser(input);
    const token = await this.issueToken(user);
    return { user, token };
  }

  async login(email: string, password: string): Promise<{ user: AuthUser; token: string } | null> {
    if (this.mode === 'none') throw new Error('Auth disabled');
    const user = await this.users.authenticate(email, password);
    if (!user) return null;
    const token = await this.issueToken(user);
    return { user, token };
  }

  /** OAuth stub: trust an email claim from a configured callback without IdP. */
  async oauthStubLogin(email: string, displayName?: string): Promise<{ user: AuthUser; token: string }> {
    if (this.mode !== 'oauth_stub' && this.mode !== 'local') {
      throw new Error('OAuth stub not enabled');
    }
    let user = await this.users.getUserByEmail(email);
    if (!user) {
      user = await this.users.createUser({
        email,
        password: `oauth-stub-${cryptoRandom()}`,
        displayName,
        role: 'editor',
      });
    }
    const token = await this.issueToken(user);
    return { user, token };
  }

  async issueToken(user: AuthUser): Promise<string> {
    if (this.mode === 'jwt' || this.mode === 'oauth_stub') {
      return new SignJWT({
        sub: user.id,
        email: user.email,
        role: user.role,
        mode: this.mode,
      })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('7d')
        .setIssuer('3d-cartoon-animator-pro')
        .sign(jwtSecret());
    }
    const session = await this.users.createSession(user.id);
    return session.token;
  }

  async resolveBearer(authorizationHeader: string | undefined | null): Promise<AuthSubject | null> {
    if (!this.enabled) {
      return {
        userId: 'anonymous',
        email: 'anonymous@local',
        role: 'owner',
        mode: 'none',
      };
    }
    if (!authorizationHeader?.startsWith('Bearer ')) return null;
    const token = authorizationHeader.slice('Bearer '.length).trim();
    if (!token) return null;

    if (this.mode === 'jwt' || this.mode === 'oauth_stub') {
      try {
        const { payload } = await jwtVerify(token, jwtSecret(), {
          issuer: '3d-cartoon-animator-pro',
        });
        const role = parseRole(typeof payload.role === 'string' ? payload.role : undefined) ?? 'viewer';
        return {
          userId: String(payload.sub ?? ''),
          email: String(payload.email ?? ''),
          role,
          mode: this.mode,
        };
      } catch {
        return null;
      }
    }

    const user = await this.users.resolveSession(token);
    if (!user) return null;
    return {
      userId: user.id,
      email: user.email,
      role: user.role,
      mode: this.mode,
    };
  }

  async logout(authorizationHeader: string | undefined | null): Promise<boolean> {
    if (this.mode !== 'local') return true;
    if (!authorizationHeader?.startsWith('Bearer ')) return false;
    return this.users.revokeSession(authorizationHeader.slice('Bearer '.length).trim());
  }

  async canAccessProject(
    subject: AuthSubject,
    project: ProjectDocument,
    need: Role = 'viewer',
  ): Promise<boolean> {
    if (!this.enabled) return true;
    if (roleAtLeast(subject.role, 'admin')) return true;
    const ownerId = readOwnerId(project);
    if (ownerId && ownerId === subject.userId && roleAtLeast('owner', need)) return true;
    const acl = await this.users.getProjectAcl(project.metadata.id, subject.userId);
    if (acl) return roleAtLeast(acl.role, need);
    return false;
  }

  async grantProjectOwner(projectId: string, userId: string): Promise<void> {
    if (!this.enabled) return;
    await this.users.setProjectAcl(projectId, userId, 'owner');
  }
}

function cryptoRandom(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
