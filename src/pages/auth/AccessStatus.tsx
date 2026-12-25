import { supabase } from '../../lib/supabaseClient';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Button } from '../../components/Button';
import { IconCheck, IconClock, IconClose, IconLock } from '../../components/icons';

type Status = 'pendente' | 'recusado' | 'bloqueado';

const CONFIG: Record<
  Status,
  { badge: string; title: string; description: string; tone: 'sol' | 'brasa'; Icon: typeof IconClock }
> = {
  pendente: {
    badge: 'Aguardando aprovação',
    title: 'Sua conta foi criada',
    description: 'Seu cadastro foi enviado e está aguardando a aprovação de um administrador.',
    tone: 'sol',
    Icon: IconClock,
  },
  recusado: {
    badge: 'Acesso recusado',
    title: 'Seu acesso não foi aprovado',
    description: 'Seu acesso não foi aprovado. Fale com um administrador se achar que isso é engano.',
    tone: 'brasa',
    Icon: IconClose,
  },
  bloqueado: {
    badge: 'Acesso bloqueado',
    title: 'Seu acesso foi bloqueado',
    description: 'Seu acesso foi bloqueado. Fale com um administrador para entender o motivo.',
    tone: 'brasa',
    Icon: IconLock,
  },
};

const TIMELINE = [
  { title: 'Conta criada', description: 'Cadastro recebido.' },
  { title: 'Análise do administrador', description: 'Você está aqui.' },
  { title: 'Acesso liberado', description: 'Você entra no seu QTA.' },
];

export function AccessStatus({ status }: { status: string | null }) {
  const config = CONFIG[(status as Status) ?? 'pendente'] ?? CONFIG.pendente;
  const { badge, title, description, tone, Icon } = config;
  const toneClasses =
    tone === 'sol'
      ? { badge: 'bg-sol/15 text-noite', ring: 'bg-sol/15', solid: 'bg-sol text-noite' }
      : { badge: 'bg-brasa/10 text-brasa', ring: 'bg-brasa/10', solid: 'bg-brasa text-white' };

  return (
    <AuthLayout marketing={false}>
      <div className="flex flex-col items-center text-center">
        <span className={`flex h-24 w-24 items-center justify-center rounded-full ${toneClasses.ring}`}>
          <span className={`flex h-16 w-16 items-center justify-center rounded-full ${toneClasses.solid}`}>
            <Icon width={30} height={30} />
          </span>
        </span>

        <span
          className={`mt-5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${toneClasses.badge}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {badge}
        </span>

        <h1 className="mt-3 text-2xl font-bold text-noite">{title}</h1>
        <p className="mt-2 text-sm text-texto-suave">{description}</p>

        {status === 'pendente' && (
          <ol className="mt-6 w-full space-y-4 rounded-md bg-fundo p-4 text-left">
            {TIMELINE.map((step, i) => {
              const state = i === 0 ? 'done' : i === 1 ? 'current' : 'upcoming';
              return (
                <li key={step.title} className="flex gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      state === 'done'
                        ? 'bg-emerald-600 text-white'
                        : state === 'current'
                          ? 'bg-sol text-noite'
                          : 'bg-white text-texto-suave ring-1 ring-inset ring-linha'
                    }`}
                  >
                    {state === 'done' ? <IconCheck width={14} height={14} /> : state === 'current' ? <IconClock width={14} height={14} /> : i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-noite">{step.title}</p>
                    <p className="text-xs text-texto-suave">{step.description}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <Button variant="secondary" className="mt-6 w-full" onClick={() => supabase.auth.signOut()}>
          Voltar para o login
        </Button>
      </div>
    </AuthLayout>
  );
}
