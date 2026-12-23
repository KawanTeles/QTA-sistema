import { useEffect, useState } from 'react';
import { listMembers, approveMember, rejectMember, blockMember } from '../../lib/api/members';
import { useAuth } from '../../lib/auth';
import { useToast } from '../../components/Toast';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Button } from '../../components/Button';
import { Skeleton } from '../../components/States';
import type { Member, Role } from '../../types/database';

const ROLE_LABELS: Record<Role, string> = { admin: 'Administrador', usuario: 'Usuário' };

type PendingAction = { type: 'aprovar' | 'recusar' | 'bloquear' | 'desbloquear'; userId: string; email: string };

const ACTION_COPY: Record<PendingAction['type'], { title: string; message: (email: string) => string; confirmLabel: string; danger?: boolean }> = {
  aprovar: {
    title: 'Aprovar acesso',
    message: (email) => `"${email}" vai poder entrar e terá o próprio QTA, vazio e privado. Continuar?`,
    confirmLabel: 'Aprovar',
  },
  recusar: {
    title: 'Recusar acesso',
    message: (email) => `"${email}" não vai conseguir entrar. Dá pra aprovar depois, se mudar de ideia. Continuar?`,
    confirmLabel: 'Recusar',
    danger: true,
  },
  bloquear: {
    title: 'Bloquear acesso',
    message: (email) => `"${email}" perde o acesso até você desbloquear. Os dados do QTA dela continuam guardados. Continuar?`,
    confirmLabel: 'Bloquear',
    danger: true,
  },
  desbloquear: {
    title: 'Desbloquear acesso',
    message: (email) => `"${email}" volta a acessar o próprio QTA normalmente. Continuar?`,
    confirmLabel: 'Desbloquear',
  },
};

export function MembersSection() {
  const { session } = useAuth();
  const toast = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [working, setWorking] = useState(false);

  async function reload() {
    const data = await listMembers();
    setMembers(data);
  }

  useEffect(() => {
    setLoading(true);
    reload().finally(() => setLoading(false));
  }, []);

  async function runAction() {
    if (!pendingAction) return;
    setWorking(true);
    try {
      if (pendingAction.type === 'aprovar' || pendingAction.type === 'desbloquear') await approveMember(pendingAction.userId);
      else if (pendingAction.type === 'recusar') await rejectMember(pendingAction.userId);
      else await blockMember(pendingAction.userId);
      await reload();
      toast(ACTION_COPY[pendingAction.type].confirmLabel + ' concluído.');
    } catch {
      toast('Não foi possível concluir a ação.', 'error');
    } finally {
      setWorking(false);
      setPendingAction(null);
    }
  }

  if (loading) return <Skeleton lines={4} />;

  const pendentes = members.filter((m) => m.status === 'pendente');
  const aprovados = members.filter((m) => m.status === 'aprovado');
  const outros = members.filter((m) => m.status === 'recusado' || m.status === 'bloqueado');

  return (
    <div className="px-4 py-4">
      {pendentes.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-noite">
            Aguardando aprovação
            <span className="rounded-full bg-sol px-2 py-0.5 text-xs font-semibold text-noite">{pendentes.length}</span>
          </h2>
          <ul className="divide-y divide-linha rounded-md border border-linha bg-white">
            {pendentes.map((m) => (
              <li key={m.user_id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="min-w-0 truncate text-sm font-medium text-noite">{m.email}</p>
                <div className="flex items-center gap-2">
                  <Button variant="primary" onClick={() => setPendingAction({ type: 'aprovar', userId: m.user_id, email: m.email })}>
                    Aprovar
                  </Button>
                  <Button
                    variant="secondary"
                    className="text-brasa"
                    onClick={() => setPendingAction({ type: 'recusar', userId: m.user_id, email: m.email })}
                  >
                    Recusar
                  </Button>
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
                  <Button
                    variant="secondary"
                    className="text-brasa"
                    onClick={() => setPendingAction({ type: 'bloquear', userId: m.user_id, email: m.email })}
                  >
                    Bloquear
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {outros.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-2 text-sm font-semibold text-noite">Recusados e bloqueados</h2>
          <ul className="divide-y divide-linha rounded-md border border-linha bg-white">
            {outros.map((m) => (
              <li key={m.user_id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-noite">{m.email}</p>
                  <p className="text-xs text-texto-suave">{m.status === 'recusado' ? 'Recusado' : 'Bloqueado'}</p>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => setPendingAction({ type: m.status === 'bloqueado' ? 'desbloquear' : 'aprovar', userId: m.user_id, email: m.email })}
                >
                  {m.status === 'bloqueado' ? 'Desbloquear' : 'Aprovar'}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-3 text-xs text-texto-suave">
        Pessoas que criam conta sozinhas na tela de login aparecem em "Aguardando aprovação" até você aprovar. Cada
        conta aprovada tem o próprio QTA, privado — você não vê os eventos de ninguém por aqui.
      </p>

      {pendingAction && (
        <ConfirmDialog
          title={ACTION_COPY[pendingAction.type].title}
          message={ACTION_COPY[pendingAction.type].message(pendingAction.email)}
          confirmLabel={working ? 'Aguarde...' : ACTION_COPY[pendingAction.type].confirmLabel}
          danger={ACTION_COPY[pendingAction.type].danger}
          onConfirm={runAction}
          onCancel={() => setPendingAction(null)}
        />
      )}
    </div>
  );
}
