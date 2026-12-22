import { useState } from 'react';
import { GeneralSection } from './settings/General';
import { CategoriesSection } from './settings/Categories';
import { ResponsiblesSection } from './settings/Responsibles';
import { MembersSection } from './settings/Members';
import { PageHeader } from '../components/PageHeader';

const TABS = [
  { id: 'geral', label: 'Geral' },
  { id: 'categorias', label: 'Categorias' },
  { id: 'responsaveis', label: 'Responsáveis' },
  { id: 'membros', label: 'Membros' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function Configuracoes() {
  const [tab, setTab] = useState<TabId>('geral');

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="Configurações" description="Dados gerais, categorias, responsáveis e membros do calendário." />

      <div className="min-w-0 flex gap-1 overflow-x-auto border-b border-linha bg-white px-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol ${
              tab === t.id ? 'border-noite text-noite' : 'border-transparent text-texto-suave hover:text-noite'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="w-full max-w-2xl">
        {tab === 'geral' && <GeneralSection />}
        {tab === 'categorias' && <CategoriesSection />}
        {tab === 'responsaveis' && <ResponsiblesSection />}
        {tab === 'membros' && <MembersSection />}
      </div>
    </div>
  );
}
