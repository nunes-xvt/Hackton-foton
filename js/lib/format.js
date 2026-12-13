// Formatação em português do Brasil, com horário de Brasília.
const TZ = 'America/Sao_Paulo';
const dateTime = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const dayHour = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const hourOnly = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });

export const fmtDateTime = (d) => dateTime.format(d).replace(',', '');
export const fmtDayHour = (d) => dayHour.format(d).replace(',', '');
export const fmtHour = (d) => hourOnly.format(d);
export const fmtNumber = (n, digits = 0) => n.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function fmtAgo(date, now = Date.now()) {
  const min = Math.round((now - date.getTime()) / 60000);
  if (min < 1) return 'agora há pouco';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 48) return `há ${h} h`;
  return `há ${Math.round(h / 24)} dias`;
}

/** Notação científica legível: 2,3e-6 → "2,3 × 10⁻⁶" */
export function fmtSci(n) {
  const [m, e] = n.toExponential(1).split('e');
  const sup = String(Number(e)).replace(/[-0-9]/g, (c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]);
  return `${Number(m).toLocaleString('pt-BR')} × 10${sup}`;
}
