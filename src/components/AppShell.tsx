import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { isAdmin } from '../lib/permissions';
import { supabase } from '../lib/supabaseClient';
import {
  IconYear,
  IconMonth,
  IconList,
  IconMore,
  IconSettings,
  IconLogout,
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
  IconShare,
} from './icons';

const mobileItems = [
  { to: '/ano', label: 'Ano', Icon: IconYear },
  { to: '/mes', label: 'Mês', Icon: IconMonth },
  { to: '/lista', label: 'Lista', Icon: IconList },
  { to: '/mais', label: 'Mais', Icon: IconMore },
];

function navClass(isActive: boolean) {
  return `flex flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-noite font-semibold' : 'text-texto-suave'}`;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { role } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-[100dvh] bg-fundo">
      <aside
        className={`sticky top-0 hidden h-[100dvh] shrink-0 flex-col border-r border-linha bg-white transition-all duration-200 md:flex ${
          collapsed ? 'w-16' : 'w-56'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-5">
          {!collapsed && <span className="text-xl font-semibold text-noite">QTA</span>}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-sm text-texto-suave hover:text-noite"
            aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
          >
            {collapsed ? <IconChevronRight width={18} height={18} /> : <IconChevronLeft width={18} height={18} />}
          </button>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-2">
          {mobileItems
            .filter((i) => i.to !== '/mais')
            .map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm ${
                    isActive ? 'bg-fundo font-semibold text-noite' : 'text-texto-suave hover:text-noite'
                  }`
                }
              >
                <Icon width={20} height={20} />
                {!collapsed && label}
              </NavLink>
            ))}
          <NavLink
            to="/baixar"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm ${
                isActive ? 'bg-fundo font-semibold text-noite' : 'text-texto-suave hover:text-noite'
              }`
            }
          >
            <IconDownload width={20} height={20} />
            {!collapsed && 'Baixar'}
          </NavLink>
          {isAdmin(role) && (
            <NavLink
              to="/compartilhar"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm ${
                  isActive ? 'bg-fundo font-semibold text-noite' : 'text-texto-suave hover:text-noite'
                }`
              }
            >
              <IconShare width={20} height={20} />
              {!collapsed && 'Compartilhar'}
            </NavLink>
          )}
          {isAdmin(role) && (
            <NavLink
              to="/configuracoes"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm ${
                  isActive ? 'bg-fundo font-semibold text-noite' : 'text-texto-suave hover:text-noite'
                }`
              }
            >
              <IconSettings width={20} height={20} />
              {!collapsed && 'Configurações'}
            </NavLink>
          )}
        </nav>
        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          className="flex items-center gap-3 px-5 py-4 text-sm text-texto-suave hover:text-brasa"
        >
          <IconLogout width={20} height={20} />
          {!collapsed && 'Sair'}
        </button>
      </aside>

      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col">
        <main className="min-w-0 flex-1 pb-20 md:pb-0">{children}</main>

        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-linha bg-white pb-safe md:hidden">
          {mobileItems.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 py-2.5 ${navClass(isActive)}`}>
              <Icon width={22} height={22} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
