export const ROLES = ['owner', 'admin', 'editor', 'viewer'] as const;
export type Role = (typeof ROLES)[number];

const RANK: Record<Role, number> = {
  viewer: 1,
  editor: 2,
  admin: 3,
  owner: 4,
};

export function roleAtLeast(have: Role, need: Role): boolean {
  return RANK[have] >= RANK[need];
}

export function parseRole(value: string | undefined | null): Role | null {
  if (!value) return null;
  return (ROLES as readonly string[]).includes(value) ? (value as Role) : null;
}
