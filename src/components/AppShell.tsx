import type { ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useSettings } from '../lib/settingsStore';
import { useFilters } from '../lib/filters';
import { useTourOpen } from '../lib/tour';
import { canEdit } from '../lib/permissions';
import { supabase } from '../lib/supabaseClient';
import { BrandMark } from './BrandMark';
import { Avatar } from './Avatar';
import { Tooltip } from './Tooltip';
import {
  IconYear,
  IconMonth,
  IconList,
  IconMore,
  IconSettings,
  IconLogout,
  IconDownload,
  IconShare,
  IconHelp,
  IconSearch,
  IconPlus,
} from './icons';
import type { Role } from '../types/database';

const ROLE_LABELS: Record<Role, string> = { admin: 'Administrador', usuario: 'Usuário' };

const mobileItems = [
  { to: '/ano', label: 'Ano', Icon: IconYear },
  { to: '/mes', label: 'Mês', Icon: IconMonth },
  { to: '/lista', label: 'Lista', Icon: IconList },
  { to: '/mais', label: 'Mais', Icon: IconMore },
];

const sidebarItems = [
  { to: '/ano', label: 'Ano', Icon: IconYear },
  { to: '/mes', label: 'Mês', Icon: IconMonth },
  { to: '/lista', label: 'Lista', Icon: IconList },
  { to: '/baixar', label: 'Baixar', Icon: IconDownload },
  { to: '/compartilhar', label: 'Compartilhar', Icon: IconShare },
  { to: '/configuracoes', label: 'Configurações', Icon: IconSettings },
];

// Telas de calendário onde faz sentido oferecer um atalho rápido de criação
// (o FAB e o botão "Novo evento" do topo abrem a criação na Lista).
const CREATE_SHORTCUT_ROUTES = ['/ano', '/mes', '/lista'];

function mobileNavClass(isActive: boolean) {
  return `flex flex-col items-center justify-center gap-0.5 text-xs transition-colors duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul ${
    isActive ? 'font-semibold text-noite' : 'text-texto-suave'
  }`;
}

function sidebarLinkClass(isActive: boolean) {
  return `flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul ${
    isActive ? 'bg-sol/15 font-semibold text-white' : 'text-sobre-suave hover:bg-white/5 hover:text-white'
  }`;
}

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { session, role } = useAuth();
  const { settings } = useSettings();
  const filters = useFilters();
  const openTour = useTourOpen();
  const activeIndex = mobileItems.findIndex((item) => location.pathname.startsWith(item.to));
  const year = settings?.year ?? new Date().getFullYear();
  const showCreateShortcut = canEdit(role) && CREATE_SHORTCUT_ROUTES.some((r) => location.pathname.startsWith(r));

  function openNewEvent() {
    navigate('/lista?novo=1');
  }

  return (
    <div className="flex min-h-[100dvh] bg-fundo">
      <aside className="sticky top-0 hidden h-[100dvh] w-[248px] shrink-0 flex-col bg-gradient-to-b from-noite to-noite-2 md:flex">
        <div className="px-5 py-5">
          <BrandMark subtitle={`Ano ${year}`} />
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3">
          {sidebarItems.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => sidebarLinkClass(isActive)}>
              {({ isActive }) => (
                <>
                  <Icon width={20} height={20} className={isActive ? 'text-sol' : ''} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 pb-2">
          <button
            type="button"
            onClick={openTour}
            className="flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-sm text-sobre-suave transition-colors duration-200 ease-standard hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul"
          >
            <IconHelp width={20} height={20} />
            Ajuda e tour
          </button>
        </div>

        <div className="flex items-center gap-3 border-t border-white/10 px-4 py-4">
          <Avatar name={session?.user.email ?? '?'} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{session?.user.email}</p>
            <p className="text-xs text-sobre-suave">{role ? ROLE_LABELS[role] : ''}</p>
          </div>
          <Tooltip label="Sair">
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              aria-label="Sair"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-sobre-suave transition-colors duration-200 ease-standard hover:text-brasa focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul"
            >
              <IconLogout width={18} height={18} />
            </button>
          </Tooltip>
        </div>
      </aside>

      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col">
        <div className="hidden items-center gap-4 border-b border-linha bg-white px-6 py-4 md:flex">
          <div className="relative max-w-md flex-1">
            <IconSearch
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-texto-leve"
              width={18}
              height={18}
            />
            <input
              value={filters.search}
              onChange={(e) => filters.setSearch(e.target.value)}
              placeholder="Buscar evento"
              aria-label="Buscar evento"
              className="h-11 w-full rounded-sm border border-campo-borda bg-campo pl-10 pr-3 text-sm text-noite outline-none transition-colors duration-200 ease-standard focus:border-azul"
            />
          </div>
          {canEdit(role) && (
            <button
              type="button"
              onClick={openNewEvent}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-sm bg-sol px-4 text-sm font-semibold text-noite transition-[filter] duration-200 ease-standard hover:brightness-95 active:scale-[0.98] active:brightness-90 active:duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2"
            >
              <IconPlus width={18} height={18} />
              Novo evento
            </button>
          )}
        </div>

        <main className="min-w-0 flex-1 pb-20 md:pb-0">{children}</main>

        {showCreateShortcut && (
          <button
            type="button"
            onClick={openNewEvent}
            aria-label="Novo evento"
            className="fixed bottom-24 right-4 z-20 flex h-[58px] w-[58px] items-center justify-center rounded-xl bg-sol text-noite shadow-sm transition-transform duration-200 ease-standard hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2 md:hidden"
          >
            <IconPlus width={26} height={26} />
          </button>
        )}

        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-linha bg-white pb-safe md:hidden">
          {activeIndex >= 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-2 flex h-7 w-1/4 items-center justify-center transition-transform duration-200 ease-enter"
              style={{ transform: `translateX(${activeIndex * 100}%)` }}
            >
              <div className="h-7 w-12 rounded-full bg-sol/15" />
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
