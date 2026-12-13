Você é um professor de eletrônica e Arduino, especialista no Tinkercad Circuits. Quero montar no Tinkercad uma maquete didática chamada "Guardião Day Zero", para uma apresentação sobre tempestade solar. Preciso que você me guie passo a passo e confira o projeto.

## O que a maquete representa
Uma caixa de proteção na entrada do quadro de energia de uma casa. Ela fica entre a rede elétrica e a casa, e:
- mede a tensão da rede, a distorção da onda (harmônicos) e o índice Kp (tempestade solar);
- se algo sair do normal, abre um relé em milissegundos e isola a casa da rede;
- ao isolar, a casa passa para uma fonte própria (bateria ou gerador);
- só reconecta depois que a rede ficar boa por 5 segundos (religação segura);
- o relé é "normalmente aberto" para a rede: se o Arduino falhar, a casa fica desconectada (falha segura).
O Tinkercad não simula corrente alternada, então três potenciômetros simulam as medições.

## Componentes (todos do Tinkercad Circuits)
- Arduino Uno R3 e protoboard
- 3 potenciômetros de 10 kΩ: A0 = tensão da rede (0 a 260 V), A1 = distorção (0 a 30 %), A2 = Kp (0 a 9)
- 1 botão (SURTO) em D2; 1 chave deslizante (SEM GUARDIÃO) em D3; 1 chave deslizante (MODO PREVENTIVO) em D13. Os três usam INPUT_PULLUP, ligados ao GND.
- 1 relé SPDT de 5 V, acionado por um transistor NPN TIP120 (base com 1 kΩ vindo de D7) e um diodo 1N4007 na bobina. Contato NO em 5 V (a "rede"), NC em D9 (a "fonte própria"), COM → 220 Ω → LED branco → GND (a "casa").
- LED verde em D8 (conectado à rede), LED vermelho em D10 (Guardião aberto), LED amarelo em D5 (fonte própria ativa), todos com 220 Ω.
- Piezo em D6.
- LCD 16x2 sem I2C: RS = D12, E = D11, D4 = A3, D5 = A4, D6 = A5, D7 = D4. VSS e VO e RW no GND, VDD em 5 V, anodo da luz em 5 V com 220 Ω, catodo no GND.

## Comportamento esperado
1. Normal (≈127 V, distorção baixa, Kp baixo): LCD "REDE OK", LED verde aceso, casa ligada na rede.
2. Tensão abaixo de 105 V ou acima de 140 V, ou distorção acima de 8 %, ou surto acima de 170 V: o relé abre, o vermelho e o amarelo acendem, a casa continua acesa pela fonte própria e o LCD mostra a causa e o tempo que levou para abrir.
3. Para religar, tudo precisa estar normal por 5 s, com contagem regressiva no LCD.
4. Modo preventivo (chave em D13 ligada): com Kp ≥ 8, abre sozinho; religa quando Kp < 7.
5. Chave SEM GUARDIÃO ligada + botão SURTO: o LCD mostra "APARELHO QUEIMOU", o vermelho acende e o piezo apita. Com o Guardião ligado, o mesmo surto não queima nada.

## O que eu quero de você
1. Confira se as ligações acima funcionam no Tinkercad e corrija o que estiver errado (principalmente o relé, o transistor e o LCD).
2. Me dê o passo a passo de montagem, na ordem, dizendo qual peça arrastar e como ligar cada pino.
3. Revise o código Arduino abaixo. Se achar erro, devolva o código corrigido inteiro.
4. Me diga como testar cada comportamento listado acima e o que devo ver.
5. Aponte qualquer limitação do Tinkercad que afete a maquete.
Não invente peças que não existem no Tinkercad. Se uma peça for diferente do que descrevi, diga o nome certo.

