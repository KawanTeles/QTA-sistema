import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useToast } from '../../components/Toast';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Field } from '../../components/Field';
import { Button } from '../../components/Button';

export default function NewPassword() {
  const toast = useToast();
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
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
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) {
      setSaving(false);
      setErro('Não foi possível definir a senha. Peça um novo link de redefinição.');
      return;
    }
    toast('Senha definida. Entrando...');
    window.location.href = '/';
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

  return (
    <AuthLayout marketing={false}>
      <h1 className="mb-1 text-2xl font-bold text-noite">Nova senha</h1>
      <p className="mb-6 text-sm text-texto-suave">Defina sua nova senha.</p>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <Field
          label="Nova senha"
          type={mostrarSenha ? 'text' : 'password'}
          required
          minLength={6}
          autoComplete="new-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          placeholder="••••••••"
          suffix={senhaSuffix}
        />
        <Field
          label="Confirmar nova senha"
          type={mostrarSenha ? 'text' : 'password'}
          required
          minLength={6}
          autoComplete="new-password"
          value={confirmarSenha}
          onChange={(e) => setConfirmarSenha(e.target.value)}
          placeholder="••••••••"
        />
        <Button type="submit" variant="primary" className="w-full" disabled={saving}>
          {saving ? 'Salvando...' : 'Salvar nova senha'}
        </Button>
        {erro && <p className="text-sm text-brasa">{erro}</p>}
      </form>
    </AuthLayout>
  );
}
