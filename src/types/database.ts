export type Role = 'admin' | 'usuario';
export type MemberStatus = 'pendente' | 'aprovado' | 'recusado' | 'bloqueado';
export type EventType = 'atividade' | 'feriado';

export interface CalendarSettings {
  owner_id: string;
  name: string;
  year: number;
  pdf_header_text: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  sort_order: number;
  created_at: string;
}

export interface Responsible {
  id: string;
  name: string;
  created_at: string;
  created_by: string | null;
}

export interface Member {
  user_id: string;
  email: string;
  role: Role;
  status: MemberStatus;
  created_at: string;
}

export interface EventRow {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  start_time: string | null;
  location: string | null;
  category_id: string | null;
  notes: string | null;
  type: EventType;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventResponsible {
  event_id: string;
  responsible_id: string;
}

export interface ShareLink {
  id: string;
  token: string;
  created_by: string | null;
  created_at: string;
  revoked_at: string | null;
  filter_category_id: string | null;
  filter_responsible_id: string | null;
  label: string | null;
}
