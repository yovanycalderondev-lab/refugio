# 🌿 Refugio — Tu espacio seguro digital
### Powered by Ollama · 100% local · Sin API keys

Un refugio digital de bienestar emocional. Conversas con una IA empática que corre **completamente en tu propia máquina o red**, sin enviar datos a ningún servicio externo.

---

## 🚀 Inicio rápido

### 1. Instalar y levantar Ollama

```bash
# Instalar Ollama (Linux/Mac)
curl -fsSL https://ollama.com/install.sh | sh

# Windows: descargar en https://ollama.com/download

# Descargar el modelo recomendado (eficiente y rápido)
ollama pull llama3.2

# Modelos más ligeros si tu equipo es limitado:
# ollama pull llama3.2:1b     (~800 MB)
# ollama pull phi3             (~2.3 GB)
# ollama pull qwen2.5:1.5b    (~1 GB)
```

### 2. Instalar y arrancar Refugio

```bash
# Clonar / descomprimir el proyecto
cd refugio

# Instalar dependencias (solo Express + dotenv, no requiere SDK de Anthropic)
npm install

# Configurar (opcional — los defaults funcionan sin tocar nada)
cp .env.example .env

# Arrancar
npm start
# → http://localhost:3000
```

### 3. Abrir la app

Navega a **http://localhost:3000** y listo. La primera vez verás el onboarding de personalización.

---

## ⚙️ Configuración desde la app

En **Ajustes → Conexión con Ollama** puedes:

- Cambiar la **URL de Ollama** (útil si lo tienes en otro equipo de tu red)
- **Ver todos los modelos instalados** con un clic en ↺
- **Cambiar de modelo** en tiempo real sin reiniciar
- Ver el **indicador de estado** (verde = conectado, rojo = sin conexión)

---

## 📦 Modelos recomendados

| Modelo | Tamaño | Ideal para |
|--------|--------|-----------|
| `llama3.2` | ~2 GB | Uso general, buena calidad |
| `llama3.2:1b` | ~800 MB | Equipos con poca RAM |
| `phi3` | ~2.3 GB | Muy eficiente, calidad alta |
| `qwen2.5:1.5b` | ~1 GB | Ultra ligero |
| `mistral` | ~4 GB | Mejor calidad, más lento |

```bash
# Instalar cualquiera:
ollama pull <nombre-modelo>
```

---

## 📁 Estructura del proyecto

```
refugio/
├── frontend/
│   ├── index.html          # HTML principal
│   ├── css/main.css        # Sistema de diseño completo
│   └── js/
│       ├── app.js          # Orquestador + config Ollama
│       ├── chat.js         # Chat con IA (vía proxy Ollama)
│       ├── audio.js        # Sonidos ambientales
│       ├── breathe.js      # Respiración guiada
│       └── diary.js        # Diario personal
├── backend/
│   └── server.js           # Express + proxy Ollama
├── .env.example
├── package.json
└── README.md
```

---

## 🔒 Privacidad

- **Cero datos en la nube** — Todo corre en tu máquina
- **Sin API keys** — No necesitas cuenta en ningún servicio
- **Diario local** — Las entradas se guardan solo en tu navegador (localStorage)
- El backend actúa solo como proxy entre el frontend y Ollama

---

## 🛠️ Variables de entorno

| Variable | Default | Descripción |
|----------|---------|-------------|
| `PORT` | `3000` | Puerto del servidor |
| `OLLAMA_URL` | `http://localhost:11434` | URL de Ollama |
| `OLLAMA_MODEL` | `llama3.2` | Modelo por defecto |

---

## 🌱 Próximas mejoras posibles

- Streaming de respuestas (texto aparece mientras se genera)
- Soporte para múltiples conversaciones guardadas
- Exportar diario como PDF
- Modo sin servidor (llamada directa a Ollama desde el navegador)
