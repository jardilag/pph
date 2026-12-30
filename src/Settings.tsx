import { useState, type FormEvent } from 'react'
import { Button } from '@mui/material'
import { ChevronRight, Plus, UsersRound } from 'lucide-react'
import { type Unit, type Contact, type Evidence, active, now, unitName } from './model'
import { ErrorBox, FilePicker, Modal, PageTitle, Select, useApp } from './shared'
import { attach } from './storage'

function newContact(): Contact {
  return {
    name: '',
    id: crypto.randomUUID(),
    emails: [''],
    type: 'Propietario',
    from: now().slice(0, 10),
    to: '',
  }
}
function UnitEditor({ unit, close }: { unit?: Unit; close: () => void }) {
  const { data, save, message } = useApp()
  const [tower, setTower] = useState(unit?.tower || ''),
    [apt, setApt] = useState(unit?.apt || '')
  const [people, setPeople] = useState<Contact[]>(unit?.people || [newContact()])
  const [error, setError] = useState('')
  function update(id: string, patch: Partial<Contact>) {
    setPeople(people.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    const key = tower + '-' + apt
    if (data.units.some((u) => u.key === key && u.key !== unit?.key))
      return setError('Esta unidad ya existe.')
    const clean = people.map((p) => ({
      ...p,
      name: p.name.trim(),
      emails: [...new Set(p.emails.map((s) => s.trim().toLowerCase()))],
    }))
    if (
      clean.some(
        (p) =>
          !p.name ||
          !p.from ||
          (p.to && p.to < p.from) ||
          p.emails.some((s) => !/^[-a-z\d+._]+@example\.com$/i.test(s)),
      )
    )
      return setError(
        'Revisa nombres, fechas y correos. Usa solo direcciones @example.com separadas por comas.',
      )
    const next = { key, tower, apt, people: clean }
    const units = unit ? data.units.map((u) => (u === unit ? next : u)) : [...data.units, next]
    const cases =
      unit && unit.key !== key
        ? data.cases.map((c) => (c.unit === unit.key ? { ...c, unit: key } : c))
        : data.cases
    if (save({ ...data, units, cases })) {
      message('Directorio actualizado.')
      close()
    }
  }
  return (
    <Modal title={unit ? 'Editar unidad' : 'Nueva unidad'} close={close}>
      <form onSubmit={submit} className="stack">
        <div className="formGrid">
          <label className="field">
            Torre
            <input
              required
              pattern="[A-Z0-9]{1,6}"
              title="Usa letras o números"
              value={tower}
              onChange={(e) => setTower(e.target.value.toUpperCase())}
            />
          </label>
          <label className="field">
            Apartamento
            <input
              required
              pattern="[A-Z0-9]{1,8}"
              title="Usa letras o números"
              value={apt}
              onChange={(e) => setApt(e.target.value.toUpperCase())}
            />
          </label>
        </div>
        <p>
          Al cambiar de ocupante, registra la fecha de salida y agrega otra persona para separar sus
          antecedentes.
        </p>
        {people.map((p, i) => (
          <div className="stack inset" key={p.id}>
            <div className="between">
              <h3>Persona {i + 1}</h3>
              {!unit?.people.some((v) => v.id === p.id) && (
                <Button onClick={() => setPeople(people.filter((x) => x.id !== p.id))}>Quitar</Button>
              )}
            </div>
            <div className="formGrid">
              <label className="field">
                Nombre ficticio
                <input
                  required
                  value={p.name}
                  maxLength={70}
                  onChange={(e) => update(p.id, { name: e.target.value })}
                />
              </label>
              <Select
                label="Vínculo"
                value={p.type}
                onChange={(v) => update(p.id, { type: v as Contact['type'] })}
                options={['Propietario', 'Arrendatario']}
              />
              <label className="field">
                Desde
                <input
                  required
                  type="date"
                  value={p.from}
                  onChange={(e) => update(p.id, { from: e.target.value })}
                />
              </label>
              <label className="field">
                Hasta (opcional)
                <input
                  type="date"
                  min={p.from}
                  value={p.to}
                  onChange={(e) => update(p.id, { to: e.target.value })}
                />
              </label>
            </div>
            <label className="field">
              Correos separados por comas
              <input
                required
                placeholder="nombre@example.com"
                value={p.emails.join(',')}
                onChange={(e) => update(p.id, { emails: e.target.value.split(',') })}
              />
            </label>
          </div>
        ))}
        <ErrorBox text={error} />
        <div className="between">
          <Button startIcon={<Plus />} onClick={() => setPeople([...people, newContact()])}>
            Agregar persona
          </Button>
          <Button type="submit" variant="contained">
            Guardar unidad
          </Button>
        </div>
      </form>
    </Modal>
  )
}
export function Directory() {
  const { data } = useApp()
  const [edit, setEdit] = useState<Unit | 'new'>()
  return (
    <>
      <PageTitle title="Directorio" subtitle="Unidades y contactos de la copropiedad.">
        <Button variant="contained" startIcon={<Plus />} onClick={() => setEdit('new')}>
          Nueva unidad
        </Button>
      </PageTitle>
      <div className="card pane">
        {data.units.map((u) => (
          <button className="itemLink" key={u.key} onClick={() => setEdit(u)}>
            <UsersRound size={19} />
            <span>
              {unitName(u.key)}
              <small>
                {u.people
                  .filter((p) => active(p))
                  .map((p) => p.name + ' · ' + p.type)
                  .join(' / ') || 'Sin contactos activos'}
              </small>
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
      {edit && <UnitEditor unit={edit === 'new' ? undefined : edit} close={() => setEdit(undefined)} />}
    </>
  )
}
export function Rules() {
  const { data, save, message } = useApp()
  const [categories, setCategories] = useState(data.categories),
    [threshold, setThreshold] = useState(data.threshold)
  const [manual, setManual] = useState<File | Evidence | undefined>(data.manual),
    [error, setError] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (
      categories.some((c) => !c.name.trim() || !c.rule.trim()) ||
      new Set(categories.map((c) => c.name.toLowerCase().trim())).size < categories.length
    )
      return setError('Completa las reglas y usa nombres de categoría diferentes.')
    try {
      const file = manual ? await attach(manual) : undefined
      if (save({ ...data, manual: file, categories, threshold })) {
        setManual(file)
        setError('')
        message('Reglas guardadas.')
      }
    } catch {
      setError('No se pudo guardar el PDF. Revisa el almacenamiento disponible.')
    }
  }
  return (
    <div className="narrow">
      <PageTitle title="Reglas de convivencia" subtitle="Manual y reglas ficticias para la demostración." />
      <form className="stack" onSubmit={submit}>
        <div className="card pane stack">
          <h2>Manual de convivencia</h2>
          <FilePicker kind="pdf" value={manual} onChange={setManual} />
          <label className="field">
            Antecedentes confirmados para activar la alerta
            <input
              type="number"
              min={1}
              required
              value={threshold || ''}
              onChange={(e) => setThreshold(Number(e.target.value))}
            />
          </label>
          <p>La alerta compara a la misma persona y conducta. Nunca impone una multa automáticamente.</p>
        </div>
        <div className="card pane stack">
          <h2>Categorías y reglas</h2>
          {categories.map((c) => (
            <div className="ruleRow" key={c.id}>
              <label className="field">
                Categoría
                <input
                  required
                  maxLength={40}
                  value={c.name}
                  onChange={(e) =>
                    setCategories(categories.map((x) => (x === c ? { ...x, name: e.target.value } : x)))
                  }
                />
              </label>
              <label className="field">
                Regla aplicable
                <textarea
                  required
                  rows={2}
                  maxLength={600}
                  value={c.rule}
                  onChange={(e) =>
                    setCategories(categories.map((x) => (x === c ? { ...x, rule: e.target.value } : x)))
                  }
                />
              </label>
            </div>
          ))}
          <ErrorBox text={error} />
          <div className="between">
            <Button
              startIcon={<Plus />}
              onClick={() => setCategories([...categories, { id: crypto.randomUUID(), name: '', rule: '' }])}
            >
              Agregar categoría
            </Button>
            <Button type="submit" variant="contained">
              Guardar reglas
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
