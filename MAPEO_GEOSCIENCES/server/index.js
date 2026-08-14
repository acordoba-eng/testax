import express from 'express'
import cors from 'cors'
import Papa from 'papaparse'
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'

const app = express()
const PORT = process.env.PORT || 3001

const S3_BUCKET = 'mapeo-encuesta-modelo-estructural'
const S3_KEY = 'respuestas/relevamiento_modelo_estructural.csv'
const AWS_REGION = process.env.AWS_REGION || 'us-east-1'

const s3 = new S3Client({ region: AWS_REGION })

app.use(cors())
app.use(express.json({ limit: '1mb' }))

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', bucket: S3_BUCKET })
})

// Submit form response → append to CSV in S3
app.post('/api/submit', async (req, res) => {
  try {
    const formData = req.body

    // Flatten arrays (etapas checkbox)
    const flatData = { timestamp: new Date().toISOString(), ...formData }
    if (Array.isArray(flatData.etapas)) {
      flatData.etapas = flatData.etapas.join(' | ')
    }

    // Try to get existing CSV from S3
    let existingRows = []
    let existingHeaders = []
    try {
      const existing = await s3.send(new GetObjectCommand({
        Bucket: S3_BUCKET,
        Key: S3_KEY,
      }))
      const body = await existing.Body.transformToString('utf-8')
      if (body.trim()) {
        const parsed = Papa.parse(body, { header: true, skipEmptyLines: true })
        existingRows = parsed.data
        existingHeaders = parsed.meta.fields || []
      }
    } catch (err) {
      // File doesn't exist yet — that's fine, we'll create it
      if (err.name !== 'NoSuchKey') {
        console.warn('Warning reading existing CSV:', err.message)
      }
    }

    // Merge headers (existing + any new fields from this submission)
    const newHeaders = Object.keys(flatData)
    const allHeaders = [...new Set([...existingHeaders, ...newHeaders])]

    // Append the new row
    existingRows.push(flatData)

    // Generate new CSV
    const csv = Papa.unparse(existingRows, { columns: allHeaders })

    // Upload to S3
    await s3.send(new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: S3_KEY,
      Body: csv,
      ContentType: 'text/csv; charset=utf-8',
    }))

    console.log(`✅ Response saved. Total rows: ${existingRows.length}`)

    res.json({
      success: true,
      message: 'Respuesta guardada correctamente en S3',
      totalResponses: existingRows.length,
      s3Path: `s3://${S3_BUCKET}/${S3_KEY}`,
    })
  } catch (error) {
    console.error('❌ Error saving to S3:', error)
    res.status(500).json({
      success: false,
      message: 'Error al guardar la respuesta',
      error: error.message,
    })
  }
})

app.listen(PORT, () => {
  console.log(`🚀 API running on http://localhost:${PORT}`)
  console.log(`📦 S3 Bucket: ${S3_BUCKET}`)
  console.log(`📄 CSV Key: ${S3_KEY}`)
})
