// Modelo educacional do simulador de apagão.
// ATENÇÃO: os coeficientes abaixo são HIPÓTESES DIDÁTICAS escolhidas para demonstração.
// Não foram ajustados a dados reais e os resultados não são previsão de danos.
// A página "Ciência" exibe estas mesmas tabelas a partir deste arquivo.

/** Cada medida preventiva corresponde a um setor, na mesma ordem de SECTORS. */
export const SECTORS = [
  { id: 'energia', name: 'Energia elétrica', weight: 1.1, measure: 'Energia de contingência (geradores, proteção de transformadores)' },
  { id: 'telecom', name: 'Telecomunicações', weight: 0.95, measure: 'Comunicação redundante (energia própria em torres, canais alternativos)' },
  { id: 'hospitais', name: 'Hospitais', weight: 0.72, measure: 'Continuidade hospitalar (geradores, combustível e protocolos)' },
  { id: 'transporte', name: 'Transporte', weight: 0.8, measure: 'Transporte de contingência (sinalização e operação em modo degradado)' },
  { id: 'financeiro', name: 'Sistemas financeiros', weight: 0.7, measure: 'Continuidade financeira (sites redundantes, operação offline)' },
  { id: 'abastecimento', name: 'Abastecimento', weight: 0.83, measure: 'Reservas e logística (estoques, bombeamento com energia própria)' },
];

/** Multiplicador sobre a perda inicial: infraestrutura mais preparada sofre menos. */
export const PREPARATION = [
  { id: 'baixo', name: 'Baixa', factor: 1.25 },
  { id: 'medio', name: 'Média', factor: 1.0 },
  { id: 'alto', name: 'Alta', factor: 0.75 },
];

/**
 * BENEFITS[setor][medida] = fração da perda do setor recuperada quando a medida está ativa.
 * Valores fora da diagonal representam dependências (ex.: energia de contingência ajuda os demais setores).
 */
export const BENEFITS = [
  [0.58, 0.06, 0.0, 0.0, 0.0, 0.02],
  [0.16, 0.55, 0.0, 0.02, 0.0, 0.02],
  [0.18, 0.09, 0.55, 0.0, 0.0, 0.03],
  [0.14, 0.1, 0.0, 0.52, 0.0, 0.04],
  [0.15, 0.16, 0.0, 0.0, 0.5, 0.0],
  [0.15, 0.08, 0.0, 0.06, 0.0, 0.53],
];

export const LOSS_PER_LEVEL = 12; // pontos de índice perdidos por nível G, antes de pesos
export const MAX_LOSS = 95;

/**
 * @param {number} g intensidade 1..5 (G1..G5)
 * @param {number} prep índice em PREPARATION (0..2)
 * @param {boolean[]} measures uma flag por setor
 * @returns {{id, name, before, after, loss}[]} índices didáticos 0..100 (não são porcentagens de serviço)
 */
export function simulate(g, prep, measures) {
  const exposure = PREPARATION[prep]?.factor ?? 1;
  return SECTORS.map((sector, i) => {
    const loss = Math.min(MAX_LOSS, g * LOSS_PER_LEVEL * exposure * sector.weight);
    const before = Math.round(100 - loss);
    const mitigation = BENEFITS[i].reduce((sum, b, j) => sum + (measures[j] ? b : 0), 0);
    const after = Math.min(100, Math.round(before + loss * mitigation));
    return { id: sector.id, name: sector.name, before, after, loss };
  });
}

export const average = (rows, key) => Math.round(rows.reduce((s, r) => s + r[key], 0) / rows.length);

/** Setor com menor índice "com medidas" (empate: o primeiro). */
export const weakest = (rows) => rows.reduce((w, r) => (r.after < w.after ? r : w), rows[0]);

// ---- estado compartilhável via URL ----
export const defaultState = () => ({ city: 'sao-paulo', g: 4, prep: 1, measures: SECTORS.map(() => true) });

export function encodeState(s) {
  const p = new URLSearchParams();
  p.set('cidade', s.city); p.set('g', String(s.g)); p.set('prep', String(s.prep));
  p.set('medidas', s.measures.map((m) => (m ? '1' : '0')).join(''));
  return p.toString();
}

export function decodeState(search, validCity = () => true) {
  const base = defaultState();
  const p = new URLSearchParams(search);
  const g = Number(p.get('g')); const prep = Number(p.get('prep'));
  const m = p.get('medidas') ?? '';
  return {
    city: validCity(p.get('cidade')) ? p.get('cidade') : base.city,
    g: Number.isInteger(g) && g >= 1 && g <= 5 ? g : base.g,
    prep: Number.isInteger(prep) && prep >= 0 && prep <= 2 ? prep : base.prep,
    measures: /^[01]{6}$/.test(m) ? [...m].map((c) => c === '1') : base.measures,
  };
}
