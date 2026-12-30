import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  seed,
  summary,
  blankFilter,
  currentMonth,
  register,
  mergeCases,
  candidates,
  active,
  previous,
  record,
  decide,
  charge,
  now,
} from '../src/model.ts'

const filter = { ...blankFilter, month: currentMonth(), category: 'common', unit: 'B-504' }
test('Tres reportes conservados, un expediente cerrado sin multa', () => {
  let d = seed()
  const examples = summary(d, filter)
  assert.equal(examples.reports.length, 2)
  const original = examples.reports[0].report
  d = register(d, original)
  const item = d.cases[0],
    links = candidates(d, item)
  assert.equal(links.length, 2)
  assert.throws(() => mergeCases(d, item, [d.cases.find((c) => c.unit !== 'B-504').id]))
  d = mergeCases(
    d,
    item,
    links.map((x) => x.id),
  )
  const linked = d.cases[0]
  assert.equal(linked.reports.length, 3)
  assert.equal(new Set(linked.reports.map((r) => r.id)).size, 3)
  assert.deepEqual(linked.reports[1], original)
  d.cases[0] = record(linked, 'Cajas retiradas', 'Cerrado')
  const result = summary(d, filter)
  assert.deepEqual([result.reports.length, result.total, result.closed, result.fines], [3, 1, 1, 0])
  assert.equal(summary(d, { ...blankFilter, q: original.id }).cases.length, 1)
})
test('Recepción y apertura usan meses independientes', () => {
  const d = seed(),
    c = summary(d, filter).cases[0]
  c.opened = '2020-02-01T12:30:00'
  assert.equal(summary(d, filter).reports.length, 2)
  assert.equal(summary(d, filter).cases.length, 1)
  assert.equal(summary(d, { ...filter, month: '2020-02' }).reports.length, 0)
})
test('La reincidencia no se traslada de un ocupante a otro', () => {
  const d = seed(),
    c = d.cases[0]
  const old = {
    ...c,
    id: 'old',
    opened: '2021-03-04',
    confirmed: true,
    status: 'Cerrado',
    notice: { person: 'anterior' },
  }
  d.cases = [c, old, { ...old, id: '2', confirmed: false }, { ...old, id: '3', category: 'pets' }]
  assert.equal(previous(d, c, 'anterior').length, 1)
  assert.equal(previous(d, c, 'actual').length, 0)
  assert.equal(active({ from: '2020-02-01', to: '2022-01-01' }, '2023-01-01'), false)
})
test('Multa positiva, documentada y revocable', () => {
  const d = seed(),
    c = d.cases[0],
    fine = d.cases.find((c) => c.fine).fine
  const fields = { ...fine, date: now().slice(0, 10) }
  assert.throws(() => decide(c, { ...fields, amount: 0 }))
  assert.throws(() => decide(c, { ...fields, minutes: undefined }))
  const closed = decide(c, fields)
  assert.equal(charge(closed), 180000)
  assert.equal(charge({ ...closed, revoked: true }), 0)
})
test('El primer día del mes no se crean reportes futuros', () => {
  const stamp = '2026-01-01T00:01:00'
  const d = seed(stamp)
  assert.ok(d.cases.every((c) => c.opened <= stamp))
  assert.equal(summary(d, { ...filter, month: '2026-01' }).reports.length, 2)
})
