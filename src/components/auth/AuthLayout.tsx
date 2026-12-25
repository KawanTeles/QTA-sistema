import type { ReactNode } from 'react';
import { BrandMark } from '../BrandMark';
import { IconMonth, IconDownload, IconShare } from '../icons';
import { CalendarIllustration } from './CalendarIllustration';

const VALUE_ITEMS = [
  { Icon: IconMonth, label: 'Cada conta tem o seu próprio QTA' },
  { Icon: IconDownload, label: 'Baixe em PDF, Excel ou agenda' },
  { Icon: IconShare, label: 'Compartilhe por link, só para leitura' },
];

interface AuthLayoutProps {
  children: ReactNode;
  /** true (padrão): ilustração + frase de valor + 3 itens — login e cadastro. false: versão compacta — recuperação de senha e estados de acesso. */
  marketing?: boolean;
}

/** Casca das telas de autenticação: painel noite no topo (celular) ou à esquerda (computador) + folha/cartão branco com o formulário. */
export function AuthLayout({ children, marketing = true }: AuthLayoutProps) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-fundo md:flex-row">
      <div
        className={`relative overflow-hidden bg-gradient-to-b from-noite to-noite-2 px-6 pt-8 ${
          marketing ? 'pb-16' : 'pb-12'
        } md:px-16 md:py-16 ${marketing ? 'md:flex md:w-[46%] md:flex-col md:justify-center' : 'md:hidden'}`}
      >
        <BrandMark subtitle={marketing ? 'Quadro de Trabalho Anual' : undefined} />

        {marketing && (
          <>
            <CalendarIllustration className="mx-auto mt-6 w-36 md:mx-0 md:my-10 md:w-64" />
            <h1 className="mt-6 max-w-xs text-2xl font-bold leading-snug text-white md:hidden">
              Seu calendário de atividades, só seu.
            </h1>
            <h1 className="hidden max-w-sm text-4xl font-bold leading-tight text-white md:block">
              O calendário de atividades do ano, num só lugar e só seu.
            </h1>
            <ul className="mt-10 hidden flex-col gap-4 md:flex">
              {VALUE_ITEMS.map(({ Icon, label }) => (
                <li key={label} className="flex items-center gap-3 text-sm font-medium text-sobre-forte">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-white/10 text-sol">
                    <Icon width={18} height={18} />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="flex flex-1 items-start justify-center md:items-center md:px-10 md:py-10">
        <div className="-mt-7 w-full max-w-md rounded-t-xl bg-white p-6 shadow-sm md:mt-0 md:rounded-md md:p-10">
          {children}
        </div>
      </div>
    </div>
  );
}
