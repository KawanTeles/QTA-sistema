import type { Role } from '../types/database';

export interface TourStep {
  title: string;
  description: string;
}

const base: TourStep[] = [
  { title: 'Bem-vindo ao QTA', description: 'Aqui você acompanha o calendário anual. Use Ano, Mês ou Lista no menu para navegar.' },
  { title: 'Ano e Mês', description: 'No Ano você vê o resumo de cada mês; toque ou clique num mês para abrir a visão detalhada em Mês.' },
  { title: 'Lista', description: 'A Lista mostra todos os eventos em ordem, com os próximos em destaque no topo da tela.' },
  { title: 'Busca e filtros', description: 'Use a busca e o ícone de filtro para encontrar eventos por categoria ou responsável.' },
];

export const TOUR_STEPS: Record<Role, TourStep[]> = {
  leitor: [...base, { title: 'Baixar', description: 'Em Baixar você exporta o calendário em PDF, Excel, CSV ou para a agenda do seu celular.' }],
  editor: [
    ...base,
    { title: 'Criar e editar eventos', description: 'Toque no botão "+" para criar um evento, ou toque num evento existente para editar, duplicar ou excluir.' },
  ],
  admin: [
    ...base,
    {
      title: 'Compartilhar e Configurações',
      description:
        'Em Compartilhar você cria links públicos de leitura, sem exigir login. Em Configurações você gerencia categorias, responsáveis e quem tem acesso ao QTA.',
    },
  ],
};
