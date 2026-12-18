import { useState } from 'react';
import { GeneralSection } from './settings/General';
import { CategoriesSection } from './settings/Categories';
import { ResponsiblesSection } from './settings/Responsibles';
import { MembersSection } from './settings/Members';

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
      <header className="border-b border-linha bg-white px-4 py-4">
        <h1 className="break-words text-xl font-semibold text-noite">Configurações</h1>
      </header>

      <div className="min-w-0 flex gap-1 overflow-x-auto border-b border-linha bg-white px-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium ${
              tab === t.id ? 'border-noite text-noite' : 'border-transparent text-texto-suave'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'geral' && <GeneralSection />}
      {tab === 'categorias' && <CategoriesSection />}
      {tab === 'responsaveis' && <ResponsiblesSection />}
      {tab === 'membros' && <MembersSection />}
    </div>
  );
}
