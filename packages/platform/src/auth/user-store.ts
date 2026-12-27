import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, getDataRoot } from '../paths.js';
import { hashPassword, verifyPassword } from './password.js';
import type { Role } from './roles.js';
import type { AuthSession, AuthUser, ProjectAclEntry } from './types.js';

interface UserRecord extends AuthUser {
  passwordHash: string;
}

interface StoreFile {
  users: UserRecord[];
  sessions: AuthSession[];
  acl: ProjectAclEntry[];
}

function emptyStore(): StoreFile {
  return { users: [], sessions: [], acl: [] };
}

export class UserStore {
  private readonly filePath: string;

  constructor(filePath?: string) {
    this.filePath = filePath ?? path.join(getDataRoot(), 'auth', 'users.json');
  }

  private async read(): Promise<StoreFile> {
    try {
      const raw = await fs.promises.readFile(this.filePath, 'utf8');
      return JSON.parse(raw) as StoreFile;
    } catch {
      return emptyStore();
    }
  }

  private async write(data: StoreFile): Promise<void> {
    await ensureDir(path.dirname(this.filePath));
    await fs.promises.writeFile(this.filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  private publicUser(record: UserRecord): AuthUser {
    const { passwordHash: _pw, ...user } = record;
    return user;
  }

  async listUsers(): Promise<AuthUser[]> {
    const data = await this.read();
    return data.users.map((u) => this.publicUser(u));
  }

  async getUser(id: string): Promise<AuthUser | null> {
    const data = await this.read();
    const found = data.users.find((u) => u.id === id);
    return found ? this.publicUser(found) : null;
  }

  async getUserByEmail(email: string): Promise<AuthUser | null> {
    const data = await this.read();
    const found = data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    return found ? this.publicUser(found) : null;
  }

  async createUser(input: {
    email: string;
    password: string;
    displayName?: string;
    role?: Role;
  }): Promise<AuthUser> {
    const data = await this.read();
    if (data.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) {
      throw new Error('Email already registered');
    }
    const now = new Date().toISOString();
    const record: UserRecord = {
      id: crypto.randomUUID(),
      email: input.email.toLowerCase(),
      displayName: input.displayName?.trim() || input.email.split('@')[0]!,
      role: input.role ?? 'editor',
      passwordHash: await hashPassword(input.password),
      createdAt: now,
      updatedAt: now,
    };
    data.users.push(record);
    await this.write(data);
    return this.publicUser(record);
  }

  async authenticate(email: string, password: string): Promise<AuthUser | null> {
    const data = await this.read();
    const record = data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!record) return null;
    const ok = await verifyPassword(password, record.passwordHash);
    return ok ? this.publicUser(record) : null;
  }

  async createSession(userId: string, ttlHours = 24 * 7): Promise<AuthSession> {
    const data = await this.read();
    const now = Date.now();
    const session: AuthSession = {
      token: crypto.randomBytes(32).toString('hex'),
      userId,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + ttlHours * 3600_000).toISOString(),
    };
    data.sessions = data.sessions.filter((s) => Date.parse(s.expiresAt) > now);
    data.sessions.push(session);
    await this.write(data);
    return session;
  }

  async resolveSession(token: string): Promise<AuthUser | null> {
    const data = await this.read();
    const session = data.sessions.find((s) => s.token === token);
    if (!session) return null;
    if (Date.parse(session.expiresAt) <= Date.now()) {
      data.sessions = data.sessions.filter((s) => s.token !== token);
      await this.write(data);
      return null;
    }
    const user = data.users.find((u) => u.id === session.userId);
    return user ? this.publicUser(user) : null;
  }

  async revokeSession(token: string): Promise<boolean> {
    const data = await this.read();
    const before = data.sessions.length;
    data.sessions = data.sessions.filter((s) => s.token !== token);
    await this.write(data);
    return data.sessions.length < before;
  }

  async setProjectAcl(projectId: string, userId: string, role: Role): Promise<ProjectAclEntry> {
    const data = await this.read();
    const existing = data.acl.find((a) => a.projectId === projectId && a.userId === userId);
    if (existing) {
      existing.role = role;
      await this.write(data);
      return existing;
    }
    const entry: ProjectAclEntry = {
      projectId,
      userId,
      role,
      createdAt: new Date().toISOString(),
    };
    data.acl.push(entry);
    await this.write(data);
    return entry;
  }

  async getProjectAcl(projectId: string, userId: string): Promise<ProjectAclEntry | null> {
    const data = await this.read();
    return data.acl.find((a) => a.projectId === projectId && a.userId === userId) ?? null;
  }

  async listProjectAcl(projectId: string): Promise<ProjectAclEntry[]> {
    const data = await this.read();
    return data.acl.filter((a) => a.projectId === projectId);
  }

  async ensureBootstrapAdmin(): Promise<AuthUser | null> {
    const email = process.env.CARTOON_BOOTSTRAP_ADMIN_EMAIL;
    const password = process.env.CARTOON_BOOTSTRAP_ADMIN_PASSWORD;
    if (!email || !password) return null;
    const existing = await this.getUserByEmail(email);
    if (existing) return existing;
    return this.createUser({
      email,
      password,
      displayName: 'Bootstrap Admin',
      role: 'owner',
    });
  }
}
