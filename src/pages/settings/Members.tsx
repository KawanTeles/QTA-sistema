import { useEffect, useState } from 'react';
import { listMembers, approveMember, rejectMember, blockMember } from '../../lib/api/members';
import { useAuth } from '../../lib/auth';
import { useToast } from '../../components/Toast';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Avatar } from '../../components/Avatar';
import { Skeleton } from '../../components/States';
import { IconClock, IconCheck, IconLock } from '../../components/icons';
import type { Member, MemberStatus } from '../../types/database';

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

const STATUS_CHIP: Record<MemberStatus, { label: string; className: string }> = {
  pendente: { label: 'Aguardando', className: 'bg-sol/20 text-noite' },
  aprovado: { label: 'Aprovado', className: 'bg-emerald-100 text-emerald-800' },
  recusado: { label: 'Recusado', className: 'bg-brasa/10 text-brasa' },
  bloqueado: { label: 'Bloqueado', className: 'bg-brasa/10 text-brasa' },
};

function StatusChip({ status }: { status: MemberStatus }) {
  const s = STATUS_CHIP[status];
  return (
    <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${s.className}`}>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
      {s.label}
    </span>
  );
}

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
  const bloqueados = members.filter((m) => m.status === 'bloqueado');
  const ordenados = [...pendentes, ...members.filter((m) => m.status !== 'pendente')];

  function actionsFor(m: Member) {
    const isSelf = m.user_id === session?.user.id;
    if (m.status === 'pendente') {
      return (
        <>
          <Button variant="primary" onClick={() => setPendingAction({ type: 'aprovar', userId: m.user_id, email: m.email })}>
            Aprovar
          </Button>
          <Button variant="secondary" className="text-brasa" onClick={() => setPendingAction({ type: 'recusar', userId: m.user_id, email: m.email })}>
            Recusar
          </Button>
        </>
      );
    }
    if (m.status === 'aprovado') {
      if (isSelf) return null;
      return (
        <Button variant="secondary" className="text-brasa" onClick={() => setPendingAction({ type: 'bloquear', userId: m.user_id, email: m.email })}>
          Bloquear
        </Button>
      );
    }
    return (
      <Button
        variant="secondary"
        onClick={() =>
          setPendingAction({ type: m.status === 'bloqueado' ? 'desbloquear' : 'aprovar', userId: m.user_id, email: m.email })
        }
      >
        {m.status === 'bloqueado' ? 'Desbloquear' : 'Aprovar'}
      </Button>
    );
  }

  return (
    <div className="px-4 py-4">
      <div className="mb-4 grid grid-cols-1 gap-3 xs:grid-cols-3">
        <Card className="flex items-center gap-3 p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-sol text-noite">
            <IconClock width={18} height={18} />
          </span>
          <div>
            <p className="text-xs text-texto-suave">Aguardando</p>
            <p className="text-xl font-bold leading-tight text-noite">{pendentes.length}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-emerald-600 text-white">
            <IconCheck width={18} height={18} />
          </span>
          <div>
            <p className="text-xs text-texto-suave">Aprovados</p>
            <p className="text-xl font-bold leading-tight text-noite">{aprovados.length}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-brasa text-white">
            <IconLock width={18} height={18} />
          </span>
          <div>
            <p className="text-xs text-texto-suave">Bloqueados</p>
            <p className="text-xl font-bold leading-tight text-noite">{bloqueados.length}</p>
          </div>
        </Card>
      </div>

      <p className="mb-2 text-xs text-texto-suave">Você decide quem entra. Cada pessoa aprovada tem o próprio QTA e você não vê os eventos dela.</p>

      <ul className="divide-y divide-linha rounded-md border border-linha bg-white">
        {ordenados.map((m) => {
          const isSelf = m.user_id === session?.user.id;
          return (
            <li
              key={m.user_id}
              className={`flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
                m.status === 'pendente' ? 'bg-sol/5' : ''
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={m.email} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-noite">
                    {m.email}
                    {isSelf && <span className="text-texto-suave"> (você)</span>}
                  </p>
                  <StatusChip status={m.status} />
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">{actionsFor(m)}</div>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-xs text-texto-suave">
        Pessoas que criam conta sozinhas na tela de login aparecem em "Aguardando" até você aprovar. Cada conta
        aprovada tem o próprio QTA, privado: você não vê os eventos de ninguém por aqui.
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
