import { NavLink } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { isAdmin } from '../lib/permissions';
import { supabase } from '../lib/supabaseClient';
import { PageHeader } from '../components/PageHeader';
import { IconDownload, IconShare, IconSettings, IconLogout, IconChevronRight, IconHelp } from '../components/icons';

const ROLE_LABELS: Record<string, string> = { admin: 'Administrador', editor: 'Editor', leitor: 'Leitor' };

export default function Mais() {
  const { session, role } = useAuth();

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="Mais" description={`${session?.user.email} · ${role ? ROLE_LABELS[role] : 'sem papel atribuído'}`} />

      <ul className="divide-y divide-linha bg-white">
        <li>
          <NavLink to="/baixar" className="flex items-center justify-between px-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol focus-visible:ring-inset">
            <span className="flex items-center gap-3 text-noite">
              <IconDownload width={20} height={20} />
              Baixar
            </span>
            <IconChevronRight width={18} height={18} className="text-texto-leve" />
          </NavLink>
        </li>
        {isAdmin(role) && (
          <li>
            <NavLink to="/compartilhar" className="flex items-center justify-between px-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol focus-visible:ring-inset">
              <span className="flex items-center gap-3 text-noite">
                <IconShare width={20} height={20} />
                Compartilhar
              </span>
              <IconChevronRight width={18} height={18} className="text-texto-leve" />
            </NavLink>
          </li>
        )}
        {isAdmin(role) && (
          <li>
            <NavLink to="/configuracoes" className="flex items-center justify-between px-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol focus-visible:ring-inset">
              <span className="flex items-center gap-3 text-noite">
                <IconSettings width={20} height={20} />
                Configurações
              </span>
              <IconChevronRight width={18} height={18} className="text-texto-leve" />
            </NavLink>
          </li>
        )}
        <li>
          <NavLink to="/ajuda" className="flex items-center justify-between px-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol focus-visible:ring-inset">
            <span className="flex items-center gap-3 text-noite">
              <IconHelp width={20} height={20} />
              Ajuda
            </span>
            <IconChevronRight width={18} height={18} className="text-texto-leve" />
          </NavLink>
        </li>
        <li>
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="flex w-full items-center gap-3 px-4 py-4 text-left text-brasa"
          >
            <IconLogout width={20} height={20} />
            Sair
          </button>
        </li>
      </ul>
    </div>
  );
}
