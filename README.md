# 🚌 Monitor Linha 867 — IA no Transporte Público RJ

Trabalho acadêmico de extensão universitária sobre **Inteligência Artificial aplicada ao Transporte Público**.

Monitora em tempo real a linha de ônibus **867 (Campo Grande ↔ Deodoro)** com:
- posição atual no mapa
- estimativa de tempo até cada ponto de parada
- atualização automática a cada 15 segundos
- modo offline com simulação de posição

---

## 📁 Estrutura de arquivos

```
bus867/
├── backend/
│   ├── main.py            ← API FastAPI (toda a lógica de IA e dados)
│   └── requirements.txt   ← dependências Python
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── page.tsx       ← tela principal (polling + UI)
    │   │   ├── layout.tsx     ← layout root
    │   │   └── globals.css    ← estilos
    │   ├── components/
    │   │   ├── BusMap.tsx     ← mapa Leaflet
    │   │   ├── StopList.tsx   ← lista de pontos com ETA
    │   │   └── StatusBadge.tsx← indicador online/sim/offline
    │   └── lib/
    │       └── api.ts         ← funções de fetch da API
    ├── .env.local
    ├── next.config.js
    └── package.json
```

---

## ⚙️ Pré-requisitos

- **Python 3.10+**
- **Node.js 18+**
- Conexão com internet (para a API DATA.RIO e tiles do mapa)

---

## 🚀 Instalação e execução

### 1. Backend (FastAPI)

```bash
cd bus867/backend

# Cria ambiente virtual (recomendado)
python -m venv venv
source venv/bin/activate      # Linux/Mac
# venv\Scripts\activate       # Windows

# Instala dependências
pip install -r requirements.txt

# Inicia o servidor
uvicorn main:app --reload --port 8000
```

O backend ficará disponível em: http://localhost:8000

Teste rápido: http://localhost:8000/status

### 2. Frontend (Next.js)

Abra **outro terminal**:

```bash
cd bus867/frontend

# Instala dependências
npm install

# Inicia o servidor de desenvolvimento
npm run dev
```

O frontend ficará disponível em: http://localhost:3000

---

## 🔌 Endpoints da API

| Endpoint  | Descrição                                     |
|-----------|-----------------------------------------------|
| `GET /status` | Health check do backend                   |
| `GET /bus`    | Posição atual do ônibus (lat/lon/speed)   |
| `GET /eta`    | ETA para cada ponto de parada             |

---

## 🤖 A "IA" do projeto

A inteligência artificial utilizada é propositalmente simples — adequada para um projeto acadêmico demonstrativo:

```
tempo_estimado = distância_restante / velocidade_efetiva

velocidade_efetiva = velocidade_média × fator_pico
  fator_pico = 0.7  (horários 7–9h e 17–19h)
  fator_pico = 1.0  (demais horários)
```

Isso representa um modelo preditivo baseado em:
- velocidade média histórica da linha (25 km/h)
- ajuste por horário de pico
- distância calculada pela fórmula de Haversine (GPS → km)

### Modo offline
Quando a API pública do RJ fica indisponível, o sistema:
1. mantém a última posição válida conhecida
2. avança progressivamente em direção ao próximo ponto
3. continua calculando ETA com base nessa posição simulada
4. exibe badge amarelo "Modo simulação"

---

## 📡 Fonte de dados

API pública de GPS dos ônibus (SPPO) da Prefeitura do Rio de Janeiro:
- https://www.data.rio/documents/PCRJ::transporte-rodovi%C3%A1rio-api-de-gps-dos-%C3%B4nibus-sppo/about

---

## 🗺️ Mapa

Utiliza **Leaflet** + **OpenStreetMap** (ambos gratuitos e sem chave de API).

---

## 📱 Mobile

A interface é responsiva e funciona bem em celular.
Acesse `http://<seu-ip-local>:3000` pelo celular na mesma rede Wi-Fi.

---

## 📚 Tecnologias

| Camada    | Tecnologia                     |
|-----------|-------------------------------|
| Backend   | Python 3 + FastAPI + httpx    |
| Frontend  | Next.js 14 + TypeScript       |
| Mapa      | Leaflet + React-Leaflet       |
| Dados     | API SPPO / DATA.RIO           |
| Estilo    | CSS puro (sem framework CSS)  |
