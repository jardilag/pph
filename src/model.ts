export const states = [
  'Reportado',
  'En revisión',
  'Esperando respuesta',
  'En evaluación',
  'Pendiente de decisión',
  'Cerrado',
  'Descartado',
] as const
export type Status = (typeof states)[number]
export type Profile = 'Administrador' | 'Vigilante'
export const guard = 'Andrés Ruiz'
export const admin = 'Laura Gómez'
export const residence = 'Mirador del Valle'
export const pad = (n: number) => String(n).padStart(2, '0')
// Wall time in Medellín. Datetime-local inputs use these same values.
export const now = (ms = Date.now()) => new Date(ms - 5 * 3600000).toISOString().slice(0, 19)
export const currentMonth = () => now().slice(0, 7)
export function dateLabel(d: string, withTime = false) {
  const date = new Date(d.slice(0, 10) + 'T12:00:00')
  return (
    date
      .toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
      .replace(/ de /g, ' ')
      .replace('.', '') + (withTime && d.length > 10 ? ' · ' + d.slice(11, 16) : '')
  )
}
export function monthLabel(m: string) {
  const label = new Date(m + '-01T12:00:00')
    .toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })
    .replace(' de ', ' ')
  return label[0].toUpperCase() + label.slice(1)
}
export const money = (n: number) =>
  n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
export type Contact = {
  id: string
  name: string
  type: 'Propietario' | 'Arrendatario'
  emails: string[]
  from: string
  to: string
}
export type Unit = { key: string; tower: string; apt: string; people: Contact[] }
export type Category = { id: string; name: string; rule: string }
export type Evidence = { id: string; name: string; mime: string }
export type Report = {
  id: string
  received: string
  when: string
  location: string
  unit: string
  category: string
  title: string
  description: string
  author: string
  photo?: Evidence
}
export type Entry = { at: string; by: string; text: string; status?: Status }
export type Notice = {
  at: string
  body: string
  to: string[]
  person: string
  personName: string
  until: string
}
export type ResponseData = { at: string; body: string; file?: Evidence }
export type Fine = { authority: string; date: string; reason: string; amount: number; minutes: Evidence }
export type Case = {
  id: string
  opened: string
  unit: string
  category: string
  status: Status
  reports: Report[]
  history: Entry[]
  notice?: Notice
  reply?: ResponseData
  fine?: Fine
  appeal?: string
  appealResult?: string
  revoked?: boolean
  confirmed?: boolean
  result?: string
  verified?: boolean
}
export type Data = {
  units: Unit[]
  categories: Category[]
  cases: Case[]
  threshold: number
  manual?: Evidence
  next: number
}
export const unitName = (key: string) =>
  key ? 'Torre ' + key.split('-')[0] + ' · Apto. ' + key.split('-')[1] : 'Por verificar'
export const active = (p: Contact, when = now()) =>
  p.from <= when.slice(0, 10) && (!p.to || p.to >= when.slice(0, 10))
