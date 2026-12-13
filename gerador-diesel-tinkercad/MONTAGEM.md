# Maquete Day Zero: gerador a diesel com transferência automática (Tinkercad + Arduino)

**Objetivo:** mostrar, em escala, que um motor a diesel segue funcionando quando a rede cai num apagão solar. O Arduino faz o papel do controlador (detecta a queda, dá a partida e passa a casa para o gerador). Uma chave de partida manual prova o ponto principal: **o motor não depende da eletrônica**.

> Aviso honesto: o Tinkercad não simula um motor a diesel. O motor de corrente contínua representa o motor, e o brilho da lâmpada representa a potência do gerador. É uma maquete didática, não uma prova de engenharia. Em um gerador real, a partida elétrica e o regulador do alternador têm eletrônica. O que se mantém é que o motor diesel em si (injeção mecânica, sem vela de ignição) roda sem rede, e grandes motores têm partida manual ou a ar.

## 1. Peças (todas existem no Tinkercad Circuits)

| Qtd | Peça no Tinkercad | Função |
|---|---|---|
| 1 | Arduino Uno R3 | controlador |
| 1 | Placa de ensaio (breadboard) | montagem |
| 1 | Motor CC (DC Motor) | "motor a diesel" |
| 1 | Bateria 9 V | energia do motor |
| 2 | Transistor NPN de potência (TIP120) | aciona motor e relé |
| 1 | Relé SPDT (5 V) | chave de transferência (ATS) |
| 2 | Diodo 1N4007 | proteção (motor e bobina do relé) |
| 1 | Potenciômetro 10 kΩ | simula o índice Kp |
| 2 | Botão (pushbutton) | reabastecer; queimar controlador |
| 1 | Chave deslizante (slide switch) | partida manual |
| 1 | LCD 16x2 | estado, Kp, diesel, autonomia |
| 1 | Piezo (buzzer) | som da partida |
| 1 | LED verde | rede presente |
| 1 | LED vermelho | alarme / sem diesel |
| 1 | LED branco (ou amarelo) | "lâmpada da casa" |
| 1 | LED azul | luz de emergência (partida manual) |
| Resistores | 1 kΩ ×2, 220 Ω ×5, 470 Ω ×1, 10 kΩ não precisa (usa pull-up interno) | |

## 2. Ligações

**Alimentação:** 5 V e GND do Arduino nos trilhos da protoboard. O negativo da bateria de 9 V também vai ao trilho GND (terra comum).

**Entradas**
| Pino | Liga em |
|---|---|
| A0 | pino central do potenciômetro (extremos em 5 V e GND) |
| D2 | botão "Reabastecer" → outro lado no GND |
| D3 | botão "Pulso solar" → outro lado no GND |

**Motor e partida**
1. Motor: terminal (+) no **+9 V** da bateria. Terminal (−) no **coletor** do TIP120 (T1).
2. Diodo 1N4007 em paralelo com o motor: catodo (faixa) no +9 V, anodo no coletor.
3. T1: emissor no GND. Base ← resistor 1 kΩ ← **D5**.
4. **Partida manual:** chave deslizante ligada entre o **coletor de T1 e o GND**, em paralelo com o transistor. Fechada, o motor roda direto na bateria, sem passar pelo Arduino.
5. **Luz de emergência:** do +9 V → resistor 470 Ω → LED azul (anodo) → catodo no **coletor de T1**. Acende junto com o motor, mesmo com o Arduino morto.

**Chave de transferência (ATS)**
1. TIP120 (T2): emissor no GND, base ← 1 kΩ ← **D7**, coletor num lado da bobina do relé. O outro lado da bobina vai a 5 V. Diodo 1N4007 em paralelo com a bobina (catodo no lado de 5 V).
2. Contatos do relé: **NC (repouso)** ligado a **5 V** = rede. **NO** ligado ao **D9** = saída do gerador. **COM** → resistor 220 Ω → LED branco (anodo) → GND = lâmpada da casa.

**Indicadores**
| Pino | Liga em |
|---|---|
| D8 | 220 Ω → LED verde (rede) → GND |
| D10 | 220 Ω → LED vermelho (alarme) → GND |
| D6 | Piezo (+); o outro lado no GND |

**LCD 16x2 (sem I2C):** VSS→GND, VDD→5 V, VO→GND, RW→GND, RS→D12, E→D11, D4→A2, D5→A3, D6→A4, D7→A5, A (anodo da luz)→5 V via 220 Ω, K→GND. Os pinos D0–D3 ficam sem ligação.

## 3. Código

Abra "Código" → "Texto" no Tinkercad, apague o exemplo e cole o conteúdo de `gerador_diesel.ino`.

## 4. Roteiro da apresentação (2 minutos)

1. **Iniciar a simulação.** Potenciômetro baixo (Kp ≈ 2). LED verde aceso, lâmpada da casa acesa pela rede. LCD: `REDE OK`.
2. **Apagão solar:** gire o potenciômetro até Kp ≥ 7 e espere 2 s. O LED verde apaga e a lâmpada da casa apaga: a rede caiu.
3. **Partida:** o buzzer toca, o motor acelera, LCD `PARTINDO` e depois `AQUECENDO`.
4. **Gerador assume:** o relé estala, a lâmpada da casa acende de novo, LCD `GERADOR ON` com o diesel caindo e a autonomia.
5. **Combustível:** deixe cair abaixo de 4 L (LED vermelho pisca). Segure o botão D2 para reabastecer. Se zerar, o gerador para e a casa fica no escuro: "sem diesel, não tem milagre".
6. **Rede volta:** Kp < 5 por 8 s. A casa volta para a rede, o motor esfria 5 s e desliga.
7. **A prova principal:** aperte o botão D3 ("pulso solar queima o controlador"). O LCD apaga e tudo do Arduino desliga. Agora feche a **chave de partida manual**: o motor gira e a **luz azul de emergência** acende, sem nenhuma ajuda da eletrônica.
   - Para reiniciar o controlador, pare e inicie a simulação (num caso real, o controlador queimado precisa ser trocado).

## 5. O que a maquete mostra e o que não mostra

- **Mostra:** o motor diesel não precisa da rede, a lógica de uma chave de transferência (a mesma que evita ligar o gerador na rede da rua), a importância do estoque de combustível e a vantagem de ter uma partida independente da eletrônica.
- **Não mostra:** o comportamento real de um alternador, a tensão e a frequência da energia gerada, nem os efeitos de uma tempestade solar de verdade sobre cada componente. Os tempos (2 s, 8 s, consumo de 0,2 L/s) são acelerados de propósito.

## 6. Para colocar no site

O Tinkercad exige a sua conta para salvar o circuito. Depois de montar: **Compartilhar → Incorporar**, copie o código `<iframe>` e me envie. Eu coloco numa seção do site, com o texto de apoio.
