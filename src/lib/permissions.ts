import type { Role } from '../types/database';

// Cada conta tem permissão total sobre o próprio QTA (não há mais papel
// compartilhado leitor/editor dentro de uma conta) — qualquer papel
// aprovado (admin ou usuario) pode editar os próprios dados.
export function canEdit(role: Role | null): boolean {
  return role === 'admin' || role === 'usuario';
}

export function isAdmin(role: Role | null): boolean {
  return role === 'admin';
}
