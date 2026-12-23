import { useEffect, useState } from 'react';
import { listMembers, approveMember, removeMember } from '../../lib/api/members';
import { useAuth } from '../../lib/auth';
import { useToast } from '../../components/Toast';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Button, IconButton } from '../../components/Button';
import { Skeleton } from '../../components/States';
import { IconTrash } from '../../components/icons';
import type { Member, Role } from '../../types/database';

const ROLE_LABELS: Record<Role, string> = { admin: 'Administrador', usuario: 'Usuário' };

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

  async function handleApprove(userId: string) {
    try {
      await approveMember(userId);
      await reload();
      toast('Acesso aprovado.');
    } catch {
      toast('Não foi possível aprovar.', 'error');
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

  const pendentes = members.filter((m) => m.status === 'pendente');
  const aprovados = members.filter((m) => m.status === 'aprovado');

  return (
    <div className="px-4 py-4">
      {pendentes.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-2 text-sm font-semibold text-noite">
            Aguardando aprovação{' '}
            <span className="rounded-full bg-sol px-2 py-0.5 text-xs font-semibold text-noite">{pendentes.length}</span>
          </h2>
          <ul className="divide-y divide-linha rounded-md border border-linha bg-white">
            {pendentes.map((m) => (
              <li key={m.user_id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="min-w-0 truncate text-sm font-medium text-noite">{m.email}</p>
                <div className="flex items-center gap-2">
                  <Button variant="primary" onClick={() => handleApprove(m.user_id)}>
                    Aprovar
                  </Button>
                  <IconButton onClick={() => setToRemove(m.user_id)} aria-label={`Recusar ${m.email}`} className="hover:text-brasa">
                    <IconTrash width={18} height={18} />
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <h2 className="mb-2 text-sm font-semibold text-noite">Membros</h2>
      <ul className="divide-y divide-linha rounded-md border border-linha bg-white">
        {aprovados.map((m) => {
          const isSelf = m.user_id === session?.user.id;
          return (
            <li key={m.user_id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-noite">{m.email}</p>
                {isSelf && <p className="text-xs text-texto-suave">Você</p>}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-texto-suave">{ROLE_LABELS[m.role]}</span>
                {!isSelf && (
                  <IconButton onClick={() => setToRemove(m.user_id)} aria-label={`Remover ${m.email}`} className="hover:text-brasa">
                    <IconTrash width={18} height={18} />
                  </IconButton>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-texto-suave">
        Pessoas que criam conta sozinhas na tela de login aparecem em "Aguardando aprovação" até você aprovar. Cada
        conta aprovada tem o próprio QTA, privado — você não vê os eventos de ninguém por aqui.
      </p>

      {toRemove && (
        <ConfirmDialog
          title="Remover acesso"
          message="A pessoa perde (ou nunca ganha) acesso ao QTA. Quer continuar?"
          confirmLabel="Remover"
          danger
          onConfirm={handleRemove}
          onCancel={() => setToRemove(null)}
        />
      )}
    </div>
  );
}
