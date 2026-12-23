import type { Role } from '../types/database';

export interface TourStep {
  title: string;
  description: string;
}

const base: TourStep[] = [
  { title: 'Bem-vindo ao QTA', description: 'Aqui você acompanha o seu calendário anual, só seu. Use Ano, Mês ou Lista no menu para navegar.' },
  { title: 'Ano e Mês', description: 'No Ano você vê o resumo de cada mês; toque ou clique num mês para abrir a visão detalhada em Mês.' },
  { title: 'Lista', description: 'A Lista mostra todos os eventos em ordem, com os próximos em destaque no topo da tela.' },
  { title: 'Busca e filtros', description: 'Use a busca e o ícone de filtro para encontrar eventos por categoria ou responsável.' },
  { title: 'Criar e editar eventos', description: 'Toque no botão "+" para criar um evento, ou toque num evento existente para editar, duplicar ou excluir.' },
  {
    title: 'Compartilhar e Configurações',
    description:
      'Em Compartilhar você cria links públicos de leitura do seu calendário, sem exigir login. Em Configurações você gerencia suas categorias, responsáveis e o nome do seu QTA.',
  },
];

const adminExtra: TourStep = {
  title: 'Membros',
  description: 'Em Configurações > Membros você aprova, recusa ou bloqueia o acesso de novas contas ao sistema.',
};

export const TOUR_STEPS: Record<Role, TourStep[]> = {
  usuario: base,
  admin: [...base, adminExtra],
};
