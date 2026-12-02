import { useRef, useState } from 'react'
import { BUCKET_RENTAS_CONTRATOS } from '../../domain/shared/buckets'
import { uploadMedia } from '../../domain/shared/storage'
import { buildUploadPath, validateFileMagic } from '../../lib/fileValidation'
import { Button } from '../shared/Button'
import { nombreDeArchivo } from '../shared/FileUploader'
import { SecureFileLink } from '../shared/SecureFileLink'
import { tenue } from './ui'

const MAX_BYTES = 20 * 1024 * 1024

interface Props {
  /** Ruta guardada (o recién subida) en el bucket rentas-contratos. */
  value: string | null
  onChange: (ruta: string | null) => void
  companyId: string
  /** Sin propiedad no hay carpeta donde subir. */
  propiedadId: string
  disabled?: boolean
}

/**
 * PDF del contrato. Se sube a `<empresa>/<propiedad>/` ANTES de guardar el
 * contrato (la policy lo permite a quien crea o edita); quien llama retira lo
 * que al final no quedó en ninguna fila.
 */
export function DocumentoContrato({ value, onChange, companyId, propiedadId, disabled }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const subir = async (archivo: File) => {
    setError(null)
    if (archivo.size > MAX_BYTES) { setError('El PDF excede el límite de 20 MB.'); return }
    const tipo = await validateFileMagic(archivo, 'document')
    if (!tipo.ok || tipo.detected !== 'application/pdf') { setError('El archivo no es un PDF.'); return }
    setSubiendo(true)
    const ruta = buildUploadPath(`${companyId}/${propiedadId}`, archivo.name, 'pdf')
    const { error: e } = await uploadMedia(BUCKET_RENTAS_CONTRATOS, ruta, archivo, { contentType: 'application/pdf', upsert: false })
    setSubiendo(false)
    if (e) { setError(`No se pudo subir el PDF: ${e}`); return }
    onChange(ruta)
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
      {value ? (
        <>
          <SecureFileLink src={value} bucket={BUCKET_RENTAS_CONTRATOS}>📄 {nombreDeArchivo(value)}</SecureFileLink>
          {!disabled && <Button size="sm" variant="secondary" onClick={() => onChange(null)}>Quitar PDF</Button>}
        </>
      ) : (
        <>
          <Button size="sm" variant="secondary" disabled={disabled || subiendo || !propiedadId}
            loading={subiendo} loadingText="Subiendo..." onClick={() => input.current?.click()}>
            Adjuntar PDF
          </Button>
          {!propiedadId && <span style={tenue}>Elige primero la propiedad.</span>}
        </>
      )}
      <input ref={input} type="file" accept="application/pdf" hidden aria-label="PDF del contrato"
        onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void subir(f) }} />
      {error && <span role="alert" style={{ color: 'var(--at-danger, #c0392b)', fontSize: '0.85rem' }}>{error}</span>}
    </div>
  )
}
