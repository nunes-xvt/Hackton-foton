# Day Zero — SolarShield (Dia Zero — Escudo Solar)

Projeto para o hackaton fóton · tema: **apagão solar**.

Plataforma educacional para **monitorar** a atividade solar com dados oficiais, **simular** os efeitos hipotéticos de uma tempestade geomagnética sobre seis setores e **preparar** famílias e serviços essenciais. Interface em português do Brasil.

> Projeto educacional. Não é sistema de alerta, não prevê apagões e não substitui NOAA, INPE ou Defesa Civil.

## Páginas

| Página | Arquivo | Conteúdo |
|---|---|---|
| Início | `index.html` | Imagem real do Sol (NASA/SDO) e indicadores atuais |
| Monitoramento | `monitoramento.html` | Kp, escala G, vento solar, raios X, previsão de 72 h, gráficos interativos |
| Simulador | `simulador.html` | Cidade, intensidade G1–G5, preparação, medidas; compara com e sem medidas |
| Mapa de riscos | `mapa-de-riscos.html` | Latitude geomagnética por cidade e efeitos NOAA por nível G |
| Preparação | `preparacao.html` | Listas para famílias e para serviços essenciais (progresso salvo no navegador) |
| Ciência | `ciencia.html` | Fontes, escala G, metodologia, limitações, caso de 1989, referências |
| Sobre o projeto | `sobre.html` | Objetivo, equipe, transparência sobre uso de IA, créditos |

## Dados reais, derivados e simulados

Toda informação na interface carrega um selo:

| Selo | Significado | Exemplos |
|---|---|---|
| **Dado real** | Publicado por NOAA SWPC ou NASA, sem alteração. Se a fonte falha, o painel avisa e **nenhum valor é inventado**. | Kp, previsão de Kp, vento solar, raios X, imagem do Sol |
| **Derivado** | Cálculo com regra pública a partir de dado real ou de geometria. | Escala G (a partir do Kp), classe de erupção, latitude geomagnética |
| **Simulação** | Cenário com hipóteses declaradas; não é previsão. | Todo o simulador |

Fontes consultadas diretamente pelo navegador (sem servidor, sem chave de API):

- `services.swpc.noaa.gov`: `noaa-planetary-k-index-forecast.json`, `noaa-planetary-k-index.json`, `solar-wind/plasma-1-day.json`, `solar-wind/plasma-2-hour.json`, `json/goes/primary/xrays-1-day.json`
- `sdo.gsfc.nasa.gov`: `assets/img/latest/latest_1024_{0304,0193,0171}.jpg` (crédito: NASA/SDO e equipes AIA, EVE e HMI)

Os parsers aceitam o formato atual (lista de objetos) e o antigo (matriz com cabeçalho) e descartam registros inválidos. Detalhes e limitações em `ciencia.html`.

## Executar

Não há build nem dependências. Os módulos JavaScript exigem um servidor HTTP (não funcionam abrindo o arquivo direto do disco):

```bash
npm start            # python3 -m http.server 8000
# ou: python3 -m http.server 8000
```

Abra <http://localhost:8000>.

## Testes

```bash
npm test             # Node >= 18, sem dependências
```

São 32 testes: interpretação dos dados da NOAA (formatos, valores inválidos, escala G, classes de raios X), invariantes do simulador (limites 0–100, medidas nunca pioram o índice, estado compartilhável por URL), cálculo da latitude geomagnética e verificações do site (menu e cabeçalho/rodapé idênticos nas 7 páginas, links e imports resolvem, sem emojis, sem degradês, sem scripts ou fontes de terceiros, paleta do briefing, selos de origem dos dados).

## Publicar no GitHub Pages

Todos os caminhos são relativos. Em *Settings → Pages*, escolha a branch e a pasta `/ (root)`. O site funciona em `https://<usuário>.github.io/Hackton-foton/`.

## Estrutura

```
index.html … sobre.html   7 páginas estáticas (cabeçalho e rodapé idênticos)
css/main.css              folha de estilo única, com a paleta em variáveis CSS
js/common.js              menu móvel
js/<página>.js            um módulo por página
js/lib/noaa.js            acesso e interpretação dos dados NOAA/SDO (funções puras)
js/lib/model.js           modelo do simulador (parâmetros exportados e exibidos em Ciência)
js/lib/charts.js          gráficos SVG próprios, com tooltip e teclado
js/lib/geo.js             latitude geomagnética (dipolo centrado)
data/americas.json        contornos do mapa (Natural Earth, domínio público)
scripts/build-map.mjs     como o mapa foi gerado
assets/favicon.svg
tests/                    testes (node:test)
legacy/                   protótipo anterior, preservado
```

## Design

Paleta: fundo `#08090B`, superfícies `#111317`, bordas `#25282E`, texto `#F5F5F5`, texto secundário `#9CA3AF` e laranja solar `#FF7800`, usado só para ação principal, valores em alerta e o cenário com medidas. Sem degradês, sem emojis, cantos de 2 px, tipografia do sistema (sem download de fontes) e movimento mínimo, desativado com `prefers-reduced-motion`. Acessibilidade: link para pular ao conteúdo, foco visível, `aria-current`, gráficos com resumo textual, navegação por setas e tabela de dados equivalente.

## Protótipo anterior

O protótipo de página única que estava na `main` foi movido para [`legacy/`](legacy/), sem alterações, e continua acessível em `legacy/index.html`. Suas funções (Kp, simulador, guia) foram reimplementadas e ampliadas nas novas páginas.

## Limitações conhecidas

- A imagem do Sol é carregada da NASA; se estiver indisponível, aparece um aviso no lugar.
- O NASA DONKI (eventos de clima espacial) não foi incluído, para evitar serviço adicional com limite de requisições.
- Os coeficientes do simulador são hipóteses de demonstração; a página *Ciência* os exibe e discute.
- Lista completa da equipe a preencher em `sobre.html`.

## Licença

MIT. Veja [LICENSE](LICENSE).
