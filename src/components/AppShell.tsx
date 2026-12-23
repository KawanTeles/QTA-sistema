import { useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { isAdmin } from '../lib/permissions';
import { supabase } from '../lib/supabaseClient';
import { Tooltip } from './Tooltip';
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
  IconHelp,
} from './icons';

const mobileItems = [
  { to: '/ano', label: 'Ano', Icon: IconYear },
  { to: '/mes', label: 'Mês', Icon: IconMonth },
  { to: '/lista', label: 'Lista', Icon: IconList },
  { to: '/mais', label: 'Mais', Icon: IconMore },
];

function mobileNavClass(isActive: boolean) {
  return `flex flex-col items-center justify-center gap-0.5 text-xs transition-colors duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol ${
    isActive ? 'font-semibold text-noite' : 'text-texto-suave'
  }`;
}

function sidebarLinkClass(isActive: boolean) {
  return `flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol ${
    isActive ? 'bg-white/10 font-semibold text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'
  }`;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { role } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const activeIndex = mobileItems.findIndex((item) => location.pathname.startsWith(item.to));

  return (
    <div className="flex min-h-[100dvh] bg-fundo">
      <aside
        className={`sticky top-0 hidden h-[100dvh] shrink-0 flex-col bg-noite transition-all duration-200 ease-standard md:flex ${
          collapsed ? 'w-16' : 'w-56'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-5">
          {!collapsed && <span className="text-xl font-semibold text-white">QTA</span>}
          <Tooltip label={collapsed ? 'Expandir menu' : 'Recolher menu'}>
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-sm text-white/60 transition-colors duration-200 ease-standard hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol"
              aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
            >
              {collapsed ? <IconChevronRight width={18} height={18} /> : <IconChevronLeft width={18} height={18} />}
            </button>
          </Tooltip>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-2">
          {mobileItems
            .filter((i) => i.to !== '/mais')
            .map(({ to, label, Icon }) => (
              <NavLink key={to} to={to} className={({ isActive }) => sidebarLinkClass(isActive)}>
                <Icon width={20} height={20} />
                {!collapsed && label}
              </NavLink>
            ))}
          <NavLink to="/baixar" className={({ isActive }) => sidebarLinkClass(isActive)}>
            <IconDownload width={20} height={20} />
            {!collapsed && 'Baixar'}
          </NavLink>
          {isAdmin(role) && (
            <NavLink to="/compartilhar" className={({ isActive }) => sidebarLinkClass(isActive)}>
              <IconShare width={20} height={20} />
              {!collapsed && 'Compartilhar'}
            </NavLink>
          )}
          {isAdmin(role) && (
            <NavLink to="/configuracoes" className={({ isActive }) => sidebarLinkClass(isActive)}>
              <IconSettings width={20} height={20} />
              {!collapsed && 'Configurações'}
            </NavLink>
          )}
          <NavLink to="/ajuda" className={({ isActive }) => sidebarLinkClass(isActive)}>
            <IconHelp width={20} height={20} />
            {!collapsed && 'Ajuda'}
          </NavLink>
        </nav>
        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          className="flex items-center gap-3 px-5 py-4 text-sm text-white/60 transition-colors duration-200 ease-standard hover:text-brasa focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol"
        >
          <IconLogout width={20} height={20} />
          {!collapsed && 'Sair'}
        </button>
      </aside>

      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col">
        <main className="min-w-0 flex-1 pb-20 md:pb-0">{children}</main>

        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-linha bg-white pb-safe md:hidden">
          {activeIndex >= 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-2 flex h-7 w-1/4 items-center justify-center transition-transform duration-200 ease-enter"
              style={{ transform: `translateX(${activeIndex * 100}%)` }}
            >
              <div className="h-7 w-12 rounded-full bg-fundo" />
            </div>
          )}
          {mobileItems.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `relative flex flex-1 flex-col items-center gap-0.5 py-2 ${mobileNavClass(isActive)}`}>
              <Icon width={22} height={22} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
