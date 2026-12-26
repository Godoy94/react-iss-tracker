# ISS Tracker

Rastreador ao vivo da **Estação Espacial Internacional (ISS)** em português, com telemetria da [Where The ISS At API](https://wheretheiss.at/w/developer), mapa SVG com trilha orbital e histórico.

![Captura de tela do ISS Tracker](docs/screenshot.png)

## Funcionalidades

- Telemetria em tempo real: latitude, longitude, altitude, velocidade, visibilidade (luz do dia ou sombra da Terra) e diâmetro da área visível.
- Atualização automática configurável (5, 10, 30 ou 60 s), pausa/retomada e atualização manual.
- **Mapa-múndi SVG** (projeção equirretangular, contornos Natural Earth) com a posição da ISS, trilha orbital da última órbita (~90 min), ponto subsolar, lado noturno e área de visibilidade.
- **Histórico de telemetria** com estatísticas (altitude média, mínima/máxima, velocidade média) e opção de limpar.
- Painel com dados da órbita (período, voltas por dia, inclinação).
- Preferências salvas no `localStorage`.
- Estados de carregamento, erro com **Tentar novamente** e aviso quando uma atualização falha mantendo a última leitura.
- Layout responsivo.

## Stack

- React 19.3.1 + React DOM 19.3.1
- TypeScript 6.0.3
- Vite 8
- Vitest + Testing Library (fetch mockado, sem rede nos testes)
- ESLint 10
- GitHub Actions (Node 22)

## Estrutura de pastas

```
src/
├── components/     # TelemetryCards, WorldMap, HistoryTable, StatusViews
├── data/           # worldLand (contorno dos continentes em SVG)
├── hooks/          # useIssTracker, useLocalStorage
├── services/       # issApi
├── utils/          # geo (projeção, distâncias, formatação), preferences
├── types/          # tipos do domínio
├── test/           # setup e fixtures
├── App.tsx
└── main.tsx
```

## Como rodar

```bash
npm install
npm run dev
npm test
npm run lint
npm run build
npm run preview
```

## API

- `GET https://api.wheretheiss.at/v1/satellites/25544?units=kilometers`
- `GET https://api.wheretheiss.at/v1/satellites/25544/positions?timestamps=...&units=kilometers`
