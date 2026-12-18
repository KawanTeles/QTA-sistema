import { useEffect, useState } from 'react';
import { listShareLinks, createShareLink, revokeShareLink } from '../lib/api/shareLinks';
import { useReferenceData } from '../lib/referenceData';
import { useSettings } from '../lib/settingsStore';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Skeleton } from '../components/States';
import { IconCopy, IconTrash } from '../components/icons';
import type { ShareLink } from '../types/database';

function publicURL(token: string) {
  return `${window.location.origin}/c/${token}`;
}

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
      toast('Link revogado.');
    } catch {
      toast('Não foi possível revogar.', 'error');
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
      <header className="border-b border-linha bg-white px-4 py-4">
        <h1 className="break-words text-xl font-semibold text-noite">Compartilhar</h1>
        <p className="mt-1 text-sm text-texto-suave">Links públicos de leitura, sem precisar de login.</p>
      </header>

      <div className="space-y-3 border-b border-linha bg-white px-4 py-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-noite" htmlFor="link-label">
            Nome do link (opcional)
          </label>
          <input
            id="link-label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Ex.: Agenda dos Desbravadores"
            className="h-10 w-full max-w-sm rounded-sm border border-linha px-3 text-sm text-noite outline-none focus:border-noite"
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-noite" htmlFor="link-cat">
              Filtrar por categoria (opcional)
            </label>
            <select
              id="link-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-10 rounded-sm border border-linha bg-white px-2 text-sm text-noite"
            >
              <option value="">Todas</option>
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
            <select
              id="link-resp"
              value={responsibleId}
              onChange={(e) => setResponsibleId(e.target.value)}
              className="h-10 rounded-sm border border-linha bg-white px-2 text-sm text-noite"
            >
              <option value="">Todos</option>
              {responsibles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCreate}
          disabled={creating}
          className="min-h-[44px] rounded-sm bg-sol px-5 text-sm font-semibold text-noite disabled:opacity-60"
        >
          {creating ? 'Criando...' : 'Criar link'}
        </button>
      </div>

      {loading ? (
        <Skeleton lines={3} />
      ) : (
        <ul className="divide-y divide-linha bg-white">
          {links.length === 0 && <li className="px-4 py-6 text-sm text-texto-suave">Nenhum link criado ainda.</li>}
          {links.map((link) => (
            <li key={link.id} className="px-4 py-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium text-noite">{link.label || 'Link sem nome'}</p>
                  <p className="text-xs text-texto-suave">
                    {describeFilter(link)} {link.revoked_at && '· revogado'}
                  </p>
                </div>
              </div>
              {!link.revoked_at && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyLink(link.token)}
                    className="flex min-h-[40px] items-center gap-1.5 rounded-sm border border-linha px-3 text-sm text-noite"
                  >
                    <IconCopy width={16} height={16} />
                    Copiar link
                  </button>
                  <a
                    href={whatsappLink(link.token)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-[40px] items-center gap-1.5 rounded-sm border border-linha px-3 text-sm text-noite"
                  >
                    Enviar pelo WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => setToRevoke(link.id)}
                    className="flex min-h-[40px] items-center gap-1.5 rounded-sm border border-linha px-3 text-sm text-brasa"
                  >
                    <IconTrash width={16} height={16} />
                    Revogar
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {toRevoke && (
        <ConfirmDialog
          title="Revogar link"
          message="Quem tiver esse link não vai mais conseguir acessar o calendário por ele. Quer continuar?"
          confirmLabel="Revogar"
          danger
          onConfirm={handleRevoke}
          onCancel={() => setToRevoke(null)}
        />
      )}
    </div>
  );
}
