export interface DadosAcolhido {
  nome: string;
  pontos: number;
  presencas: number;
  ausencias: number;
  menos25: number;
  j1: number;
}

export type StatusChamada = 'presente' | 'ausente' | '-25' | 'j1';

export interface AcolhidoItem {
  id: string;
  nome: string;
}

export interface UsuarioItem {
  id: string;
  nomeCompleto?: string;
  nome?: string;
  email?: string;
  role?: string;
  isAdmin?: boolean;
}
