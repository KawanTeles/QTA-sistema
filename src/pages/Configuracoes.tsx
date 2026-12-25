import { useEffect, useMemo, useState } from 'react';
import { GeneralSection } from './settings/General';
import { CategoriesSection } from './settings/Categories';
import { ResponsiblesSection } from './settings/Responsibles';
import { MembersSection } from './settings/Members';
import { PageHeader } from '../components/PageHeader';
import { useAuth } from '../lib/auth';
import { isAdmin } from '../lib/permissions';
import { countPendingMembers } from '../lib/api/members';

const ALL_TABS = [
  { id: 'geral', label: 'Geral' },
  { id: 'categorias', label: 'Categorias' },
  { id: 'responsaveis', label: 'Responsáveis' },
  { id: 'membros', label: 'Membros', adminOnly: true },
] as const;

type TabId = (typeof ALL_TABS)[number]['id'];

export default function Configuracoes() {
  const { role } = useAuth();
  const admin = isAdmin(role);
  const tabs = useMemo(() => ALL_TABS.filter((t) => !('adminOnly' in t) || admin), [admin]);
  const [tab, setTab] = useState<TabId>('geral');
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!admin) return;
    countPendingMembers().then(setPendingCount).catch(() => {});
  }, [admin, tab]);

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="Configurações" description="Dados gerais, categorias e responsáveis do seu QTA." />

      <div className="min-w-0 flex gap-1 overflow-x-auto border-b border-linha bg-white px-4">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul ${
              tab === t.id ? 'border-noite text-noite' : 'border-transparent text-texto-suave hover:text-noite'
            }`}
          >
            {t.label}
            {t.id === 'membros' && pendingCount > 0 && (
              <span className="rounded-full bg-sol px-1.5 py-0.5 text-xs font-semibold text-noite">{pendingCount}</span>
            )}
          </button>
        ))}
      </div>

      <div className="w-full max-w-2xl">
        {tab === 'geral' && <GeneralSection />}
        {tab === 'categorias' && <CategoriesSection />}
        {tab === 'responsaveis' && <ResponsiblesSection />}
        {tab === 'membros' && admin && <MembersSection />}
      </div>
    </div>
  );
}