export const isOpen = (c: Case) => c.status !== 'Cerrado' && c.status !== 'Descartado'
export const charge = (c: Case) => (c.revoked ? 0 : c.fine?.amount || 0)
export function previous(data: Data, c: Case, person: string) {
  return data.cases.filter(
    (other) =>
      other.id !== c.id &&
      other.confirmed &&
      other.status === 'Cerrado' &&
      other.notice?.person === person &&
      other.category === c.category &&
      other.opened < c.opened,
  )
}
export const blankFilter = { q: '', day: '', month: '', unit: '', category: '', status: '' }
export type Filter = typeof blankFilter
export function matches(c: Case, f: Filter) {
  const query = f.q.trim().toLowerCase()
  return (
    (!query ||
      [c.id, c.unit, unitName(c.unit), ...c.reports.map((r) => r.id)].some((v) =>
        v.toLowerCase().includes(query),
      )) &&
    (!f.unit || (f.unit === '?' ? !c.unit : c.unit === f.unit)) &&
    (!f.category || c.category === f.category) &&
    (!f.status || (f.status === 'Abierto' ? isOpen(c) : c.status === f.status))
  )
}
export function summary(data: Data, f: Filter) {
  const all = data.cases.filter((c) => matches(c, f))
  const inRange = (d: string) => d.startsWith(f.month) && d.startsWith(f.day)
  const cases = all.filter((c) => inRange(c.opened))
  const reports = all.flatMap((c) =>
    c.reports.filter((r) => inRange(r.received)).map((report) => ({ report, owner: c })),
  )
  const total = cases.length,
    closed = cases.filter((c) => c.status === 'Cerrado').length
  const open = cases.filter(isOpen).length,
    waiting = cases.filter((c) => c.status === 'Esperando respuesta').length
  const fines = cases.filter((c) => charge(c) > 0).length
  return { cases, reports, total, open, closed, waiting, fines }
}
export function record(c: Case, text: string, status?: Status, by = 'Administración', at = now()): Case {
  return { ...c, status: status || c.status, history: [...c.history, { at, by, text, status }] }
}
export function register(data: Data, fields: Omit<Report, 'id' | 'received'>, received = now()): Data {
  const report = { ...fields, received, id: 'R-' + data.next }
  const c: Case = {
    id: 'C-' + data.next,
    opened: received,
    unit: report.unit,
    category: report.category,
    status: 'Reportado',
    reports: [report],
    history: [{ at: received, by: report.author, text: 'Registro del reporte ' + report.id + '.' }],
  }
  return { ...data, next: data.next + 1, cases: [c, ...data.cases] }
}
export const canLink = (c: Case) =>
  !!c.unit && !c.notice && !c.fine && (c.status === 'Reportado' || c.status === 'En revisión')
