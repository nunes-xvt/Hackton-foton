// Cidades de referência. Coordenadas geográficas aproximadas (centro urbano).
// A cidade é apenas um contexto: o modelo do simulador não usa dados locais.
export const CITIES = [
  { id: 'sao-paulo', name: 'São Paulo', lat: -23.55, lon: -46.63 },
  { id: 'rio-de-janeiro', name: 'Rio de Janeiro', lat: -22.91, lon: -43.17 },
  { id: 'brasilia', name: 'Brasília', lat: -15.79, lon: -47.88 },
  { id: 'belo-horizonte', name: 'Belo Horizonte', lat: -19.92, lon: -43.94 },
  { id: 'curitiba', name: 'Curitiba', lat: -25.43, lon: -49.27 },
  { id: 'porto-alegre', name: 'Porto Alegre', lat: -30.03, lon: -51.23 },
  { id: 'salvador', name: 'Salvador', lat: -12.97, lon: -38.51 },
  { id: 'recife', name: 'Recife', lat: -8.05, lon: -34.88 },
  { id: 'fortaleza', name: 'Fortaleza', lat: -3.73, lon: -38.53 },
  { id: 'belem', name: 'Belém', lat: -1.46, lon: -48.5 },
  { id: 'manaus', name: 'Manaus', lat: -3.12, lon: -60.02 },
  { id: 'montreal', name: 'Montreal (Canadá)', lat: 45.5, lon: -73.57, note: 'Referência histórica: apagão de março de 1989' },
];
export const cityById = (id) => CITIES.find((c) => c.id === id) ?? CITIES[0];