## Código Arduino
```cpp
/*
  DAY ZERO - Maquete do "Guardião": proteção da casa na entrada do quadro
  Placa: Arduino Uno R3 (Tinkercad Circuits)

  O que o Guardião faz (em escala):
   - Mede a tensão da rede, a distorção da onda (harmônicos) e o índice Kp.
   - Se algo sair do normal, abre o relé em milissegundos e isola a casa da rede.
   - Ao isolar, a casa passa para a fonte própria (bateria ou gerador).
   - Só reconecta depois que a rede ficar boa por um tempo seguro.
   - Relé "normalmente aberto" para a rede: se o próprio Guardião morrer,
     a casa fica desconectada da rede (falha segura).

  Simulação com 3 potenciômetros e 3 chaves:
   A0 = tensão da rede (0 a 260 V)     A1 = distorção/harmônicos (0 a 30 %)
   A2 = índice Kp (0 a 9)
   D2 = botão SURTO (pico de tensão, tipo religação da rede)
   D3 = chave "SEM GUARDIÃO" (liga = casa ligada direto na rede, sem proteção)
   D13 = chave "MODO PREVENTIVO" (liga = abre a rede com Kp >= 8)

  Limites usados na demonstração (valores didáticos, rede de 127 V):
   subtensão < 105 V | sobretensão > 140 V | surto > 170 V | THD > 8 %
  Num produto real os limites e tempos seguem as normas e a concessionária.

  IMPORTANTE: o Tinkercad não simula corrente alternada de verdade. Os
  potenciômetros "fingem" os valores medidos. É uma maquete didática.
*/
#include <LiquidCrystal.h>

const int PIN_V = A0, PIN_THD = A1, PIN_KP = A2;
const int PIN_SURGE = 2, PIN_BYPASS = 3, PIN_PREV = 13;
const int PIN_LED_YEL = 5;     // fonte própria ativa
const int PIN_BUZZ = 6;
const int PIN_RELAY = 7;       // via transistor: HIGH = casa na REDE
const int PIN_LED_GRN = 8;     // conectado à rede
const int PIN_OWN = 9;         // fonte própria (vai ao NC do relé)
const int PIN_LED_RED = 10;    // Guardião aberto
LiquidCrystal lcd(12, 11, A3, A4, A5, 4); // RS, E, D4, D5, D6, D7

const int V_LOW = 105, V_HIGH = 140, V_SURGE = 170;
const int THD_TRIP = 8, THD_OK = 5;
const float KP_PREV = 8.0, KP_OK = 7.0;
const unsigned long T_DEBOUNCE = 60;     // ms antes de abrir (lento p/ ser visível)
const unsigned long T_RECONNECT = 5000;  // ms de rede boa antes de religar (real: 1 min ou mais)

bool closed = true;          // relé fechado na rede?
bool burned = false;         // aparelho queimou (só sem Guardião)
const char* cause = "";
unsigned long tFault = 0, tGood = 0, tTrip = 0, tLast = 0;
unsigned long msToOpen = 0;

void show(const char* a, const char* b) {
  char l1[20], l2[20];
  snprintf(l1, sizeof(l1), "%-16s", a); snprintf(l2, sizeof(l2), "%-16s", b);
  l1[16] = 0; l2[16] = 0;
  lcd.setCursor(0, 0); lcd.print(l1);
  lcd.setCursor(0, 1); lcd.print(l2);
}

void setup() {
  pinMode(PIN_SURGE, INPUT_PULLUP); pinMode(PIN_BYPASS, INPUT_PULLUP); pinMode(PIN_PREV, INPUT_PULLUP);
  pinMode(PIN_LED_YEL, OUTPUT); pinMode(PIN_BUZZ, OUTPUT); pinMode(PIN_RELAY, OUTPUT);
  pinMode(PIN_LED_GRN, OUTPUT); pinMode(PIN_OWN, OUTPUT); pinMode(PIN_LED_RED, OUTPUT);
  lcd.begin(16, 2);
  show("GUARDIAO", "DAY ZERO");
  digitalWrite(PIN_RELAY, LOW); digitalWrite(PIN_OWN, LOW);
  delay(1200);                       // arranca aberto: só liga depois de checar a rede
  lcd.clear();
  tLast = millis();
}

void loop() {
  unsigned long now = millis();

  // ---- "medições" simuladas ----
  float v = analogRead(PIN_V) * 260.0 / 1023.0;
  float thd = analogRead(PIN_THD) * 30.0 / 1023.0;
  float kp = analogRead(PIN_KP) * 9.0 / 1023.0;
  bool surge = (digitalRead(PIN_SURGE) == LOW);
  bool bypass = (digitalRead(PIN_BYPASS) == LOW);     // chave ligada = SEM Guardião
  bool prev = (digitalRead(PIN_PREV) == LOW);
  if (surge) v += 150.0;                              // pico por cima da tensão

  // ---- SEM GUARDIÃO: casa direto na rede ----
  if (bypass) {
    closed = true; tFault = 0; tGood = 0;
    digitalWrite(PIN_RELAY, HIGH); digitalWrite(PIN_OWN, LOW);
    if (v > V_SURGE && !burned) burned = true;        // sem proteção, o pico queima
    digitalWrite(PIN_LED_GRN, HIGH); digitalWrite(PIN_LED_RED, burned ? HIGH : LOW);
    digitalWrite(PIN_LED_YEL, LOW);
    if (burned) tone(PIN_BUZZ, 400); else noTone(PIN_BUZZ);
    char l1[20], l2[20];
    snprintf(l1, sizeof(l1), "%3dV %2d%% Kp%d", (int)v, (int)thd, (int)kp);
    snprintf(l2, sizeof(l2), "%s", burned ? "APARELHO QUEIMOU" : "SEM GUARDIAO");
    show(l1, l2);
    delay(40); return;
  }

  // ---- condições de falha ----
  const char* why = "";
  if (v > V_SURGE) why = "SURTO";
  else if (v > V_HIGH) why = "SOBRETENSAO";
  else if (v < V_LOW) why = "SUBTENSAO";
  else if (thd > THD_TRIP) why = "HARMONICOS";
  else if (prev && kp >= KP_PREV) why = "TEMPESTADE KP";
  bool fault = (why[0] != 0);

  bool healthy = (v >= V_LOW + 10 && v <= V_HIGH - 5 && thd < THD_OK && !(prev && kp >= KP_OK));

  if (closed) {
    if (fault) {
      if (!tFault) tFault = now;
      // surto abre na hora; o resto após um pequeno filtro
      if (strcmp(why, "SURTO") == 0 || now - tFault >= T_DEBOUNCE) {
        closed = false; cause = why; msToOpen = now - tFault; tTrip = now; tGood = 0;
        tone(PIN_BUZZ, 1500, 150);
      }
    } else tFault = 0;
  } else {
    if (healthy) { if (!tGood) tGood = now; if (now - tGood >= T_RECONNECT) { closed = true; tGood = 0; tFault = 0; } }
    else tGood = 0;
  }

  // ---- saídas ----
  digitalWrite(PIN_RELAY, closed ? HIGH : LOW);
  digitalWrite(PIN_OWN, closed ? LOW : HIGH);         // fonte própria pronta
  digitalWrite(PIN_LED_GRN, closed ? HIGH : LOW);
  digitalWrite(PIN_LED_RED, closed ? LOW : HIGH);
  digitalWrite(PIN_LED_YEL, closed ? LOW : HIGH);

  // ---- display ----
  char l1[20], l2[20];
  snprintf(l1, sizeof(l1), "%3dV %2d%% Kp%d", (int)v, (int)thd, (int)kp);
  if (closed) snprintf(l2, sizeof(l2), "REDE OK");
  else if (healthy && tGood) snprintf(l2, sizeof(l2), "religa em %ds", (int)((T_RECONNECT - (now - tGood)) / 1000) + 1);
  else snprintf(l2, sizeof(l2), "%.9s %lums", cause, msToOpen);
  show(l1, l2);
  delay(20);
}
```
