/*
  DAY ZERO - Maquete de gerador a diesel com transferência automática (ATS)
  Placa: Arduino Uno R3 (Tinkercad Circuits)

  O que a maquete mostra:
   1) O potenciômetro A0 simula o índice Kp (0 a 9).
   2) Kp >= 7 por 2 s  -> "a rede caiu" (apagão solar). A lâmpada da casa apaga.
   3) O controlador dá a partida: o motor (o "motor a diesel") gira aos poucos,
      o buzzer imita a partida e, com o motor estável, a chave de transferência
      (relé) passa a casa para o gerador. A lâmpada acende de novo.
   4) O tanque consome diesel enquanto abastece a casa. Botão D2 reabastece.
   5) Kp < 5 por 8 s   -> rede volta; a casa volta para a rede e o motor
      esfria 5 s e desliga.
   6) Botão D3 = "pulso solar queima o controlador": o Arduino "morre" (tudo
      desligado). A partida manual (chave deslizante ligada direto ao motor)
      continua fazendo o motor girar e a luz de emergência acender, sem Arduino.

  IMPORTANTE: é um modelo em escala. O Tinkercad não simula um motor a diesel
  real. O motor de corrente contínua representa o motor, e a luminosidade
  da lâmpada representa a potência entregue pelo gerador.
*/
#include <LiquidCrystal.h>

// ---------- pinos ----------
const int PIN_KP      = A0;   // potenciômetro: Kp simulado
const int PIN_REFUEL  = 2;    // botão: reabastecer (liga ao GND)
const int PIN_BURN    = 3;    // botão: pulso solar queima o controlador
const int PIN_MOTOR   = 5;    // PWM -> transistor -> motor
const int PIN_BUZZER  = 6;    // buzzer: som da partida
const int PIN_ATS     = 7;    // -> transistor -> bobina do relé (ATS)
const int PIN_LED_GRID= 8;    // LED verde: rede presente
const int PIN_GEN_OUT = 9;    // PWM: saída do gerador (vai ao NO do relé)
const int PIN_LED_ALR = 10;   // LED vermelho: alarme / sem diesel
LiquidCrystal lcd(12, 11, A2, A3, A4, A5); // RS, E, D4..D7

// ---------- parâmetros da demonstração ----------
const float KP_TRIP        = 7.0;     // rede cai a partir daqui
const float KP_RETURN      = 5.0;     // rede volta abaixo daqui
const unsigned long T_TRIP   = 2000;  // ms com Kp alto para a rede cair
const unsigned long T_RETURN = 8000;  // ms com Kp baixo para a rede voltar
const unsigned long T_COOL   = 5000;  // ms de resfriamento do motor
const float FUEL_MAX       = 20.0;    // litros do tanque da maquete
const float BURN_L_PER_S   = 0.20;    // consumo em carga (acelerado p/ demo)
const float IDLE_L_PER_S   = 0.05;    // consumo em marcha lenta

enum State { REDE_OK, PARTIDA, AQUECENDO, GERADOR, ESFRIANDO, SEM_DIESEL, MORTO };
State st = REDE_OK;

float kp = 0, fuel = FUEL_MAX, rpm = 0;   // rpm de 0 a 255 (PWM)
bool gridUp = true;
unsigned long tHigh = 0, tLow = 0, tState = 0, tLast = 0;

void setRelay(bool onGenerator) { digitalWrite(PIN_ATS, onGenerator ? HIGH : LOW); }

void allOff() {
  analogWrite(PIN_MOTOR, 0); analogWrite(PIN_GEN_OUT, 0);
  digitalWrite(PIN_ATS, LOW); digitalWrite(PIN_LED_GRID, LOW);
  digitalWrite(PIN_LED_ALR, LOW); noTone(PIN_BUZZER);
}

void show(const char* a, const char* b) {
  lcd.setCursor(0, 0); lcd.print(a);
  lcd.setCursor(0, 1); lcd.print(b);
}

void pad(char* s) { int n = strlen(s); if (n > 16) n = 16; while (n < 16) s[n++] = ' '; s[16] = 0; }

void goTo(State s) { st = s; tState = millis(); }

void setup() {
  pinMode(PIN_REFUEL, INPUT_PULLUP);
  pinMode(PIN_BURN, INPUT_PULLUP);
  pinMode(PIN_MOTOR, OUTPUT); pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_ATS, OUTPUT); pinMode(PIN_LED_GRID, OUTPUT);
  pinMode(PIN_GEN_OUT, OUTPUT); pinMode(PIN_LED_ALR, OUTPUT);
  lcd.begin(16, 2);
  allOff();
  show("DAY ZERO        ", "gerador diesel  ");
  delay(1500);
  lcd.clear();
  tLast = millis();
}

