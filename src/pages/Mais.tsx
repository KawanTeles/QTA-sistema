import { NavLink } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { isAdmin } from '../lib/permissions';
import { supabase } from '../lib/supabaseClient';
import { IconDownload, IconShare, IconSettings, IconLogout, IconChevronRight } from '../components/icons';

export default function Mais() {
  const { session, role } = useAuth();

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-linha bg-white px-4 py-4">
        <h1 className="break-words text-xl font-semibold text-noite">Mais</h1>
        <p className="mt-1 text-sm text-texto-suave">
          {session?.user.email} · {role ?? 'sem papel atribuído'}
        </p>
      </header>

      <ul className="divide-y divide-linha bg-white">
        <li>
          <NavLink to="/baixar" className="flex items-center justify-between px-4 py-4">
            <span className="flex items-center gap-3 text-noite">
              <IconDownload width={20} height={20} />
              Baixar
            </span>
            <IconChevronRight width={18} height={18} className="text-texto-leve" />
          </NavLink>
        </li>
        {isAdmin(role) && (
          <li>
            <NavLink to="/compartilhar" className="flex items-center justify-between px-4 py-4">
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
            <NavLink to="/configuracoes" className="flex items-center justify-between px-4 py-4">
              <span className="flex items-center gap-3 text-noite">
                <IconSettings width={20} height={20} />
                Configurações
              </span>
              <IconChevronRight width={18} height={18} className="text-texto-leve" />
            </NavLink>
          </li>
        )}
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
