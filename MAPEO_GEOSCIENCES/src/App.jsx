import React, { useState, useRef } from 'react'
import { SECTIONS } from './formConfig'
import Papa from 'papaparse'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || ''

function App() {
  const [currentSection, setCurrentSection] = useState(0)
  const [formData, setFormData] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [errors, setErrors] = useState({})
  const [animDirection, setAnimDirection] = useState('forward')
  const formRef = useRef(null)

  const selectedEtapas = formData.etapas || []

  const visibleSections = SECTIONS.filter((section) => {
    if (section.alwaysShow) return true
    if (section.linkedEtapa) {
      return selectedEtapas.includes(section.linkedEtapa)
    }
    return true
  })

  const section = visibleSections[currentSection]
  const totalSections = visibleSections.length
  const progress = ((currentSection + 1) / totalSections) * 100

  const handleChange = (fieldId, value) => {
    setFormData((prev) => ({ ...prev, [fieldId]: value }))
    if (errors[fieldId]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[fieldId]
        return next
      })
    }
  }

  const handleCheckboxChange = (fieldId, option, checked) => {
    const current = formData[fieldId] || []
    const updated = checked
      ? [...current, option]
      : current.filter((v) => v !== option)
    handleChange(fieldId, updated)
  }

  const validateSection = () => {
    const newErrors = {}
    section.fields.forEach((field) => {
      if (field.showWhen) {
        const conditionMet = formData[field.showWhen.field] === field.showWhen.value
        if (!conditionMet) return
      }
      if (field.required) {
        const value = formData[field.id]
        if (!value || (Array.isArray(value) && value.length === 0)) {
          newErrors[field.id] = 'Este campo es obligatorio'
        }
      }
    })
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const goNext = () => {
    if (!validateSection()) return
    setAnimDirection('forward')
    setCurrentSection((prev) => Math.min(prev + 1, totalSections - 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goPrev = () => {
    setAnimDirection('backward')
    setCurrentSection((prev) => Math.max(prev - 1, 0))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goToSection = (index) => {
    if (index < currentSection) {
      setAnimDirection('backward')
      setCurrentSection(index)
    } else if (index > currentSection) {
      if (!validateSection()) return
      setAnimDirection('forward')
      setCurrentSection(index)
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async () => {
    if (!validateSection()) return

    setSubmitting(true)
    setSubmitError(null)

    try {
      const response = await fetch(`${API_URL}/api/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Error al enviar')
      }

      setSubmitted(true)
    } catch (error) {
      console.error('Error enviando a S3, descargando CSV local como fallback:', error)
      setSubmitError('No se pudo conectar al servidor. Se descargó una copia local del CSV.')

      // Fallback: descargar CSV local
      const flatData = { timestamp: new Date().toISOString(), ...formData }
      if (flatData.etapas) {
        flatData.etapas = flatData.etapas.join(' | ')
      }
      const csv = Papa.unparse([flatData])
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `relevamiento_${formData.nombre?.replace(/\s/g, '_') || 'respuesta'}_${Date.now()}.csv`
      link.click()
      URL.revokeObjectURL(url)

      setSubmitted(true)
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="app">
        <div className="success-screen">
          <div className="success-icon">✓</div>
          <h2>¡Gracias por tu tiempo!</h2>
          <p>Tu relevamiento fue guardado correctamente en S3.</p>
          <p className="success-sub">Bucket: mapeo-encuesta-modelo-estructural</p>
          {submitError && <p className="success-warning">⚠️ {submitError}</p>}
          <button className="btn-primary" onClick={() => { setSubmitted(false); setCurrentSection(0); setFormData({}); setSubmitError(null) }}>
            Completar otro relevamiento
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <div className="header-badge">Geociencias · Cuenca Neuquina</div>
          <h1>Relevamiento de Procesos y Tareas</h1>
          <p className="header-subtitle">Flujo de Trabajo del Modelo Estructural Neuquén</p>
        </div>
      </header>

      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <main className="main-content">
        <aside className="sidebar">
          <nav className="nav-sections">
            {visibleSections.map((s, idx) => (
              <button
                key={s.id}
                className={`nav-item ${idx === currentSection ? 'active' : ''} ${idx < currentSection ? 'completed' : ''}`}
                onClick={() => goToSection(idx)}
              >
                <span className="nav-icon">{s.icon}</span>
                <span className="nav-label">{s.title}</span>
                {idx < currentSection && <span className="nav-check">✓</span>}
              </button>
            ))}
          </nav>
        </aside>

        <div className="form-area" ref={formRef}>
          <div className={`section-card anim-${animDirection}`} key={section.id}>
            <div className="section-header">
              <span className="section-icon">{section.icon}</span>
              <div>
                <h2>{section.title}</h2>
                {section.subtitle && <span className="section-subtitle">{section.subtitle}</span>}
              </div>
            </div>
            <p className="section-description">{section.description}</p>

            <div className="fields">
              {section.fields.map((field) => {
                if (field.showWhen) {
                  const conditionMet = formData[field.showWhen.field] === field.showWhen.value
                  if (!conditionMet) return null
                }

                return (
                  <div className={`field-group ${errors[field.id] ? 'has-error' : ''}`} key={field.id}>
                    <label className="field-label">
                      {field.label}
                      {field.required && <span className="required">*</span>}
                    </label>

                    {field.type === 'text' && (
                      <input
                        type="text"
                        className="input"
                        placeholder={field.placeholder}
                        value={formData[field.id] || ''}
                        onChange={(e) => handleChange(field.id, e.target.value)}
                      />
                    )}

                    {field.type === 'textarea' && (
                      <textarea
                        className="textarea"
                        placeholder={field.placeholder}
                        rows={4}
                        value={formData[field.id] || ''}
                        onChange={(e) => handleChange(field.id, e.target.value)}
                      />
                    )}

                    {field.type === 'radio' && (
                      <div className="options-grid">
                        {field.options.map((opt) => (
                          <label className={`option-card ${formData[field.id] === opt ? 'selected' : ''}`} key={opt}>
                            <input
                              type="radio"
                              name={field.id}
                              value={opt}
                              checked={formData[field.id] === opt}
                              onChange={() => handleChange(field.id, opt)}
                            />
                            <span className="option-text">{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {field.type === 'checkbox' && (
                      <div className="options-grid checkbox-grid">
                        {field.options.map((opt) => (
                          <label className={`option-card ${(formData[field.id] || []).includes(opt) ? 'selected' : ''}`} key={opt}>
                            <input
                              type="checkbox"
                              value={opt}
                              checked={(formData[field.id] || []).includes(opt)}
                              onChange={(e) => handleCheckboxChange(field.id, opt, e.target.checked)}
                            />
                            <span className="option-text">{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {errors[field.id] && <span className="error-msg">{errors[field.id]}</span>}
                  </div>
                )
              })}
            </div>

            <div className="navigation">
              {currentSection > 0 && (
                <button className="btn-secondary" onClick={goPrev}>
                  ← Anterior
                </button>
              )}
              <div className="nav-spacer" />
              {currentSection < totalSections - 1 ? (
                <button className="btn-primary" onClick={goNext}>
                  Siguiente →
                </button>
              ) : (
                <button className="btn-submit" onClick={handleSubmit} disabled={submitting}>
                  {submitting ? 'Enviando...' : 'Enviar Relevamiento 🚀'}
                </button>
              )}
            </div>
          </div>

          <div className="step-indicator">
            Sección {currentSection + 1} de {totalSections}
          </div>
        </div>
      </main>

      <footer className="footer">
        <p>Relevamiento Geociencias · Pan American Energy · {new Date().getFullYear()}</p>
      </footer>
    </div>
  )
}

export default App
