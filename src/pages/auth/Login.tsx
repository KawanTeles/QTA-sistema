import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Field } from '../../components/Field';
import { Button } from '../../components/Button';
import { IconLock } from '../../components/icons';

type Modo = 'entrar' | 'criar' | 'recuperar';

function AvisoAprovacao() {
  return (
    <div className="mt-5 flex items-start gap-2.5 rounded-sm bg-aviso-fundo px-3 py-2.5 text-sm text-aviso-texto">
      <IconLock width={16} height={16} className="mt-0.5 shrink-0" />
      <p>Contas novas só entram depois que o administrador aprova o acesso.</p>
    </div>
  );
}

export default function Login() {
  const [modo, setModo] = useState<Modo>('entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [status, setStatus] = useState<'idle' | 'enviando'>('idle');
  const [erro, setErro] = useState<string | null>(null);
  const [cadastroOk, setCadastroOk] = useState(false);
  const [recuperarOk, setRecuperarOk] = useState(false);

  function trocarModo(novo: Modo) {
    setModo(novo);
    setErro(null);
    setCadastroOk(false);
    setRecuperarOk(false);
    setSenha('');
    setConfirmarSenha('');
    setMostrarSenha(false);
  }

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setStatus('enviando');
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    setStatus('idle');
    if (error) setErro('E-mail ou senha incorretos.');
  }

  async function recuperarSenha(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setStatus('enviando');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    setStatus('idle');
    if (error) {
      setErro('Não foi possível enviar o e-mail. Confira o endereço e tente de novo.');
      return;
    }
    setRecuperarOk(true);
  }

  async function criarConta(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (senha !== confirmarSenha) {
      setErro('As senhas não conferem.');
      return;
    }
    setStatus('enviando');
    const { error } = await supabase.auth.signUp({ email, password: senha });
    setStatus('idle');
    if (error) {
      setErro(
        error.message.toLowerCase().includes('already')
          ? 'Já existe uma conta com esse e-mail.'
          : 'Não foi possível criar a conta. Tente novamente.',
      );
      return;
    }
    setCadastroOk(true);
  }

  const senhaSuffix = (
    <button
      type="button"
      tabIndex={-1}
      onClick={() => setMostrarSenha((v) => !v)}
      className="text-sm font-semibold text-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2 rounded-sm"
    >
      {mostrarSenha ? 'Ocultar' : 'Mostrar'}
    </button>
  );

  if (modo === 'criar' && cadastroOk) {
    return (
      <AuthLayout>
        <h1 className="mb-1 text-2xl font-bold text-noite">Entrar</h1>
        <p className="text-sm text-texto-suave">
          Cadastro enviado. Aguarde a aprovação de um administrador para entrar: você vai ter o seu próprio QTA,
          vazio e privado.
        </p>
        <button
          type="button"
          onClick={() => trocarModo('entrar')}
          className="mt-4 text-sm font-semibold text-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2 rounded-sm"
        >
          Voltar para o login
        </button>
      </AuthLayout>
    );
  }

  if (modo === 'recuperar' && recuperarOk) {
    return (
      <AuthLayout marketing={false}>
        <h1 className="mb-1 text-2xl font-bold text-noite">Verifique seu e-mail</h1>
        <p className="text-sm text-texto-suave">
          Se houver uma conta com esse e-mail, enviamos um link para redefinir a senha. Verifique sua caixa de
          entrada.
        </p>
        <button
          type="button"
          onClick={() => trocarModo('entrar')}
          className="mt-4 text-sm font-semibold text-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2 rounded-sm"
        >
          Voltar para o login
        </button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout marketing={modo !== 'recuperar'}>
      <h1 className="mb-1 text-2xl font-bold text-noite">
        {modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Criar conta' : 'Redefinir senha'}
      </h1>
      <p className="mb-6 text-sm text-texto-suave">
        {modo === 'entrar' && 'Use o e-mail do seu cadastro.'}
        {modo === 'criar' && 'Crie sua conta para solicitar acesso.'}
        {modo === 'recuperar' && 'Informe seu e-mail para redefinir a senha.'}
      </p>

      <form
        className="space-y-4"
        onSubmit={modo === 'entrar' ? entrar : modo === 'criar' ? criarConta : recuperarSenha}
      >
        <Field
          label="E-mail"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="voce@email.com"
        />

        {modo !== 'recuperar' && (
          <Field
            label="Senha"
            type={mostrarSenha ? 'text' : 'password'}
            required
            minLength={6}
            autoComplete={modo === 'criar' ? 'new-password' : 'current-password'}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            placeholder="Sua senha"
            suffix={senhaSuffix}
          />
        )}

        {modo === 'criar' && (
          <Field
            label="Confirmar senha"
            type={mostrarSenha ? 'text' : 'password'}
            required
            minLength={6}
            autoComplete="new-password"
            value={confirmarSenha}
            onChange={(e) => setConfirmarSenha(e.target.value)}
            placeholder="Repita a senha"
          />
        )}

        <Button type="submit" variant="primary" className="w-full" disabled={status === 'enviando'}>
          {status === 'enviando'
            ? 'Enviando...'
            : modo === 'entrar'
              ? 'Entrar'
              : modo === 'criar'
                ? 'Criar conta'
                : 'Enviar link de redefinição'}
        </Button>

        {erro && <p className="text-sm text-brasa">{erro}</p>}

        <div className="flex items-center justify-center gap-1 text-sm text-texto-suave">
          {modo === 'entrar' && (
            <>
              Ainda não tem conta?{' '}
              <button
                type="button"
                onClick={() => trocarModo('criar')}
                className="font-semibold text-azul underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2 rounded-sm"
              >
                Criar conta
              </button>
            </>
          )}
          {modo === 'criar' && (
            <>
              Já tem conta?{' '}
              <button
                type="button"
                onClick={() => trocarModo('entrar')}
                className="font-semibold text-azul underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2 rounded-sm"
              >
                Entrar
              </button>
            </>
          )}
        </div>

        {modo === 'entrar' && (
          <p className="text-center text-sm">
            <button
              type="button"
              onClick={() => {
                setModo('recuperar');
                setErro(null);
              }}
              className="text-texto-suave underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2 rounded-sm"
            >
              Esqueci minha senha
            </button>
          </p>
        )}
        {modo === 'recuperar' && (
          <p className="text-center text-sm">
            <button
              type="button"
              onClick={() => trocarModo('entrar')}
              className="text-texto-suave underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul focus-visible:ring-offset-2 rounded-sm"
            >
              Voltar para o login
            </button>
          </p>
        )}
      </form>

      {modo !== 'recuperar' && <AvisoAprovacao />}
    </AuthLayout>
  );
}
