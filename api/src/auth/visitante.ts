import type { Perfil } from '../perfil/tipos';

// Acesso de visitante: quem só quer conhecer o sistema (ex.: recrutador) entra sem cadastro.
// Cada visitante ganha uma conta temporária só dele, com um perfil de exemplo já preenchido,
// para um não atrapalhar o outro. Essas contas somem sozinhas depois de VALIDADE_VISITANTE_HORAS.

// ".invalid" é um domínio reservado (RFC 2606): nunca vai existir um e-mail real nele.
export const DOMINIO_VISITANTE = 'visitante.radar-estagios.invalid';
export const VALIDADE_VISITANTE_HORAS = 24;

// Perfil de exemplo: estudante de ADS full stack, buscando estágio em qualquer modalidade.
export const PERFIL_VISITANTE: Perfil = {
  habilidades: [
    'javascript',
    'typescript',
    'html-css',
    'react',
    'nodejs',
    'express',
    'apis-rest',
    'sql',
    'postgresql',
    'git',
    'logica',
  ],
  formatura: '2028-06',
  nivelIngles: 'intermediario',
  modalidades: ['presencial', 'hibrido', 'remoto'],
};

export function ehEmailVisitante(email: string): boolean {
  return email.trim().toLowerCase().endsWith(`@${DOMINIO_VISITANTE}`);
}
