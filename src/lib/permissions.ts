import type { Role } from '../types/database';

export function canEdit(role: Role | null): boolean {
  return role === 'admin' || role === 'editor';
}

export function isAdmin(role: Role | null): boolean {
  return role === 'admin';
}
