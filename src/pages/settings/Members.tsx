import { useEffect, useState } from 'react';
import { listMembers, updateMemberRole, approveMember, removeMember, createMemberWithPassword } from '../../lib/api/members';
import { useAuth } from '../../lib/auth';
import { useToast } from '../../components/Toast';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Modal } from '../../components/Modal';
import { Button, IconButton } from '../../components/Button';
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
  const [pendingRoles, setPendingRoles] = useState<Record<string, Role>>({});
  const [showAdd, setShowAdd] = useState(false);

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

  async function handleApprove(userId: string) {
    const role = pendingRoles[userId] ?? 'leitor';
    try {
      await approveMember(userId, role);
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
          <h2 className="mb-2 text-sm font-semibold text-noite">Aguardando aprovação</h2>
          <ul className="divide-y divide-linha rounded-md border border-linha bg-white">
            {pendentes.map((m) => (
              <li key={m.user_id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="min-w-0 truncate text-sm font-medium text-noite">{m.email}</p>
                <div className="flex items-center gap-2">
                  <select
                    value={pendingRoles[m.user_id] ?? 'leitor'}
                    aria-label={`Papel de ${m.email}`}
                    onChange={(e) => setPendingRoles((prev) => ({ ...prev, [m.user_id]: e.target.value as Role }))}
                    className="h-11 rounded-sm border border-linha bg-white px-2 text-sm text-noite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol"
                  >
                    {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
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

      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-noite">Membros</h2>
        <Button variant="primary" onClick={() => setShowAdd(true)}>
          Adicionar pessoa
        </Button>
      </div>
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
                <select
                  value={m.role}
                  disabled={isSelf}
                  aria-label={`Papel de ${m.email}`}
                  onChange={(e) => handleRoleChange(m.user_id, e.target.value as Role)}
                  className="h-11 rounded-sm border border-linha bg-white px-2 text-sm text-noite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol disabled:opacity-60"
                >
                  {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
                <IconButton
                  disabled={isSelf}
                  onClick={() => setToRemove(m.user_id)}
                  aria-label={`Remover ${m.email}`}
                  className="hover:text-brasa"
                >
                  <IconTrash width={18} height={18} />
                </IconButton>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-texto-suave">
        Pessoas que criam conta sozinhas na tela de login aparecem em "Aguardando aprovação" até você aprovar e
        escolher o papel delas.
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

      {showAdd && <AddMemberModal onClose={() => setShowAdd(false)} onCreated={reload} />}
    </div>
  );
}

function AddMemberModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => Promise<void> }) {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('leitor');
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (password.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    setSaving(true);
    try {
      await createMemberWithPassword(email.trim().toLowerCase(), password, role);
      await onCreated();
      toast('Pessoa adicionada.');
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível criar a conta.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Adicionar pessoa" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <label className="mb-1 block text-sm text-noite" htmlFor="novo-email">
          E-mail
        </label>
        <input
          id="novo-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded-sm border border-linha px-3 py-2 text-base text-noite outline-none focus:border-noite focus-visible:ring-2 focus-visible:ring-sol"
          placeholder="pessoa@exemplo.com"
        />
        <label className="mb-1 block text-sm text-noite" htmlFor="nova-senha">
          Senha
        </label>
        <input
          id="nova-senha"
          type="text"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-4 w-full rounded-sm border border-linha px-3 py-2 text-base text-noite outline-none focus:border-noite focus-visible:ring-2 focus-visible:ring-sol"
          placeholder="Mínimo 6 caracteres"
        />
        <label className="mb-1 block text-sm text-noite" htmlFor="novo-papel">
          Papel
        </label>
        <select
          id="novo-papel"
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
          className="mb-4 w-full rounded-sm border border-linha bg-white px-3 py-2 text-base text-noite outline-none focus:border-noite focus-visible:ring-2 focus-visible:ring-sol"
        >
          {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
        {erro && <p className="mb-4 text-sm text-brasa">{erro}</p>}
        <Button type="submit" variant="primary" className="w-full" disabled={saving}>
          {saving ? 'Criando...' : 'Criar acesso'}
        </Button>
      </form>
    </Modal>
  );
}
