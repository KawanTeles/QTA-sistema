import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/Button';
import { useTourOpen } from '../lib/tour';

export default function Ajuda() {
  const openTour = useTourOpen();

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="Ajuda" description="Dicas rápidas para usar o QTA." />

      <div className="w-full max-w-2xl space-y-6 px-4 py-4">
        <Button variant="primary" onClick={openTour}>
          Rever tour de boas-vindas
        </Button>

        <section>
          <h2 className="mb-1 text-sm font-semibold text-noite">Atalhos no computador (tela Mês)</h2>
          <ul className="space-y-1 text-sm text-texto-suave">
            <li>← e → : vai para o mês anterior ou o próximo.</li>
            <li>T : volta para o mês de hoje (só funciona se o ano atual existir neste calendário).</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-1 text-sm font-semibold text-noite">No celular</h2>
          <ul className="space-y-1 text-sm text-texto-suave">
            <li>Deslize para o lado na tela Mês para trocar de mês.</li>
            <li>Toque num dia para ver os eventos dele; toque de novo (ou no botão "+") para criar um evento nessa data.</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-1 text-sm font-semibold text-noite">Categorias e feriados</h2>
          <p className="text-sm text-texto-suave">
            Cada categoria aparece sempre com a mesma cor em fundo suave, nunca só pela cor — o nome está sempre visível.
            Feriados e datas comemorativas aparecem com um destaque mais discreto que as atividades.
          </p>
        </section>
      </div>
    </div>
  );
}
