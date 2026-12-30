import { useState } from 'react'
import { Button } from '@mui/material'
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Clock3,
  Files,
  FolderOpen,
  Plus,
  Search,
  type LucideIcon,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  addDays,
  blankFilter,
  charge,
  currentMonth,
  dateLabel,
  isOpen,
  monthLabel,
  now,
  states,
  summary,
  unitName,
  type Case,
  type Filter,
} from './model'
import { colors, useApp, Select, StatusTag, CategoryIcon, PageTitle, Empty } from './shared'

function Month({ value, onChange }: { value: string; onChange: (s: string) => void }) {
  const { data } = useApp()
  const months = [
    ...new Set([
      currentMonth(),
      ...data.cases.flatMap((c) => [c.opened.slice(0, 7), ...c.reports.map((r) => r.received.slice(0, 7))]),
    ]),
  ]
    .sort()
    .reverse()
  return (
    <Select
      label="Mes"
      compact
      icon={<CalendarDays size={17} />}
      value={value}
      onChange={onChange}
      options={months.map((m) => [m, monthLabel(m)])}
    />
  )
}
function Stat({
  label,
  count,
  icon: Icon,
  color,
  items,
  click,
}: {
  label: string
  count: number
  icon: LucideIcon
  color: string
  items: number[]
  click: () => void
}) {
  const id = 'g' + color.slice(1)
  return (
    <button className="card stat" onClick={click}>
      <div className="statLabel">
        <span style={{ color, backgroundColor: color + '16' }}>
          <Icon size={20} />
        </span>
        {label}
      </div>
      <div className="statValue">
        <strong>{count}</strong>
        <div className="spark" aria-hidden>
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
            <AreaChart
              data={items.map((n) => ({ n }))}
              margin={{ top: 4, right: 2, bottom: 0, left: 2 }}
              accessibilityLayer={false}
            >
              <defs>
                <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor={color} stopOpacity=".23" />
                  <stop offset="1" stopColor={color} stopOpacity=".015" />
                </linearGradient>
              </defs>
              <Area
                dataKey="n"
                type="monotone"
                fill={'url(#' + id + ')'}
                stroke={color}
                strokeWidth={2.1}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </button>
  )
}
function Categories({ cases, click }: { cases: Case[]; click?: (cat: string) => void }) {
  const { data } = useApp()
  const slices = data.categories
    .map((cat, i) => ({
      ...cat,
      value: cases.filter((c) => c.category === cat.id).length,
      color: colors[i % colors.length],
    }))
    .filter((item) => item.value)
    .sort((a, b) => b.value - a.value)
  return (
    <div className="card chartCard">
      <div className="between">
        <h2>Casos por categoría</h2>
      </div>
      {!cases.length ? (
        <Empty text="No hay casos para este período." />
      ) : (
        <div className="distribution">
          <div className="wheel">
            <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
              <PieChart>
                <Pie
                  isAnimationActive={false}
                  data={slices}
                  dataKey="value"
                  nameKey="name"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius="73%"
                  outerRadius="99%"
                  strokeWidth={0}
                  paddingAngle={slices.length > 1 ? 1.8 : 0}
                  cornerRadius={3}
                >
                  {slices.map((s) => (
                    <Cell
                      key={s.id}
                      fill={s.color}
                      onClick={() => click?.(s.id)}
                      cursor={click ? 'pointer' : undefined}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="wheelText">
              <strong>{cases.length}</strong>
              <span>{cases.length === 1 ? 'Caso' : 'Casos'}</span>
            </div>
          </div>
          <div className="legend">
            {slices.map((s) => (
              <button disabled={!click} key={s.id} onClick={() => click?.(s.id)}>
                <i style={{ background: s.color }} />
                {s.name}
                <b>{s.value}</b>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
function TimelineGraph({ cases, month }: { cases: Case[]; month: string }) {
  const [period, setPeriod] = useState('7')
  const end =
    month === currentMonth()
      ? now().slice(0, 10)
      : addDays(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1, 12).toISOString(), -1)
  const num = Math.min(+period, Number(end.slice(8, 10)))
  const points = Array.from({ length: num }, (_, i) => {
    const day = addDays(end, i + 1 - num)
    const label = dateLabel(day).slice(0, -5)
    return {
      label,
      Abiertos: cases.filter((c) => c.opened.startsWith(day)).length,
      Cerrados: cases.filter(
        (c) =>
          c.status === 'Cerrado' && c.history.find((event) => event.status === 'Cerrado')?.at.startsWith(day),
      ).length,
    }
  })
  return (
    <div className="card chartCard">
      <div className="between">
        <h2>Actividad de casos</h2>
        <Select
          compact
          label="Período del gráfico"
          value={period}
          onChange={setPeriod}
          options={[
            ['7', 'Últimos 7 días'],
            ['31', 'Mes completo'],
          ]}
        />
      </div>
      <div className="graphLegend">
        <span>
          <i />
          Aperturas
        </span>
        <span>
          <i />
          Cierres
        </span>
      </div>
      <div className="plot">
        <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
          <AreaChart data={points} margin={{ top: 8, right: 19, left: 0, bottom: 0 }}>
            <defs>
              {['#2668f6', '#18b59a'].map((color, i) => (
                <linearGradient key={color} id={'series' + i} x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor={color} stopOpacity={i ? 0.13 : 0.19} />
                  <stop offset="1" stopColor={color} stopOpacity=".01" />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid stroke="#e5ebf3" vertical={false} strokeDasharray="4 4" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tickMargin={10}
              minTickGap={14}
              interval="preserveStartEnd"
              tick={{ fill: '#78879f', fontSize: 11.5 }}
            />
            <YAxis
              allowDecimals={false}
              width={25}
              axisLine={false}
              tickLine={false}
              tickMargin={12}
              tick={{ fill: '#78879f', fontSize: 11.5 }}
            />
            <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#e3e8f2', fontSize: 13 }} />
            {['Abiertos', 'Cerrados'].map((key, i) => (
              <Area
                key={key}
                dataKey={key}
                name={i ? 'Cierres' : 'Aperturas'}
                type="monotone"
                stroke={i ? '#18b59a' : '#2668f6'}
                strokeWidth={2.7}
                fill={'url(#series' + i + ')'}
                dot={num <= 7 ? { r: 3.6, strokeWidth: 2, fill: 'white' } : false}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
export function Dashboard() {
  const { data, inbox, go, month, setMonth } = useApp()
  const { cases, total, open, waiting, closed } = summary(data, { ...blankFilter, month })
  const groups: [string, number, LucideIcon, string, string, (c: Case) => boolean][] = [
    ['Total de casos', total, Files, '#2567F4', '', () => true],
    ['Casos abiertos', open, FolderOpen, '#895bf1', 'Abierto', isOpen],
    [
      'Esperando respuesta',
      waiting,
      Clock3,
      '#f59e0b',
      'Esperando respuesta',
      (c) => c.status === 'Esperando respuesta',
    ],
    ['Casos cerrados', closed, CircleCheck, '#10b590', 'Cerrado', (c) => c.status === 'Cerrado'],
  ]
  const end =
    month === currentMonth()
      ? Number(now().slice(8, 10))
      : new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate()
  return (
    <>
      <PageTitle title="Panel general" subtitle="Resumen de la gestión de convivencia.">
        <Month value={month} onChange={setMonth} />
        <Button variant="contained" startIcon={<Plus />} onClick={() => go('create')}>
          Nueva novedad
        </Button>
      </PageTitle>
      <div className="metrics">
        {groups.map(([label, count, icon, color, status, filter]) => {
          // Two-day rolling volume by opening date for each status group.
          const values = Array.from(
            { length: 12 },
            (_, i) =>
              cases.filter((c) => {
                const offset = end - 11 + i - Number(c.opened.slice(8, 10))
                return filter(c) && offset >= 0 && offset < 2
              }).length,
          )
          return (
            <Stat
              key={label}
              {...{ label, count, icon, color }}
              items={values}
              click={() => inbox({ month, status })}
            />
          )
        })}
      </div>
      <div className="charts">
        <TimelineGraph cases={cases} month={month} />
        <Categories cases={cases} click={(category) => inbox({ month, category })} />
      </div>
      <div className="card listCard">
        <div className="listHead between">
          <h2>Novedades recientes</h2>
          <Button size="small" endIcon={<ArrowRight />} onClick={() => inbox({ month })}>
            Ver todas
          </Button>
        </div>
        <CaseTable cases={cases.slice(0, 5)} />
      </div>
    </>
  )
}
function CaseTable({ cases }: { cases: Case[] }) {
  const { showCase } = useApp()
  if (!cases.length) return <Empty text="No se encontraron casos con estos filtros." />
  return (
    <div className="caseTable">
      <div className="caseRow headings">
        <span>Caso</span>
        <span>Novedad</span>
        <span>Unidad</span>
        <span>Fecha</span>
        <span>Estado</span>
        <span />
      </div>
      {cases.map((c) => (
        <button className="caseRow" key={c.id} onClick={() => showCase(c.id)}>
          <span className="caseNumber">{c.id}</span>
          <span className="rowTitle">
            <CategoryIcon id={c.category} />
            <span>
              {c.reports[0].title}
              {c.reports.length > 1 && <small>{c.reports.length} reportes</small>}
            </span>
          </span>
          <span className="rowUnit">{unitName(c.unit)}</span>
          <span className="rowDate">{dateLabel(c.opened)}</span>
          <StatusTag value={c.status} />
          <ChevronRight className="rowArrow" size={17} />
        </button>
      ))}
    </div>
  )
}
type FilterProps = { filter: Filter; setFilter: (f: Filter) => void }
function Filters({ filter: f, setFilter, monthly = false }: FilterProps & { monthly?: boolean }) {
  const { data } = useApp()
  function change(field: keyof Filter) {
    return (v: string) => setFilter({ ...f, [field]: v })
  }
  return (
    <div className="card filters">
      {!monthly && (
        <>
          <label className="field query">
            Buscar
            <span className="search">
              <Search size={17} />
              <input
                placeholder="Caso, reporte o apartamento"
                value={f.q}
                onChange={(e) => change('q')(e.target.value)}
              />
            </span>
          </label>
          {f.month ? (
            <Select
              label="Mes de apertura"
              empty="Todos"
              value={f.month}
              options={[[f.month, monthLabel(f.month)]]}
              onChange={change('month')}
            />
          ) : (
            <label className="field">
              Fecha de apertura
              <input type="date" value={f.day} onChange={(e) => change('day')(e.target.value)} />
            </label>
          )}
        </>
      )}
      <Select
        label="Estado"
        value={f.status}
        empty="Todos"
        options={[['Abierto', 'Todos los abiertos'], ...states]}
        onChange={change('status')}
      />
      <Select
        label="Categoría"
        value={f.category}
        empty="Todas"
        options={data.categories.map((c) => [c.id, c.name])}
        onChange={change('category')}
      />
      <Select
        label="Unidad"
        value={f.unit}
        empty="Todas"
        options={[
          ['?', 'Por verificar'],
          ...data.units.map((u): [string, string] => [u.key, unitName(u.key)]),
        ]}
        onChange={change('unit')}
      />
      <Button onClick={() => setFilter({ ...blankFilter, month: monthly ? f.month : '' })}>
        Limpiar filtros
      </Button>
    </div>
  )
}
export function Inbox({ filter, setFilter }: FilterProps) {
  const { data, go } = useApp()
  const { cases } = summary(data, filter)
  return (
    <>
      <PageTitle title="Bandeja de casos" subtitle="Consulta los reportes y gestiona cada expediente.">
        <Button variant="contained" startIcon={<Plus />} onClick={() => go('create')}>
          Nueva novedad
        </Button>
      </PageTitle>
      <Filters {...{ filter, setFilter }} />
      <div className="card listCard">
        <div className="listHead between">
          <h2>
            {cases.length} {cases.length === 1 ? 'caso' : 'casos'}
          </h2>
        </div>
        <CaseTable cases={cases} />
      </div>
    </>
  )
}
export function Monthly({ filter, setFilter }: FilterProps) {
  const { data, showCase } = useApp()
  const { cases, reports, total, closed, fines } = summary(data, filter)
  return (
    <>
      <PageTitle
        title="Informe mensual"
        subtitle="Reportes por fecha de recepción y casos únicos por fecha de apertura."
      >
        <Month value={filter.month} onChange={(month) => setFilter({ ...filter, month })} />
      </PageTitle>
      <Filters {...{ filter, setFilter }} monthly />
      <div className="metrics">
        {[
          ['Reportes recibidos', reports.length],
          ['Casos únicos', total],
          ['Casos cerrados', closed],
          ['Multas vigentes', fines],
        ].map(([title, n]) => (
          <div className="card count" key={title}>
            <span>{title}</span>
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <div className="charts">
        <TimelineGraph cases={cases} month={filter.month} />
        <Categories cases={cases} />
      </div>
      <div className="card listCard">
        <div className="listHead">
          <h2>Detalle de casos</h2>
          <p>Multas vigentes por {chargeTotal(cases)} COP</p>
        </div>
        <CaseTable cases={cases} />
      </div>
      <div className="card pane">
        <h2>Reportes recibidos ({reports.length})</h2>
        {reports.map(({ owner, report }) => (
          <button className="itemLink" key={report.id} onClick={() => showCase(owner.id)}>
            <span>
              {report.id} · {report.title}
              <small>
                {dateLabel(report.received, true)} · {unitName(owner.unit)}
              </small>
            </span>
            <span>{owner.id} ›</span>
          </button>
        ))}
      </div>
    </>
  )
}
function chargeTotal(cases: Case[]) {
  return '$' + cases.reduce((sum, c) => sum + charge(c), 0).toLocaleString('es-CO')
}
