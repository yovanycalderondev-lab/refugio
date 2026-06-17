// ══════════════════════════════════════════════════════════════
// Refugio — Backend con Ollama Cloud API
// Usa la API key de Ollama Cloud (ollama.com)
// La key se guarda en .env, nunca en el frontend
// ══════════════════════════════════════════════════════════════

require('dotenv').config()
const express = require('express')
const cors    = require('cors')
const path    = require('path')

const app  = express()
const PORT = process.env.PORT || 3000

// ── Configuración de Ollama Cloud ──
const OLLAMA_API_KEY = process.env.OLLAMA_API_KEY  // Tu key del .env
const OLLAMA_BASE    = 'https://api.ollama.com'    // Endpoint de Ollama Cloud
const DEFAULT_MODEL  = process.env.OLLAMA_MODEL || 'llama3.2'

// Comprobar que hay API key al arrancar
if (!OLLAMA_API_KEY) {
  console.warn('⚠️  OLLAMA_API_KEY no encontrada en .env — las peticiones fallarán')
}

// Middlewares
app.use(cors())
app.use(express.json({ limit: '20kb' }))
app.use(express.static(path.join(__dirname, '../frontend')))

// ════════════════════════════════════════════════════════════════
// ENDPOINT: /api/chat
// Recibe historial + system prompt y llama a Ollama Cloud
// Usa el formato OpenAI-compatible de Ollama (/v1/chat/completions)
// ════════════════════════════════════════════════════════════════
app.post('/api/chat', async (req, res) => {
  const {
    messages,
    systemPrompt = '',
    model,
  } = req.body

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages es requerido' })
  }

  if (!OLLAMA_API_KEY) {
    return res.status(500).json({
      error: 'API key de Ollama no configurada. Añádela en el archivo .env',
      code: 'NO_API_KEY'
    })
  }

  const modelToUse = model || DEFAULT_MODEL

  // Ollama Cloud usa el formato OpenAI: system como primer mensaje
  const ollamaMessages = systemPrompt
    ? [{ role: 'system', content: systemPrompt }, ...messages]
    : messages

  const payload = {
    model:    modelToUse,
    messages: ollamaMessages,
    stream:   false,
    options: {
      temperature:    0.75,
      num_predict:    250,   // respuestas cortas y naturales
      repeat_penalty: 1.1,
    }
  }

  console.log(`[Ollama Cloud] modelo: ${modelToUse}`)

  try {
    const controller = new AbortController()
    const timeout    = setTimeout(() => controller.abort(), 60000)

    // Ollama Cloud usa /api/chat con Authorization header
    const response = await fetch(`${OLLAMA_BASE}/api/chat`, {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${OLLAMA_API_KEY}`
      },
      body:   JSON.stringify(payload),
      signal: controller.signal
    })

    clearTimeout(timeout)

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      console.error(`[Ollama Cloud] Error ${response.status}:`, errText.slice(0, 200))

      if (response.status === 401) {
        return res.status(401).json({
          error: 'API key inválida o expirada. Revisa tu key en ollama.com',
          code:  'INVALID_API_KEY'
        })
      }
      if (response.status === 404) {
        return res.status(404).json({
          error: `Modelo "${modelToUse}" no disponible en Ollama Cloud`,
          code:  'MODEL_NOT_FOUND'
        })
      }
      if (response.status === 429) {
        return res.status(429).json({
          error: 'Demasiadas peticiones. Espera un momento e intenta de nuevo.',
          code:  'RATE_LIMIT'
        })
      }
      return res.status(response.status).json({
        error: `Error de Ollama Cloud (${response.status})`,
        code:  'API_ERROR'
      })
    }

    const data = await response.json()

    // Ollama /api/chat devuelve: { message: { role, content }, done, ... }
    const text = data?.message?.content || ''

    if (!text) {
      return res.status(500).json({ error: 'Respuesta vacía de Ollama Cloud', code: 'EMPTY_RESPONSE' })
    }

    console.log(`[Ollama Cloud] OK — ${text.length} chars`)

    res.json({
      text,
      model: data.model || modelToUse
    })

  } catch (err) {
    if (err.name === 'AbortError') {
      return res.status(504).json({ error: 'La petición tardó demasiado. Intenta de nuevo.', code: 'TIMEOUT' })
    }
    console.error('[Ollama Cloud] Error inesperado:', err.message)
    res.status(500).json({ error: 'Error interno del servidor', code: 'INTERNAL_ERROR' })
  }
})

// ════════════════════════════════════════════════════════════════
// ENDPOINT: /api/ollama/models
// Lista los modelos disponibles en Ollama Cloud
// ════════════════════════════════════════════════════════════════
app.get('/api/ollama/models', async (req, res) => {
  if (!OLLAMA_API_KEY) {
    return res.json({ models: [], error: 'API key no configurada' })
  }

  try {
    const r = await fetch(`${OLLAMA_BASE}/api/tags`, {
      headers: { 'Authorization': `Bearer ${OLLAMA_API_KEY}` },
      signal:  AbortSignal.timeout(8000)
    })

    if (!r.ok) {
      return res.status(r.status).json({ models: [], error: `Error ${r.status}` })
    }

    const data   = await r.json()
    const models = (data.models || []).map(m => ({
      name:     m.name,
      size:     m.size ? formatBytes(m.size) : null,
      modified: m.modified_at ? new Date(m.modified_at).toLocaleDateString('es-ES') : null
    }))

    res.json({ models, default: DEFAULT_MODEL })

  } catch (_) {
    res.status(503).json({ models: [], error: 'No se pudieron obtener los modelos' })
  }
})

// ════════════════════════════════════════════════════════════════
// ENDPOINT: /api/ollama/status
// Verifica si la API key es válida y el servicio está disponible
// ════════════════════════════════════════════════════════════════
app.get('/api/ollama/status', async (req, res) => {
  if (!OLLAMA_API_KEY) {
    return res.json({ online: false, reason: 'API key no configurada' })
  }

  try {
    const r = await fetch(`${OLLAMA_BASE}/api/version`, {
      headers: { 'Authorization': `Bearer ${OLLAMA_API_KEY}` },
      signal:  AbortSignal.timeout(5000)
    })

    if (r.status === 401) {
      return res.json({ online: false, reason: 'API key inválida' })
    }

    const data = await r.json().catch(() => ({}))
    res.json({ online: true, version: data.version || '—' })

  } catch (_) {
    res.json({ online: false, reason: 'Sin conexión con Ollama Cloud' })
  }
})

// Health check
app.get('/api/health', (_, res) => {
  res.json({
    status:  'ok',
    version: '2.1.0',
    engine:  'ollama-cloud',
    model:   DEFAULT_MODEL,
    keySet:  !!OLLAMA_API_KEY
  })
})

// SPA catch-all
app.get('*', (_, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'))
})

function formatBytes(bytes) {
  if (bytes < 1e9) return (bytes / 1e6).toFixed(0) + ' MB'
  return (bytes / 1e9).toFixed(1) + ' GB'
}

app.listen(PORT, () => {
  console.log(`
🌿 Refugio corriendo en http://localhost:${PORT}
🤖 Motor: Ollama Cloud (${OLLAMA_BASE})
📦 Modelo: ${DEFAULT_MODEL}
🔑 API Key: ${OLLAMA_API_KEY ? '✓ configurada' : '✗ NO configurada — añádela al .env'}
  `)
})
