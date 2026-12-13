// Escala G da NOAA, em resumo traduzido de https://www.spaceweather.gov/noaa-scales-explanation
// (conferido em 13/12/2026). Os locais de aurora citados são dos Estados Unidos, como na fonte.
export const GSCALE = [
  { g: 1, name: 'Fraca', kp: '5', freq: '1.700 por ciclo (cerca de 900 dias)',
    grid: 'Flutuações fracas na rede elétrica.',
    space: 'Impacto pequeno possível nas operações de satélites.',
    other: 'Animais migratórios podem ser afetados. Auroras comuns em latitudes altas (norte de Michigan e Maine).' },
  { g: 2, name: 'Moderada', kp: '6', freq: '600 por ciclo (cerca de 360 dias)',
    grid: 'Alarmes de tensão em latitudes altas. Tempestades longas podem danificar transformadores.',
    space: 'Correções de orientação comandadas do solo. Variações de arrasto afetam previsões de órbita.',
    other: 'Desvanecimento de rádio HF em latitudes mais altas. Auroras até Nova York e Idaho.' },
  { g: 3, name: 'Forte', kp: '7', freq: '200 por ciclo (cerca de 130 dias)',
    grid: 'Correções de tensão necessárias. Falsos alarmes em alguns dispositivos de proteção.',
    space: 'Carga elétrica na superfície, maior arrasto em satélites de órbita baixa e correções de orientação.',
    other: 'Problemas intermitentes em navegação por satélite e por baixa frequência; rádio HF intermitente. Auroras até Illinois e Oregon.' },
  { g: 4, name: 'Severa', kp: '8 (incluindo 9−)', freq: '100 por ciclo (cerca de 60 dias)',
    grid: 'Possíveis problemas de tensão generalizados. Alguns sistemas de proteção podem desligar ativos importantes indevidamente.',
    space: 'Carga elétrica na superfície, problemas de rastreamento e correções de orientação.',
    other: 'Correntes em oleodutos. Rádio HF esporádico. Navegação por satélite degradada por horas e navegação de baixa frequência perturbada. Auroras até Alabama e norte da Califórnia.' },
  { g: 5, name: 'Extrema', kp: '9', freq: '4 por ciclo (cerca de 4 dias)',
    grid: 'Problemas generalizados de tensão e proteção, possível colapso de partes da rede e danos a transformadores.',
    space: 'Carga elétrica extensa na superfície, problemas de orientação e de rastreamento.',
    other: 'Correntes muito altas em oleodutos. Rádio HF pode ficar impossível por 1 a 2 dias. Navegação por satélite degradada por dias; navegação de baixa frequência fora do ar por horas. Auroras até a Flórida e o sul do Texas.' },
];
