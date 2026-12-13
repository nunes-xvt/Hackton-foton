# Maquete Day Zero: o Guardião (Tinkercad + Arduino)

**Ideia do produto:** uma caixa no quadro de distribuição que fica entre a rede e a casa. Ela mede a tensão, a distorção da onda e o índice Kp. Se algo sai do normal, **abre em milissegundos e isola a casa**, passa para a fonte própria (bateria ou gerador) e só religa quando a rede estiver boa por um tempo seguro. Se o próprio Guardião falhar, o relé cai aberto e a casa fica desconectada da rede (falha segura).

**O que ele protege:** os aparelhos, contra surtos, sobretensão, subtensão e onda deformada, que são o que costuma acontecer quando a rede cai e quando ela volta. **O que ele não faz:** não impede o apagão, não protege os transformadores da rede e não bloqueia a corrente induzida (GIC) que atinge as linhas de alta tensão. Ele não tem capacitor no neutro, de propósito: isso seria inseguro numa casa.

> Aviso: o Tinkercad não simula corrente alternada. Os potenciômetros "fingem" o que o aparelho mediria. Os limites (105 V, 140 V, 170 V, 8 %) e os tempos (60 ms, 5 s) são didáticos. Um produto real segue as normas da ABNT e da concessionária, e a instalação é feita por eletricista.

## 1. Peças (Tinkercad Circuits)

| Qtd | Peça | Função |
|---|---|---|
| 1 | Arduino Uno R3 + protoboard | controlador |
| 3 | Potenciômetro 10 kΩ | tensão, distorção e Kp simulados |
| 1 | Botão | SURTO |
| 2 | Chave deslizante | SEM GUARDIÃO; MODO PREVENTIVO |
| 1 | Relé SPDT 5 V | o "disjuntor" do Guardião |
| 1 | Transistor NPN (TIP120) + resistor 1 kΩ | aciona o relé |
| 1 | Diodo 1N4007 | proteção da bobina |
| 1 | LCD 16x2 | tensão, distorção, Kp e estado |
| 1 | Piezo | alarme |
| 1 | LED verde, 1 vermelho, 1 amarelo, 1 branco | rede, aberto, fonte própria, casa |
| 4 | Resistor 220 Ω | para os LEDs (e o backlight do LCD) |

## 2. Ligações

**Potenciômetros** (extremos em 5 V e GND, pino central no Arduino)
- Tensão da rede → **A0**
- Distorção (harmônicos) → **A1**
- Kp → **A2**

**Botão e chaves** (um lado no pino, outro lado no GND; usam o pull-up interno)
- Botão SURTO → **D2**
- Chave SEM GUARDIÃO → **D3**
- Chave MODO PREVENTIVO → **D13**

**Relé (o Guardião em si)**
1. TIP120: emissor no GND, base ← 1 kΩ ← **D7**, coletor numa ponta da bobina; outra ponta da bobina em 5 V. Diodo 1N4007 em paralelo com a bobina (faixa do lado de 5 V).
2. Contatos: **NO** em **5 V** (a "rede"), **NC** em **D9** (a "fonte própria"), **COM** → 220 Ω → **LED branco** → GND (a "casa").

**Indicadores**
| Pino | Liga em |
|---|---|
| D8 | 220 Ω → LED verde → GND (conectado à rede) |
| D10 | 220 Ω → LED vermelho → GND (Guardião aberto) |
| D5 | 220 Ω → LED amarelo → GND (fonte própria ativa) |
| D6 | Piezo (+), outro lado no GND |

**LCD 16x2:** VSS→GND, VDD→5 V, VO→GND, RW→GND, **RS→D12, E→D11, D4→A3, D5→A4, D6→A5, D7→D4**, A→5 V via 220 Ω, K→GND.

## 3. Código

"Código" → "Texto" no Tinkercad, apague o exemplo e cole o conteúdo de `guardiao_day_zero.ino`.

## 4. Roteiro da apresentação (2 minutos)

Comece com a simulação rodando, o potenciômetro de tensão no meio (≈127 V), distorção baixa e Kp baixo.

1. **Normal:** LCD `REDE OK`, LED verde aceso, casa (LED branco) ligada na rede.
2. **Subtensão/sobretensão:** gire a tensão abaixo de 105 V ou acima de 140 V. Em poucos milissegundos o relé abre, o vermelho acende e o amarelo (fonte própria) também. A casa continua acesa pela fonte própria. O LCD mostra a causa e o tempo que levou.
3. **Distorção:** leve o potenciômetro de distorção acima de 8 %. Mesmo efeito: onda deformada é como a rede se comporta perto de uma tempestade solar forte.
4. **Religação segura:** volte tudo ao normal. O LCD faz uma contagem de 5 s ("religa em 4s…") antes de fechar. Rede que oscila não religa.
5. **Modo preventivo:** ligue a chave D13 e leve o Kp acima de 8. O Guardião abre sozinho, antes de qualquer dano, e reconecta quando o Kp cai abaixo de 7.
6. **A prova do valor:** ligue a chave **SEM GUARDIÃO** (D3) e segure o botão **SURTO**. Sem proteção, o LCD mostra `APARELHO QUEIMOU`, o vermelho acende e o piezo apita sem parar. Reinicie a simulação, **desligue** a chave SEM GUARDIÃO e repita o surto: o Guardião abre na hora e o aparelho se salva.

## 5. O que mostra e o que não mostra

- **Mostra:** a lógica de um disjuntor inteligente com religação segura, a falha segura (relé normalmente aberto para a rede), a troca para fonte própria e o uso do Kp como aviso preventivo.
- **Não mostra:** corrente alternada real, o tempo de resposta de um produto de verdade (milissegundos de verdade exigem hardware dedicado, não um Arduino lendo potenciômetros), certificação elétrica e a proteção contra raios e surtos reais (que precisa de um DPS próprio, em paralelo).

## 6. Para o site

Para colocar a maquete no site: **Compartilhar → Incorporar** no Tinkercad e me enviar o código `<iframe>`. Eu crio a seção "Guardião Day Zero" com o texto de apoio.
