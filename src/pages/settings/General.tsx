import { useEffect, useState } from 'react';
import { useSettings } from '../../lib/settingsStore';
import { updateSettings } from '../../lib/api/settings';
import { useToast } from '../../components/Toast';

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

  return (
    <div className="space-y-4 px-4 py-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-noite" htmlFor="cfg-name">
          Nome do calendário
        </label>
        <input
          id="cfg-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-11 w-full max-w-md rounded-sm border border-linha px-3 text-base text-noite outline-none focus:border-noite"
        />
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
          className="h-11 w-full max-w-[160px] rounded-sm border border-linha px-3 text-base text-noite outline-none focus:border-noite"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-noite" htmlFor="cfg-header">
          Texto do cabeçalho (usado nos PDFs)
        </label>
        <input
          id="cfg-header"
          value={header}
          onChange={(e) => setHeader(e.target.value)}
          className="h-11 w-full max-w-md rounded-sm border border-linha px-3 text-base text-noite outline-none focus:border-noite"
        />
      </div>
      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="min-h-[44px] rounded-sm bg-sol px-5 text-sm font-semibold text-noite disabled:opacity-60"
      >
        {saving ? 'Salvando...' : 'Salvar'}
      </button>
    </div>
  );
}
