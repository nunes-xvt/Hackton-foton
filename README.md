# Day Zero — SolarShield (Dia Zero — Escudo Solar)

Protótipo educacional para hackathon, independente de frameworks. Interface em português, sem dependências de instalação ou chaves de API.

## Executar

Na pasta `solarshield`, use `python -m http.server 8000` (ou `py -m http.server 8000` no Windows), depois acesse `http://localhost:8000`. Também é possível abrir `index.html` diretamente; dependendo do navegador, a consulta externa pode ser bloqueada nesse modo.

## Funcionalidades

- Página inicial responsiva, representação artística do Sol em CSS.
- Monitoramento do Kp observado por NOAA SWPC: última medição, horário de Brasília, histórico de até 12 registros, atualização a cada 5 minutos e tratamento de falhas.
- Simulador educativo de continuidade de energia, comunicação, saúde e abastecimento; comparação antes/depois de quatro medidas preventivas.
- Guia de preparação, explicação das hipóteses e referências.

Não é sistema de alerta operacional. Os índices simulados não são probabilidades, percentuais de serviço, previsão de apagão ou avaliações locais. A cidade escolhida é apenas um rótulo. As medidas e os coeficientes do modelo são ilustrativos. Não se usa Kp observado como entrada automática da simulação.

## Integração segura

O pacote deve entrar na pasta `solarshield/` do repositório compartilhado, sem substituir arquivos existentes. Se já houver pasta com esse nome, revisar conflitos antes de copiar. Verificar a arquitetura atual e integrar a navegação do projeto principal se necessário. Usar uma branch (ramificação) de funcionalidade, não alterar diretamente a `main`. Não versionar credenciais.

O mapa geográfico calibrado, previsão de chegada de eventos solares, NASA DONKI e modo offline completo não fazem parte desta versão.
