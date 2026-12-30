import { useState, type FormEvent } from 'react'
import { Button } from '@mui/material'
import { Check, Send } from 'lucide-react'
import {
  active,
  addDays,
  candidates,
  dateLabel,
  decide,
  mergeCases,
  now,
  previous,
  record,
  unitName,
  type Case,
  type Evidence,
} from './model'
import { ErrorBox, FilePicker, Modal, Select, useApp } from './shared'
import { attach } from './storage'

export type Action = 'link' | 'unit' | 'notice' | 'discard' | 'close' | 'fine' | 'appeal' | 'resolve' | 'note'
export type Props = { item: Case; close: () => void }

export function LinkReports({ item: c, close }: Props) {
  const { data, save, message } = useApp()
  const options = candidates(data, c)
  const [selected, setSelected] = useState<string[]>([])
  const num =
    c.reports.length +
    options.filter((x) => selected.includes(x.id)).reduce((n, x) => n + x.reports.length, 0)
  return (
    <Modal title="Vincular reportes" close={close}>
      <div className="stack">
        <p>
          Selecciona solo los reportes del mismo hecho en {unitName(c.unit)}. Se conservarán todos los
          originales en {c.id}.
        </p>
        <div className="between">
          <b>{c.reports[0].title}</b>
          <Button
            onClick={() => setSelected(selected.length === options.length ? [] : options.map((x) => x.id))}
          >
            {selected.length === options.length ? 'Quitar selección' : 'Seleccionar todos'}
          </Button>
        </div>
        {options.map((x) => (
          <label className="check choice" key={x.id}>
            <input
              type="checkbox"
              checked={selected.includes(x.id)}
              onChange={(e) =>
                setSelected(e.target.checked ? [...selected, x.id] : selected.filter((id) => id !== x.id))
              }
            />
            <span>
              <b>
                {x.id} · {x.reports[0].title}
              </b>
              <small>
                {dateLabel(x.opened, true)} · {x.reports.length}{' '}
                {x.reports.length === 1 ? 'reporte' : 'reportes'}
              </small>
              {x.reports[0].description}
            </span>
          </label>
        ))}
        <div className="actions end">
          <Button onClick={close}>Cancelar</Button>
          <Button
            disabled={!selected.length}
            variant="contained"
            onClick={() => {
              if (save(mergeCases(data, c, selected))) {
                close()
                message(num + ' reportes vinculados en un expediente.')
              }
            }}
          >
            Vincular {num} reportes
          </Button>
        </div>
      </div>
    </Modal>
  )
}
export function UnitReview({ item: c, close }: Props) {
  const { data, edit } = useApp()
  const [unit, setUnit] = useState(c.unit)
  return (
    <Modal title="Verificar unidad" close={close}>
      <div className="stack">
        <Select
          label="Unidad del expediente"
          empty="Selecciona la unidad"
          value={unit}
          options={data.units.map((u) => [u.key, unitName(u.key)])}
          onChange={setUnit}
        />
        <p>Los reportes originales se conservarán sin cambios.</p>
        <Button
          onClick={() => {
            if (
              edit(
                record(
                  { ...c, unit, verified: true },
                  'Unidad verificada: ' + unitName(unit) + '.',
                  'En revisión',
                ),
              )
            )
              close()
          }}
          disabled={!unit}
          variant="contained"
        >
          Confirmar unidad
        </Button>
      </div>
    </Modal>
  )
}
export function Draft({ item: c, close }: Props) {
  const { data, edit, message } = useApp()
  const people =
    data.units
      .find((u) => u.key === c.unit)
      ?.people.filter((p) => active(p) && active(p, c.reports[0].when)) || []
  const cat = data.categories.find((x) => x.id === c.category)!
  const [person, setPerson] = useState(
    people.find((p) => p.type === 'Arrendatario')?.id || people[0]?.id || '',
  )
  const [to, setTo] = useState<string[]>([...new Set(people.flatMap((p) => p.emails))])
  const [until, setUntil] = useState(addDays(now(), 5))
  const [body, setBody] = useState(
    'Aviso de convivencia · Caso ' +
      c.id +
      '\n' +
      unitName(c.unit) +
      '\n\nEl ' +
      dateLabel(c.reports[0].when, true) +
      ' se reportó lo siguiente en ' +
      c.reports[0].location +
      ':\n' +
      c.reports[0].description +
      '\n\nRegla aplicable: ' +
      cat.rule +
      '\n\nPor favor, revise la situación y comparta su versión de los hechos.\nAdministración · Mirador del Valle',
  )
  const [checked, setChecked] = useState(false)
  const selected = people.find((p) => p.id === person)
  const priors = previous(data, c, person)
  const valid = !!selected && selected.emails.some((email) => to.includes(email)) && body.trim() && checked
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid || !selected) return
    const notice = { at: now(), body, to, until, person, personName: selected.name }
    if (
      edit(
        record(
          { ...c, notice, verified: true },
          'Se verificaron la unidad y los contactos de ' +
            selected.name +
            '. Aviso aprobado y envío simulado a ' +
            to.join(', ') +
            '.',
          'Esperando respuesta',
        ),
      )
    ) {
      close()
      message('Aviso enviado en la simulación.')
    }
  }
  return (
    <Modal title="Preparar aviso" close={close}>
      {!people.length ? (
        <p>
          Faltan contactos activos para la fecha del hecho. Revisa las fechas de vinculación en el directorio.
        </p>
      ) : (
        <form className="stack" onSubmit={submit}>
          <Select
            label="Persona vinculada al hecho"
            value={person}
            options={people.map((p) => [p.id, p.name + ' · ' + p.type])}
            onChange={setPerson}
          />
          {priors.length >= data.threshold && (
            <div className="warning">
              {priors.length} antecedentes confirmados para esta persona y categoría. Requiere revisión
              individual.
            </div>
          )}
          <div>
            <h3>Destinatarios</h3>
            {people.map((p) =>
              p.emails.map((email) => (
                <label className="check recipient" key={p.id + email}>
                  <input
                    type="checkbox"
                    checked={to.includes(email)}
                    onChange={(e) => setTo(e.target.checked ? [...to, email] : to.filter((x) => x !== email))}
                  />
                  {p.name} · {email}
                </label>
              )),
            )}
            {!selected?.emails.some((s) => to.includes(s)) && (
              <ErrorBox text="Incluye un correo de la persona vinculada." />
            )}
          </div>
          <label className="field">
            Borrador del aviso
            <textarea required rows={8} value={body} onChange={(e) => setBody(e.target.value)} />
          </label>
          <label className="field">
            Plazo para responder (opcional)
            <input
              type="date"
              min={now().slice(0, 10)}
              value={until}
              onChange={(e) => setUntil(e.target.value)}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              required
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
            />
            Verifiqué la unidad {unitName(c.unit)}, los hechos y los destinatarios.
          </label>
          <div className="actions end">
            <Button onClick={close}>Cancelar</Button>
            <Button disabled={!valid} type="submit" variant="contained" startIcon={<Send />}>
              Aprobar y simular envío
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
export function Decision({ item: c, close }: Props) {
  const { edit, message } = useApp()
  const [authority, setAuthority] = useState(''),
    [date, setDate] = useState(now().slice(0, 10)),
    [reason, setReason] = useState(''),
    [amount, setAmount] = useState('')
  const [file, setFile] = useState<File | Evidence>(),
    [error, setError] = useState(''),
    [saving, setSaving] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!file || !reason.trim()) return setError('Incluye el motivo y el soporte del acta.')
    setSaving(true)
    try {
      const minutes = await attach(file)
      if (edit(decide(c, { authority, date, reason, amount: Number(amount), minutes }))) {
        close()
        message('Decisión registrada. Caso cerrado.')
      }
    } catch {
      setError('Revisa los campos de la decisión y el archivo adjunto.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <Modal title="Registrar decisión de multa" close={close}>
      <form className="stack" onSubmit={submit}>
        <p>Registra una decisión ya adoptada. La demo no genera cobros.</p>
        <Select
          label="Órgano que decidió"
          empty="Selecciona el órgano"
          required
          value={authority}
          onChange={setAuthority}
          options={['Asamblea', 'Consejo facultado']}
        />
        <div className="formGrid">
          <label className="field">
            Fecha de decisión
            <input
              type="date"
              min={c.opened.slice(0, 10)}
              max={now().slice(0, 10)}
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label className="field">
            Valor en COP
            <input
              type="number"
              required
              min="1"
              max="999999999999"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
        </div>
        <label className="field">
          Motivo
          <textarea required value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <h3>Soporte del acta · PDF o imagen</h3>
        <FilePicker kind="both" value={file} onChange={setFile} />
        <label className="check">
          <input required type="checkbox" />
          Confirmo que la decisión está respaldada por el acta.
        </label>
        <ErrorBox text={error} />
        <Button type="submit" variant="contained" disabled={saving}>
          Registrar multa y cerrar
        </Button>
      </form>
    </Modal>
  )
}
const reasons = {
  discard: ['Descartar caso', 'Motivo del descarte', 'Descartar caso'],
  close: ['Cerrar sin multa', 'Motivo del cierre', 'Confirmar cierre'],
  appeal: ['Registrar impugnación', 'Detalle de la impugnación', 'Guardar impugnación'],
  resolve: ['Resolver impugnación', 'Motivo del resultado', 'Guardar resultado'],
  note: ['Agregar nota interna', 'Nota para administración', 'Guardar nota'],
}
export function Reason({ item: c, close, action }: Props & { action: keyof typeof reasons }) {
  const { edit, message } = useApp()
  const [body, setBody] = useState(''),
    [verified, setVerified] = useState(false),
    [outcome, setOutcome] = useState('Confirmar multa')
  const [title, label, button] = reasons[action]
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!body.trim()) return
    let updated: Case
    switch (action) {
      case 'discard':
        updated = record({ ...c, result: 'Descartado' }, 'Caso descartado. ' + body, 'Descartado')
        break
      case 'close': {
        const result = verified ? 'Corregido sin multa' : 'Cierre sin multa'
        updated = record({ ...c, result, confirmed: verified }, result + '. ' + body, 'Cerrado')
        break
      }
      case 'appeal':
        updated = record({ ...c, appeal: body }, 'Impugnación registrada. ' + body)
        break
      case 'resolve': {
        const revoked = outcome === 'Revocar multa'
        updated = record(
          {
            ...c,
            revoked,
            confirmed: !revoked,
            appealResult: outcome + ' · ' + body,
            result: revoked ? 'Multa revocada' : 'Multa confirmada',
          },
          'Impugnación resuelta. ' + outcome + '. ' + body,
        )
        break
      }
      case 'note':
        updated = record(c, 'Nota interna. ' + body)
    }
    if (edit(updated)) {
      close()
      message('Expediente actualizado.')
    }
  }
  return (
    <Modal title={title} close={close}>
      <form className="stack" onSubmit={submit}>
        {action === 'resolve' && (
          <Select
            label="Resultado"
            value={outcome}
            onChange={setOutcome}
            options={['Confirmar multa', 'Revocar multa']}
          />
        )}
        {action === 'close' && (
          <label className="check">
            <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />
            Verifiqué el hecho y confirmé su corrección.
          </label>
        )}
        <label className="field">
          {label}
          <textarea rows={4} required value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
        <div className="actions end">
          <Button onClick={close}>Cancelar</Button>
          <Button
            type="submit"
            startIcon={<Check />}
            variant="contained"
            disabled={!body.trim()}
            color={action === 'discard' ? 'error' : 'primary'}
          >
            {button}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
