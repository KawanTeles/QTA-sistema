import { useEffect, useState } from 'react';
import { useSettings } from '../../lib/settingsStore';
import { updateSettings } from '../../lib/api/settings';
import { useToast } from '../../components/Toast';
import { Button } from '../../components/Button';

export function GeneralSection() {
  const { settings, reload } = useSettings();
  const toast = useToast();
  const [name, setName] = useState('');
  const [year, setYear] = useState(0);
  const [header, setHeader] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setName(settings.name);
      setYear(settings.year);
      setHeader(settings.pdf_header_text);
    }
  }, [settings]);

  async function handleSave() {
    setSaving(true);
    try {
      await updateSettings({ name, year, pdf_header_text: header });
      await reload();
      toast('Configurações salvas.');
    } catch {
      toast('Não foi possível salvar.', 'error');
    } finally {
      setSaving(false);
    }
  }

  const fieldClass = 'h-11 w-full rounded-sm border border-campo-borda bg-campo px-3 text-base text-noite outline-none focus:border-azul';

  return (
    <div className="space-y-5 px-4 py-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-noite" htmlFor="cfg-name">
          Nome do calendário
        </label>
        <input id="cfg-name" value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
        <p className="mt-1 text-xs text-texto-suave">Aparece no topo das telas e nas exportações.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-noite" htmlFor="cfg-year">
          Ano
        </label>
        <input
          id="cfg-year"
          type="number"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className={`${fieldClass} max-w-[160px]`}
        />
        <p className="mt-1 text-xs text-texto-suave">Define o ano mostrado por padrão em Ano e Mês.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-noite" htmlFor="cfg-header">
          Texto do cabeçalho
        </label>
        <input id="cfg-header" value={header} onChange={(e) => setHeader(e.target.value)} className={fieldClass} />
        <p className="mt-1 text-xs text-texto-suave">Usado no topo dos PDFs exportados em Baixar.</p>
      </div>
      <Button variant="primary" onClick={handleSave} disabled={saving}>
        {saving ? 'Salvando...' : 'Salvar'}
      </Button>
    </div>
  );
}