export function candidates(data: Data, c: Case) {
  return data.cases.filter(
    (x) => x.id !== c.id && canLink(c) && canLink(x) && x.unit === c.unit && x.category === c.category,
  )
}
export function mergeCases(data: Data, c: Case, ids: string[]): Data {
  const rest = candidates(data, c).filter((x) => ids.includes(x.id))
  if (!rest.length || rest.length !== ids.length)
    throw new Error('Solo se pueden vincular reportes de la misma unidad y categoría antes del aviso.')
  const list = [c, ...rest]
  const combined = {
    ...c,
    opened: list.map((x) => x.opened).sort()[0],
    reports: list.flatMap((x) => x.reports),
    history: list.flatMap((x) => x.history).sort((a, b) => a.at.localeCompare(b.at)),
  }
  const updated = record(
    combined,
    'Se vincularon los expedientes ' +
      ids.join(', ') +
      ' al mismo hecho. Se conservaron los ' +
      combined.reports.length +
      ' reportes.',
    'En revisión',
  )
  return {
    ...data,
    cases: data.cases.filter((x) => !ids.includes(x.id)).map((x) => (x.id === c.id ? updated : x)),
  }
}
export function decide(c: Case, fine: Fine) {
  if (
    !fine.authority ||
    !fine.date ||
    fine.date > now().slice(0, 10) ||
    fine.date < c.opened.slice(0, 10) ||
    !fine.minutes ||
    !fine.reason.trim() ||
    !(Number.isSafeInteger(fine.amount) && fine.amount > 0)
  )
    throw new Error('Revisa los datos de la multa, el soporte y el valor en pesos.')
  return record(
    { ...c, fine, result: 'Multa registrada', confirmed: true },
    'Decisión de ' +
      fine.authority +
      ' del ' +
      dateLabel(fine.date) +
      '. Multa de ' +
      money(fine.amount) +
      ' COP. ' +
      fine.reason,
    'Cerrado',
  )
}
export function addDays(d: string, n: number) {
  return new Date(Date.parse(d.slice(0, 10) + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10)
}
export const samplePhoto = { id: 'sample', name: 'Pasillo de la torre B.png', mime: 'image/png' }
export const boxes = 'Cajas en el pasillo'
const categories: Category[] = [
  { id: 'noise', name: 'Ruido', rule: 'Art. 8. Evitar ruidos que interrumpan el descanso de los vecinos.' },
  {
    id: 'common',
    name: 'Zonas comunes',
    rule: 'Art. 12. Los pasillos y las rutas de circulación deben permanecer libres de cajas y otros objetos.',
  },
  {
    id: 'pets',
    name: 'Mascotas',
    rule: 'Art. 15. Los animales de compañía deben circular con un adulto responsable y correa.',
  },
  {
    id: 'parking',
    name: 'Parqueaderos',
    rule: 'Art. 22. Usar únicamente el espacio de estacionamiento asignado.',
  },
  { id: 'trash', name: 'Residuos', rule: 'Art. 27. Depositar las bolsas cerradas en el cuarto de residuos.' },
]
const incidents = [
  ['Música a alto volumen', 'Se escucha música desde el corredor y el piso superior.', 'Zona residencial'],
  [boxes, 'Hay cajas de cartón junto a la puerta que dificultan el paso.', 'Pasillo del piso 5'],
  ['Mascota sin correa', 'Se observó un perro sin correa en el jardín central.', 'Jardín central'],
  ['Parqueadero ocupado', 'Un vehículo ocupa una plaza asignada a otra unidad.', 'Sótano 1'],
  ['Residuos fuera de lugar', 'Se dejaron bolsas junto al ascensor del sótano.', 'Sótano 2'],
  ['Objetos en zona común', 'Se dejaron varios muebles en el acceso al salón social.', 'Salón social'],
  [
    'Ruido de herramientas',
    'Se escuchan golpes repetidos durante el horario de descanso.',
    'Zona residencial',
  ],
]
export function seed(stamp = now()): Data {
  const names = [
    'Paula Ríos',
    'Nicolás Cano',
    'Sofía Vega',
    'Mateo Sol',
    'Elena Díaz',
    'Tomás Pérez',
    'Sara Gil',
    'Luis Márquez',
    'Clara Ruiz',
    'Ana Montes',
    'José Luna',
    'Isabel Mora',
    'Manuel Soto',
    'Emilia Cruz',
    'Pablo Roca',
    'Juliana Peña',
  ]
  const units: Unit[] = [
    'B-504',
    'A-302',
    'C-801',
    'A-105',
    'B-203',
    'C-602',
    'A-407',
    'B-602',
    'C-303',
    'A-901',
    'B-401',
    'A-204',
    'C-503',
    'B-701',
    'C-101',
  ].map((key, i) => {
    const [tower, apt] = key.split('-')
    const people: Contact[] = [
      {
        id: 'p' + i,
        name: names[i],
        type: 'Propietario',
        emails: ['propietario' + (i + 1) + '@example.com'],
        from: '2020-01-01',
        to: '',
      },
    ]
    if (!i)
      people.push({
        id: 'p15',
        name: names[15],
        type: 'Arrendatario',
        emails: ['juliana@example.com'],
        from: '2024-01-01',
        to: '',
      })
    return { key, tower, apt, people }
  })
  let data: Data = { units, categories, cases: [], threshold: 2, next: 1001 }
  const month = stamp.slice(0, 7),
    day = Number(stamp.slice(8, 10))
  const prior = addDays(month + '-01', -1).slice(0, 7)
  const add = (i: number, when: string, state: Status, kind: number, isBox = false) => {
    const u = units[isBox ? 0 : 1 + ((i * 3) % 14)],
      person = u.people[0],
      category = categories[kind]
    const [title, description, location] =
      incidents[isBox ? 1 : kind === 1 ? 5 : kind === 0 && i % 2 ? 6 : kind]
    const report = {
      title,
      description,
      location,
      category: category.id,
      unit: u.key,
      author: i % 3 ? 'Camilo Torres' : guard,
      photo: isBox ? samplePhoto : undefined,
      when,
    }
    data = register(data, report, when)
    let c = data.cases[0]
    const event = (text: string, status: Status, by = 'Administración') => {
      c = record(c, text, status, by, when)
    }
    if (state !== 'Reportado') event('Se inició la revisión de la novedad.', 'En revisión')
    if (!['Reportado', 'En revisión'].includes(state)) {
      c.notice = {
        at: when,
        person: person.id,
        personName: person.name,
        to: person.emails,
        body:
          'Caso ' +
          c.id +
          ' · ' +
          unitName(u.key) +
          '\n' +
          description +
          '\n' +
          category.rule +
          '\nPor favor, comuníquenos su versión de los hechos.',
        until: addDays(when, 5),
      }
      event(
        'Unidad y contactos verificados. Aviso aprobado y enviado en la simulación.',
        'Esperando respuesta',
      )
      if (state !== 'Esperando respuesta') {
        c.reply = { at: when, body: 'Recibí la comunicación. Revisaré lo sucedido con mi familia.' }
        event('Se recibieron descargos.', 'En evaluación', 'Residente')
      }
      if (state === 'Pendiente de decisión') event('Se remitió el caso para decisión.', state)
      if (state === 'Cerrado') {
        c.confirmed = true
        c.result = 'Corregido sin multa'
        event('Se verificó la corrección y se cerró sin multa.', state)
      }
    }
    data.cases[0] = c
  }
  for (let i = 0; i < 10; i++)
    add(i, prior + '-' + pad(i + 1) + 'T16:00:00', i === 9 ? 'Pendiente de decisión' : 'Cerrado', i % 5)
  let fineCase = data.cases[0]
  fineCase = decide(fineCase, {
    date: prior + '-15',
    authority: 'Consejo facultado',
    amount: 180000,
    reason: 'Se confirmó la disposición indebida de residuos.',
    minutes: { id: 'minutes', name: 'Acta 015.txt', mime: 'text/plain' },
  })
  fineCase.history.at(-1)!.at = prior + '-15T10:00:00'
  data.cases[0] = fineCase
  // Historical demo volume plus a seven-day series ending today.
  const perDay = [3, 6, 4, 7, 3, 5, 2],
    closed = [1, 3, 2, 4, 1, 3, 0]
  let index = 0
  const slots: { d: number; closed: boolean }[] = []
  for (let i = 0; i < 12; i++)
    slots.push({ d: 1 + Math.floor((i * Math.max(1, day - 7)) / 12), closed: i < 10 })
  perDay.forEach((count, j) => {
    for (let k = 0; k < count; k++) slots.push({ d: Math.max(1, day - 6 + j), closed: k < closed[j] })
  })
  for (const slot of slots) {
    const i = index++,
      n = slots.length - i
    const special = n === 1 || n === 5
    const status: Status = special
      ? n === 1
        ? 'Reportado'
        : 'En revisión'
      : n === 2
        ? 'Esperando respuesta'
        : n === 3
          ? 'En revisión'
          : n === 4
            ? 'Cerrado'
            : slot.closed
              ? 'Cerrado'
              : (
                  [
                    'En revisión',
                    'Esperando respuesta',
                    'Reportado',
                    'En evaluación',
                    'Esperando respuesta',
                    'Pendiente de decisión',
                  ] as Status[]
                )[i % 6]
    const type = special
      ? 1
      : n === 2
        ? 0
        : n === 3
          ? 2
          : n === 4
            ? 3
            : [0, 1, 2, 0, 3, 1, 4, 0, 2, 1, 3, 0][i % 12]
    const sameDay = slots.filter((s) => s.d === slot.d)
    const fraction = (sameDay.indexOf(slot) + 1) / (sameDay.length + 1)
    const mins = Math.floor(
      (slot.d === day ? Number(stamp.slice(11, 13)) * 60 + Number(stamp.slice(14, 16)) : 1380) * fraction,
    )
    const when = month + '-' + pad(slot.d) + 'T' + pad(Math.floor(mins / 60)) + ':' + pad(mins % 60) + ':00'
    add(i, when, status, type, special)
  }
  return data
}
