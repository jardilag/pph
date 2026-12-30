import { useState, type FormEvent } from 'react'
import { Button } from '@mui/material'
import { CheckCircle2, Plus, Sparkles, UserRoundCog } from 'lucide-react'
import {
  admin,
  boxes,
  dateLabel,
  guard,
  now,
  register,
  samplePhoto,
  unitName,
  type Evidence,
  type Report,
} from './model'
import { CategoryIcon, ErrorBox, FilePicker, PageTitle, Preview, Select, StatusTag, useApp } from './shared'
import { attach } from './storage'

export function NewReport() {
  const { data, save, go, profile, showCase, back, message } = useApp()
  const exampleKey = data.units.find((u) => u.key === 'B-504')
  const [when, setWhen] = useState(now().slice(0, 16)),
    [location, setLocation] = useState(''),
    [tower, setTower] = useState(''),
    [apt, setApt] = useState('')
  const [unknown, setUnknown] = useState(false),
    [category, setCategory] = useState(''),
    [body, setBody] = useState('')
  const [file, setFile] = useState<File | Evidence>(),
    [error, setError] = useState(''),
    [done, setDone] = useState('')
  const [saving, setSaving] = useState(false)
  const watch = profile === 'Vigilante'
  function example() {
    setWhen(now().slice(0, 16))
    setUnknown(false)
    setLocation('Pasillo del piso 5')
    setTower('B')
    setApt('504')
    setCategory('common')
    setBody('Cajas en el pasillo frente al apartamento 504. Se dificulta el paso de los vecinos.')
    setFile(samplePhoto)
    setError('')
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!location.trim() || body.trim().length < 8 || when > now())
      return setError('Indica el lugar, una fecha válida y una descripción de al menos 8 caracteres.')
    setSaving(true)
    try {
      const title =
        category === 'common' && body.toLowerCase().includes('cajas')
          ? boxes
          : body.trim().split(/[.\n]/)[0].slice(0, 60) || 'Reporte de novedad'
      const next = register(data, {
        when,
        location: location.trim(),
        unit: unknown ? '' : tower + '-' + apt,
        category,
        description: body.trim(),
        title,
        author: watch ? guard : admin,
        photo: file ? await attach(file) : undefined,
      })
      if (save(next)) {
        setDone(next.cases[0].id)
        window.scrollTo(0, 0)
        message('Reporte guardado.')
      }
    } catch {
      setError('No se pudo guardar la foto. Revisa el espacio disponible.')
    } finally {
      setSaving(false)
    }
  }
  if (done)
    return (
      <div className="card success">
        <CheckCircle2 />
        <h1>Reporte registrado</h1>
        <p>
          Tu número de reporte es <strong>{done.replace('C', 'R')}</strong>.
        </p>
        <p>
          {watch
            ? 'Administración ya puede revisar la novedad.'
            : 'Puedes revisar la novedad en el expediente.'}
        </p>
        <div className="actions">
          {watch ? (
            <>
              <Button variant="contained" onClick={() => go('profiles')} startIcon={<UserRoundCog />}>
                Cambiar perfil
              </Button>
              <Button onClick={() => go('own')}>Mis reportes</Button>
            </>
          ) : (
            <Button variant="contained" onClick={() => showCase(done)}>
              Ver expediente
            </Button>
          )}
        </div>
      </div>
    )
  return (
    <div className="narrow">
      <PageTitle title="Nueva novedad" subtitle="Registra los hechos que observaste.">
        {exampleKey && (
          <Button startIcon={<Sparkles />} variant="outlined" onClick={example}>
            Completar ejemplo B-504
          </Button>
        )}
      </PageTitle>
      <form className="card pane stack" onSubmit={submit}>
        <h2>Datos del reporte</h2>
        <div className="formGrid">
          <label className="field">
            Fecha y hora del hecho
            <input
              type="datetime-local"
              max={now().slice(0, 16)}
              required
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </label>
          <label className="field">
            Lugar
            <input
              required
              maxLength={100}
              placeholder="Ej. Pasillo del piso 5"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </label>
          <Select
            label="Torre"
            options={[...new Set(data.units.map((u) => u.tower))]}
            value={tower}
            empty="Selecciona una torre"
            required={!unknown}
            disabled={unknown}
            onChange={(v) => {
              setTower(v)
              setApt('')
            }}
          />
          <Select
            label="Apartamento"
            options={data.units.filter((u) => u.tower === tower).map((u) => u.apt)}
            value={apt}
            empty="Selecciona un apartamento"
            required={!unknown}
            disabled={!tower || unknown}
            onChange={setApt}
          />
        </div>
        <label className="check">
          <input type="checkbox" checked={unknown} onChange={(e) => setUnknown(e.target.checked)} />
          Dejar la unidad por verificar
        </label>
        <Select
          label="Categoría"
          options={data.categories.map((c) => [c.id, c.name])}
          value={category}
          empty="Selecciona una categoría"
          onChange={setCategory}
          required
        />
        <label className="field">
          Descripción
          <textarea
            rows={4}
            minLength={8}
            maxLength={2000}
            required
            placeholder="Describe qué ocurrió, sin incluir datos personales reales."
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </label>
        <div>
          <h3>
            Evidencia fotográfica <small>(opcional)</small>
          </h3>
          <p>JPG, PNG o WebP de hasta 10 MB. Usa solo imágenes ficticias.</p>
        </div>
        <FilePicker value={file} onChange={setFile} example />
        <ErrorBox text={error} />
        <div className="actions end">
          <Button onClick={back}>Cancelar</Button>
          <Button variant="contained" type="submit" disabled={saving}>
            Registrar novedad
          </Button>
        </div>
      </form>
    </div>
  )
}
export function ReportView({ report: r }: { report: Report }) {
  return (
    <div className="report">
      <div>
        <h3>
          {r.id} · {r.title}
        </h3>
        <small>
          {r.author} · Recibido el {dateLabel(r.received, true)}
        </small>
        <p>{r.description}</p>
        <small>
          Hecho del {dateLabel(r.when, true)} · {r.location} · {unitName(r.unit)}
        </small>
      </div>
      {r.photo && <Preview file={r.photo} />}
    </div>
  )
}
export function OwnReports() {
  const { data, go } = useApp()
  const mine = data.cases
    .flatMap((c) => c.reports.filter((r) => r.author === guard).map((r) => ({ report: r, status: c.status })))
    .sort((a, b) => b.report.received.localeCompare(a.report.received))
  return (
    <div className="narrow">
      <PageTitle title="Mis reportes" subtitle="Novedades que registraste como vigilante.">
        <Button startIcon={<Plus />} variant="contained" onClick={() => go('create')}>
          Nueva novedad
        </Button>
      </PageTitle>
      {mine.map(({ report, status }) => (
        <div key={report.id} className="card pane">
          <div className="between">
            <CategoryIcon id={report.category} />
            <StatusTag value={status} />
          </div>
          <ReportView report={report} />
        </div>
      ))}
    </div>
  )
}
