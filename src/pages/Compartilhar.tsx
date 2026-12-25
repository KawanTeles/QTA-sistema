import { useEffect, useState } from 'react';
import { listShareLinks, createShareLink, revokeShareLink } from '../lib/api/shareLinks';
import { useReferenceData } from '../lib/referenceData';
import { useSettings } from '../lib/settingsStore';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/Button';
import { Skeleton, EmptyState } from '../components/States';
import { IconCopy, IconTrash, IconShare } from '../components/icons';
import type { ShareLink } from '../types/database';

function publicURL(token: string) {
  return `${window.location.origin}/c/${token}`;
}

const fieldClass = 'h-11 w-full rounded-sm border border-campo-borda bg-campo px-3 text-sm text-noite outline-none focus:border-azul';

export default function Compartilhar() {
  const { categories, responsibles } = useReferenceData();
  const { settings } = useSettings();
  const toast = useToast();
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [label, setLabel] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [responsibleId, setResponsibleId] = useState('');
  const [creating, setCreating] = useState(false);
  const [toRevoke, setToRevoke] = useState<string | null>(null);

  async function reload() {
    const data = await listShareLinks();
    setLinks(data);
  }

  useEffect(() => {
    setLoading(true);
    reload().finally(() => setLoading(false));
  }, []);

  async function handleCreate() {
    setCreating(true);
    try {
      await createShareLink({
        label: label.trim() || null,
        filter_category_id: categoryId || null,
        filter_responsible_id: responsibleId || null,
      });
      await reload();
      setLabel('');
      setCategoryId('');
      setResponsibleId('');
      toast('Link criado.');
    } catch {
      toast('Não foi possível criar o link.', 'error');
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke() {
    if (!toRevoke) return;
    try {
      await revokeShareLink(toRevoke);
      await reload();
      toast('Link desativado.');
    } catch {
      toast('Não foi possível desativar.', 'error');
    } finally {
      setToRevoke(null);
    }
  }

  async function copyLink(token: string) {
    await navigator.clipboard.writeText(publicURL(token));
    toast('Link copiado.');
  }

  function whatsappLink(token: string) {
    const text = `Confira o ${settings?.name ?? 'QTA'}: ${publicURL(token)}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  function describeFilter(link: ShareLink) {
    const cat = categories.find((c) => c.id === link.filter_category_id)?.name;
    const resp = responsibles.find((r) => r.id === link.filter_responsible_id)?.name;
    const parts = [cat, resp].filter(Boolean);
    return parts.length ? parts.join(' · ') : 'Todos os eventos';
  }

  return (
    <div className="min-h-full">
      <PageHeader title="Compartilhar" description="Links públicos de leitura, sem precisar de login." />

      <div className="grid gap-6 p-4 md:grid-cols-2">
        <div className="space-y-3 rounded-md border border-linha bg-white p-4">
          <h2 className="text-sm font-semibold text-noite">Criar novo link</h2>
          <div>
            <label className="mb-1 block text-sm font-medium text-noite" htmlFor="link-label">
              Nome do link (opcional)
            </label>
            <input
              id="link-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ex.: Agenda dos Desbravadores"
              className={fieldClass}
            />
            <p className="mt-1 text-xs text-texto-suave">Ajuda você a lembrar para quem enviou esse link.</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-noite" htmlFor="link-cat">
              Filtrar por categoria (opcional)
            </label>
            <select id="link-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={`${fieldClass} bg-white`}>
              <option value="">Todas as categorias</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-noite" htmlFor="link-resp">
              Filtrar por responsável (opcional)
            </label>
            <select id="link-resp" value={responsibleId} onChange={(e) => setResponsibleId(e.target.value)} className={`${fieldClass} bg-white`}>
              <option value="">Todos os responsáveis</option>
              {responsibles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-texto-suave">Deixe em branco para o link mostrar todo o calendário.</p>
          </div>
          <Button variant="primary" className="w-full" onClick={handleCreate} disabled={creating}>
            {creating ? 'Criando...' : 'Criar link'}
          </Button>
        </div>

        <div className="rounded-md border border-linha bg-white">
          <h2 className="border-b border-linha px-4 py-3 text-sm font-semibold text-noite">Links ativos</h2>
          {loading ? (
            <Skeleton lines={3} />
          ) : links.length === 0 ? (
            <EmptyState icon={<IconShare width={32} height={32} />} message="Nenhum link criado ainda. Crie um para compartilhar o calendário sem exigir login." />
          ) : (
            <ul className="divide-y divide-linha">
              {links.map((link) => (
                <li key={link.id} className="px-4 py-4">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-noite">{link.label || 'Link sem nome'}</p>
                    <p className="text-xs text-texto-suave">
                      {describeFilter(link)} {link.revoked_at && '· desativado'}
                    </p>
                  </div>
                  {!link.revoked_at && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button variant="secondary" onClick={() => copyLink(link.token)}>
                        <IconCopy width={16} height={16} />
                        Copiar
                      </Button>
                      <a
                        href={whatsappLink(link.token)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-linha px-4 text-sm font-semibold text-noite transition-colors duration-200 ease-standard hover:bg-fundo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2"
                      >
                        WhatsApp
                      </a>
                      <Button variant="secondary" className="text-brasa" onClick={() => setToRevoke(link.id)}>
                        <IconTrash width={16} height={16} />
                        Desativar
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {toRevoke && (
        <ConfirmDialog
          title="Desativar link"
          message="Quem tiver esse link não vai mais conseguir acessar o calendário por ele. Quer continuar?"
          confirmLabel="Desativar"
          danger
          onConfirm={handleRevoke}
          onCancel={() => setToRevoke(null)}
        />
      )}
    </div>
  );
}
