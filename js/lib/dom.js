// Criação de elementos sem innerHTML: textos externos nunca são interpretados como HTML.
export function h(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === false || v === null || v === undefined) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}

/** Bloco padrão para fonte indisponível: diz o que falhou e que nada foi estimado. */
export function unavailable(source, retry) {
  return h('div', { class: 'state state--error', role: 'alert' },
    h('strong', {}, 'Dado indisponível'),
    h('p', {}, `Não foi possível obter os dados de ${source}. Nenhum valor foi estimado.`),
    retry ? h('button', { class: 'btn btn--small', type: 'button', onclick: retry, style: 'margin-top:10px' }, 'Tentar novamente') : null);
}

export const kv = (pairs) => h('dl', { class: 'kv' }, pairs.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
