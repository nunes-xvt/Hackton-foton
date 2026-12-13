import { h } from './lib/dom.js';

const KEY = 'dayzero.preparacao.v1';
let done = {};
try { done = JSON.parse(localStorage.getItem(KEY) ?? '{}') || {}; } catch { done = {}; }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* armazenamento indisponível: segue sem salvar */ } };

// Orientações gerais de boas práticas; não são recomendação oficial.
const DATA = {
  familias: {
    Antes: [
      ['f-agua', 'Reserve água potável e alimentos que não dependam de geladeira nem de fogão elétrico.', 'Dimensione para alguns dias e para todos da casa, incluindo crianças, idosos e animais.'],
      ['f-luz', 'Deixe lanternas, pilhas e baterias externas carregadas e fáceis de achar.'],
      ['f-radio', 'Tenha um rádio a pilha ou de manivela para acompanhar comunicados oficiais.'],
      ['f-contatos', 'Anote em papel telefones de emergência, familiares e médicos, e combine um ponto de encontro.'],
      ['f-remedios', 'Separe medicamentos de uso contínuo e cópias das receitas.', 'Se alguém usa equipamento de saúde que depende de energia, converse com o profissional sobre um plano alternativo.'],
      ['f-dinheiro', 'Guarde algum dinheiro em espécie, em notas pequenas.', 'Pagamentos eletrônicos podem falhar durante um apagão.'],
      ['f-carro', 'Mantenha o tanque do carro com combustível suficiente para uma emergência.'],
    ],
    Durante: [
      ['f-tel', 'Use o telefone só para o essencial, para não sobrecarregar a rede.'],
      ['f-geladeira', 'Evite abrir geladeira e freezer sem necessidade.'],
      ['f-desligar', 'Desligue da tomada aparelhos sensíveis, para evitar danos quando a energia voltar.'],
      ['f-co', 'Nunca use gerador, churrasqueira ou fogareiro a combustão em ambiente fechado.', 'Há risco de intoxicação por monóxido de carbono.'],
      ['f-oficial', 'Acompanhe as orientações da Defesa Civil e das autoridades locais.'],
      ['f-vizinhos', 'Verifique vizinhos que precisam de apoio, como idosos e pessoas com deficiência.'],
    ],
    Depois: [
      ['f-religar', 'Religue os aparelhos aos poucos, não todos de uma vez.'],
      ['f-alimentos', 'Descarte alimentos refrigerados que ficaram muitas horas sem refrigeração, em caso de dúvida.'],
      ['f-repor', 'Reponha os suprimentos usados e revise o plano da família.'],
    ],
  },
  servicos: {
    Antes: [
      ['s-mapa', 'Mapeie as dependências críticas de energia e de comunicação de cada serviço essencial.'],
      ['s-gerador', 'Teste geradores e confirme o estoque de combustível e a autonomia, com periodicidade definida.'],
      ['s-manual', 'Defina procedimentos de operação manual ou em modo degradado para as funções críticas.'],
      ['s-comunicacao', 'Tenha um canal de comunicação alternativo, independente da rede pública (por exemplo, rádio).'],
      ['s-alertas', 'Defina quem acompanha os avisos de clima espacial e quais níveis acionam o plano.', 'Fontes: NOAA SWPC e boletins do INPE/EMBRACE.'],
      ['s-backup', 'Mantenha cópias offline de cadastros e contatos essenciais.'],
      ['s-exercicio', 'Realize exercícios simulados e registre as lições aprendidas.'],
    ],
    Durante: [
      ['s-ativar', 'Ative o plano de continuidade e priorize as cargas e funções críticas.'],
      ['s-registro', 'Registre horários, falhas e decisões para a análise posterior.'],
      ['s-publico', 'Informe o público com mensagens oficiais, curtas e por canais que continuem funcionando.'],
      ['s-pessoas', 'Verifique pessoas dependentes de equipamentos elétricos sob a sua responsabilidade.'],
    ],
    Depois: [
      ['s-religar', 'Reenergize de forma gradual, verificando equipamentos antes de recolocá-los em operação.'],
      ['s-avaliacao', 'Faça uma avaliação pós-evento e atualize planos, estoques e contatos.'],
      ['s-compartilhar', 'Compartilhe os aprendizados com outras organizações da região.'],
    ],
  },
};

let audience = 'familias';
const groups = document.getElementById('groups');
const checks = new Map();

function render() {
  groups.replaceChildren();
  checks.clear();
  for (const [title, items] of Object.entries(DATA[audience])) {
    const list = h('ul', { class: 'checklist' }, items.map(([id, text, detail]) => {
      const input = h('input', { type: 'checkbox', id: `c-${id}` });
      input.checked = Boolean(done[id]);
      input.addEventListener('change', () => { if (input.checked) done[id] = true; else delete done[id]; persist(); progress(); });
      checks.set(id, input);
      return h('li', {}, h('label', { for: `c-${id}` }, input, h('span', {}, text, detail ? h('small', {}, detail) : null)));
    }));
    groups.append(h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', { class: 'panel-title' }, title === 'Antes' ? 'Antes do evento' : title === 'Durante' ? 'Durante o apagão' : 'Depois do apagão')), h('div', { class: 'panel-body' }, list)));
  }
  progress();
}

function progress() {
  const total = checks.size;
  const n = [...checks.values()].filter((c) => c.checked).length;
  document.getElementById('progress-text').textContent = `${n} de ${total} itens concluídos`;
  document.getElementById('progress-bar').style.width = `${total ? (n / total) * 100 : 0}%`;
}

document.querySelectorAll('[data-aud]').forEach((b) => b.addEventListener('click', () => {
  audience = b.dataset.aud;
  document.querySelectorAll('[data-aud]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  render();
}));
render();