void loop() {
  unsigned long now = millis();
  float dt = (now - tLast) / 1000.0; tLast = now;

  // ---- pulso solar queima o controlador ----
  if (digitalRead(PIN_BURN) == LOW && st != MORTO) {
    st = MORTO; allOff(); lcd.clear();
  }
  if (st == MORTO) { return; }   // controlador morto: só a partida manual funciona

  // ---- leitura do Kp simulado (0 a 9) ----
  kp = analogRead(PIN_KP) * 9.0 / 1023.0;

  // ---- reabastecer ----
  if (digitalRead(PIN_REFUEL) == LOW) { fuel += 4.0 * dt; if (fuel > FUEL_MAX) fuel = FUEL_MAX; }

  // ---- estado da rede (com histerese e tempo) ----
  if (gridUp) {
    if (kp >= KP_TRIP) { if (!tHigh) tHigh = now; if (now - tHigh >= T_TRIP) { gridUp = false; tHigh = 0; } }
    else tHigh = 0;
  } else {
    if (kp < KP_RETURN) { if (!tLow) tLow = now; if (now - tLow >= T_RETURN) { gridUp = true; tLow = 0; } }
    else tLow = 0;
  }
  digitalWrite(PIN_LED_GRID, gridUp ? HIGH : LOW);

  // ---- máquina de estados do gerador ----
  switch (st) {
    case REDE_OK:
      rpm = 0; setRelay(false);
      if (!gridUp) goTo(PARTIDA);
      break;

    case PARTIDA:   // virabrequim girando no motor de arranque
      rpm = min(120.0f, rpm + 60.0f * dt);          // sobe até ~47%
      tone(PIN_BUZZER, 200 + (int)(rpm * 3));
      fuel -= IDLE_L_PER_S * dt;
      if (now - tState > 2000) { noTone(PIN_BUZZER); goTo(AQUECENDO); }
      break;

    case AQUECENDO: // motor pega e estabiliza
      rpm = min(255.0f, rpm + 45.0f * dt);
      fuel -= IDLE_L_PER_S * dt;
      if (rpm >= 255) goTo(GERADOR);
      if (gridUp) goTo(ESFRIANDO);
      break;

    case GERADOR:   // ATS passa a casa para o gerador
      rpm = 255; setRelay(true);
      fuel -= BURN_L_PER_S * dt;
      if (gridUp) { setRelay(false); goTo(ESFRIANDO); }
      break;

    case ESFRIANDO: // rede voltou: casa na rede, motor esfria
      setRelay(false);
      rpm = max(0.0f, rpm - 40.0f * dt);
      fuel -= IDLE_L_PER_S * dt;
      if (now - tState > T_COOL) { rpm = 0; goTo(REDE_OK); }
      if (!gridUp) goTo(PARTIDA);
      break;

    case SEM_DIESEL:
      rpm = max(0.0f, rpm - 80.0f * dt); setRelay(false);
      if (fuel > 1.0) { goTo(gridUp ? REDE_OK : PARTIDA); }
      break;

    default: break;
  }

  if (fuel <= 0 && st != REDE_OK && st != SEM_DIESEL) { fuel = 0; goTo(SEM_DIESEL); }
  if (fuel < 0) fuel = 0;

  // ---- saídas ----
  analogWrite(PIN_MOTOR, (int)rpm);
  analogWrite(PIN_GEN_OUT, (st == GERADOR) ? (int)rpm : 0);
  bool lowFuel = fuel < 4.0;
  digitalWrite(PIN_LED_ALR, (st == SEM_DIESEL || (lowFuel && st != REDE_OK && (now / 400) % 2)) ? HIGH : LOW);

  // ---- display ----
  char l1[20], l2[20];
  char kps[8]; dtostrf(kp, 3, 1, kps);
  const char* nomes[] = { "REDE OK", "PARTINDO", "AQUECENDO", "GERADOR ON", "ESFRIANDO", "SEM DIESEL", "" };
  snprintf(l1, sizeof(l1), "Kp%s %s", kps, nomes[st]); pad(l1);
  char fs[8]; dtostrf(fuel, 4, 1, fs);
  int pct = (int)(rpm * 100.0 / 255.0);
  float rate = (st == GERADOR) ? BURN_L_PER_S : IDLE_L_PER_S;
  int mins = (st == REDE_OK) ? 0 : (int)(fuel / rate);   // segundos de autonomia na maquete
  snprintf(l2, sizeof(l2), "%sL %3d%% %3ds", fs, pct, mins); pad(l2);
  show(l1, l2);
  delay(40);
}
