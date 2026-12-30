import { useState, type FormEvent } from 'react'
import { Button } from '@mui/material'
import {
  ArrowLeft,
  CheckCheck,
  FileText,
  Link2,
  Mail,
  MessageSquare,
  Printer,
  Send,
  ShieldCheck,
} from 'lucide-react'
import {
  candidates,
  dateLabel,
  isOpen,
  money,
  now,
  previous,
  record,
  unitName,
  type Case,
  type Evidence,
} from './model'
import { ErrorBox, FilePicker, PageTitle, Preview, StatusTag, useApp } from './shared'
import { Draft, Decision, LinkReports, Reason, UnitReview, type Action } from './CaseActions'
import { ReportView } from './Reports'
import { attach } from './storage'
import logo from './assets/convive.svg'

function MailBody({ item: c, resident = false }: { item: Case; resident?: boolean }) {
  const n = c.notice!
  return (
    <div className="stack">
      <h2>
        <Mail /> {resident ? 'Aviso de convivencia' : 'Correo simulado'}
      </h2>
      {!resident && (
        <small>
          Para {n.to.join(', ')} · {dateLabel(n.at, true)}
        </small>
      )}
      <div className="paper">{n.body}</div>
      {n.until && <b>Plazo para responder hasta el {dateLabel(n.until)}</b>}
    </div>
  )
}
export function Resident({ item: c }: { item: Case }) {
  const { edit, go } = useApp()
  const [body, setBody] = useState(''),
    [file, setFile] = useState<File | Evidence>(),
    [error, setError] = useState(''),
    [saving, setSaving] = useState(false)
  async function send(e: FormEvent) {
    e.preventDefault()
    if (!body.trim()) return setError('Escribe tu respuesta.')
    setSaving(true)
    try {
      const reply = { at: now(), body: body.trim(), file: file ? await attach(file) : undefined }
      edit(
        record(
          { ...c, reply },
          'Se recibieron descargos' + (file ? ' con evidencia.' : '.'),
          'En evaluación',
          'Residente',
        ),
      )
    } catch {
      setError('No se pudo guardar el archivo adjunto.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <main className="resident narrow stack">
      <div className="between">
        <div className="brand">
          <img src={logo} alt="" />
          Convive
        </div>
        <span className="demo">
          <i />
          Modo demo
        </span>
      </div>
      <PageTitle title={'Caso ' + c.id} subtitle={'Vista del residente · ' + unitName(c.unit)} />
      <div className="card pane">
        <MailBody item={c} resident />
      </div>
      {c.reply ? (
        <div className="card pane stack">
          <h2>
            <CheckCheck /> Respuesta enviada
          </h2>
          <p>{c.reply.body}</p>
          {c.reply.file && <Preview file={c.reply.file} />}
        </div>
      ) : (
        <form className="card pane stack" onSubmit={send}>
          <label className="field">
            Tu respuesta
            <textarea
              rows={4}
              required
              placeholder="Cuenta qué pasó o qué medidas tomaste."
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </label>
          <p>Evidencia opcional en PDF o imagen. Usa solo datos ficticios.</p>
          <FilePicker value={file} onChange={setFile} kind="both" />
          <ErrorBox text={error} />
          <Button variant="contained" startIcon={<Send />} disabled={saving} type="submit">
            Enviar respuesta
          </Button>
        </form>
      )}
      <Button variant="outlined" startIcon={<ArrowLeft />} onClick={() => go('case')}>
        Volver a administración
      </Button>
    </main>
  )
}
export function Detail({ item: c }: { item: Case }) {
  const { data, back, go, edit } = useApp()
  const [action, setAction] = useState<Action>()
  const close = () => setAction(undefined)
  const props = { item: c, close }
  const options = candidates(data, c)
  const pending = c.status === 'Pendiente de decisión'
  const priors = c.notice ? previous(data, c, c.notice.person) : []
  const category = data.categories.find((cat) => cat.id === c.category)!
  return (
    <div className="filePage">
      <div className="between noPrint">
        <Button startIcon={<ArrowLeft />} onClick={back}>
          Volver
        </Button>
        <Button variant="outlined" startIcon={<Printer />} onClick={() => window.print()}>
          Imprimir / PDF
        </Button>
      </div>
      <div className="printOnly">Convive · Mirador del Valle · Medellín · Modo demo</div>
      <PageTitle
        title={'Expediente ' + c.id}
        subtitle={unitName(c.unit) + ' · ' + category.name + ' · ' + dateLabel(c.opened)}
      >
        <StatusTag value={c.status} />
      </PageTitle>
      <div className="detailGrid">
        <div className="stack">
          {!!options.length && (
            <div className="info between noPrint">
              <div>
                <b>Posibles reportes del mismo hecho</b>
                <p>
                  Hay {options.length}{' '}
                  {options.length === 1 ? 'expediente adicional' : 'expedientes adicionales'} con la misma
                  unidad y categoría.
                </p>
              </div>
              <Button variant="contained" startIcon={<Link2 />} onClick={() => setAction('link')}>
                Vincular reportes
              </Button>
            </div>
          )}
          {c.reply && (
            <div className="card pane stack reply">
              <h2>
                <MessageSquare />
                Descargos del residente
              </h2>
              <small>{dateLabel(c.reply.at, true)}</small>
              <div className="paper">{c.reply.body}</div>
              {c.reply.file && <Preview file={c.reply.file} />}
            </div>
          )}
          {c.notice && (
            <div className="card pane stack">
              <MailBody item={c} />
              {!c.reply && c.status === 'Esperando respuesta' && (
                <div className="actions noPrint">
                  <Button variant="contained" onClick={() => go('resident')}>
                    Responder como residente
                  </Button>
                </div>
              )}
            </div>
          )}
          <div className="card pane">
            <h2>
              <FileText />
              Reportes y evidencias ({c.reports.length})
            </h2>
            {c.reports.map((r) => (
              <ReportView key={r.id} report={r} />
            ))}
          </div>
          <div className="card pane stack history">
            <h2>Historial del expediente</h2>
            {[...c.history].reverse().map((event, i) => (
              <div className="event" key={i}>
                <b>{event.by}</b>
                <small>{dateLabel(event.at, true)}</small>
                <p>{event.text}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="stack sideDetail">
          <div className="card pane stack">
            <h2>
              <ShieldCheck />
              {c.result ? 'Resultado' : 'Gestión del caso'}
            </h2>
            {c.result && <strong>{c.result}</strong>}
            {c.notice && (
              <div>
                <b>{c.notice.personName}</b>
                <small>Antecedentes confirmados por la misma conducta: {priors.length}</small>
                {priors.length >= data.threshold && (
                  <div className="warning">
                    Alerta de reincidencia. Revisa los antecedentes individualmente.
                  </div>
                )}
              </div>
            )}
            {c.fine && (
              <>
                <div>
                  <strong>{money(c.fine.amount)} COP</strong>
                  <small>
                    {c.fine.authority} · {dateLabel(c.fine.date)}
                  </small>
                  <p>{c.fine.reason}</p>
                </div>
                <Preview file={c.fine.minutes} />
                {c.appeal && <p>Impugnación · {c.appeal}</p>}
                {c.appealResult ? (
                  <p>Resultado · {c.appealResult}</p>
                ) : (
                  <Button
                    className="noPrint"
                    variant="outlined"
                    onClick={() => setAction(c.appeal ? 'resolve' : 'appeal')}
                  >
                    {c.appeal ? 'Resolver impugnación' : 'Registrar impugnación'}
                  </Button>
                )}
              </>
            )}
            {isOpen(c) && (
              <div className="stack noPrint">
                {!c.notice && (
                  <>
                    {!c.unit && <p>Verifica la unidad para poder preparar un aviso.</p>}
                    {c.unit && (
                      <Button variant="contained" startIcon={<Mail />} onClick={() => setAction('notice')}>
                        Preparar aviso
                      </Button>
                    )}
                    {c.status === 'Reportado' && (
                      <Button
                        variant="outlined"
                        onClick={() => edit(record(c, 'Se inició la revisión del reporte.', 'En revisión'))}
                      >
                        Iniciar revisión
                      </Button>
                    )}
                    <Button variant={c.unit ? 'outlined' : 'contained'} onClick={() => setAction('unit')}>
                      Verificar unidad
                    </Button>
                  </>
                )}
                <Button variant={c.notice ? 'contained' : 'outlined'} onClick={() => setAction('close')}>
                  Cerrar sin multa
                </Button>
                {c.notice && !pending && (
                  <Button
                    variant="outlined"
                    onClick={() =>
                      edit(record(c, 'Se remitió el expediente para decisión.', 'Pendiente de decisión'))
                    }
                  >
                    Pasar a decisión
                  </Button>
                )}
                {pending && (
                  <Button variant="outlined" onClick={() => setAction('fine')}>
                    Registrar decisión de multa
                  </Button>
                )}
                <Button onClick={() => setAction('note')}>Agregar nota interna</Button>
                {!c.notice && (
                  <Button color="error" onClick={() => setAction('discard')}>
                    Descartar caso
                  </Button>
                )}
              </div>
            )}
          </div>
          <div className="card pane stack">
            <h3>Regla aplicable</h3>
            <p>{category.rule}</p>
            {data.manual && <Preview file={data.manual} />}
          </div>
        </div>
      </div>
      {action === 'link' ? (
        <LinkReports {...props} />
      ) : action === 'notice' ? (
        <Draft {...props} />
      ) : action === 'unit' ? (
        <UnitReview {...props} />
      ) : action === 'fine' ? (
        <Decision {...props} />
      ) : action ? (
        <Reason {...props} action={action} />
      ) : null}
    </div>
  )
}
