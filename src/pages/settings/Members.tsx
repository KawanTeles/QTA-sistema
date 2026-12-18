import { useEffect, useState } from 'react';
import { listMembers, updateMemberRole, removeMember } from '../../lib/api/members';
import { useAuth } from '../../lib/auth';
import { useToast } from '../../components/Toast';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Skeleton } from '../../components/States';
import { IconTrash } from '../../components/icons';
import type { Member, Role } from '../../types/database';

const ROLE_LABELS: Record<Role, string> = { admin: 'Administrador', editor: 'Editor', leitor: 'Leitor' };

export function MembersSection() {
  const { session } = useAuth();
  const toast = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [toRemove, setToRemove] = useState<string | null>(null);

  async function reload() {
    const data = await listMembers();
    setMembers(data);
  }

  useEffect(() => {
    setLoading(true);
    reload().finally(() => setLoading(false));
  }, []);

  async function handleRoleChange(userId: string, role: Role) {
    try {
      await updateMemberRole(userId, role);
      await reload();
      toast('Papel atualizado.');
    } catch {
      toast('Não foi possível atualizar o papel.', 'error');
    }
  }

  async function handleRemove() {
    if (!toRemove) return;
    try {
      await removeMember(toRemove);
      await reload();
      toast('Membro removido.');
    } catch {
      toast('Não foi possível remover.', 'error');
    } finally {
      setToRemove(null);
    }
  }

  if (loading) return <Skeleton lines={4} />;

  return (
    <div className="px-4 py-4">
      <ul className="divide-y divide-linha rounded-md border border-linha bg-white">
        {members.map((m) => {
          const isSelf = m.user_id === session?.user.id;
          return (
            <li key={m.user_id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-noite">{m.email}</p>
                {isSelf && <p className="text-xs text-texto-suave">Você</p>}
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={m.role}
                  disabled={isSelf}
                  aria-label={`Papel de ${m.email}`}
                  onChange={(e) => handleRoleChange(m.user_id, e.target.value as Role)}
                  className="h-10 rounded-sm border border-linha bg-white px-2 text-sm text-noite disabled:opacity-60"
                >
                  {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={isSelf}
                  onClick={() => setToRemove(m.user_id)}
                  aria-label={`Remover ${m.email}`}
                  className="flex h-10 w-10 items-center justify-center text-texto-suave hover:text-brasa disabled:opacity-60"
                >
                  <IconTrash width={18} height={18} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-texto-suave">
        Novas pessoas aparecem aqui automaticamente depois de entrarem pelo link de acesso enviado por e-mail.
      </p>

      {toRemove && (
        <ConfirmDialog
          title="Remover membro"
          message="A pessoa perde o acesso ao QTA. Quer continuar?"
          confirmLabel="Remover"
          danger
          onConfirm={handleRemove}
          onCancel={() => setToRemove(null)}
        />
      )}
    </div>
  );
}
