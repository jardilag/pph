import { useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Button,
  createTheme,
  Drawer,
  IconButton,
  Menu,
  MenuItem,
  Snackbar,
  ThemeProvider,
} from '@mui/material'
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  Building2,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FilePlus2,
  Inbox as InboxIcon,
  LayoutDashboard,
  Menu as Bars,
  RotateCcw,
  ShieldCheck,
  UserRoundCog,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import {
  admin,
  blankFilter,
  currentMonth,
  guard,
  isOpen,
  residence,
  seed,
  unitName,
  type Case,
  type Data,
  type Filter,
  type Profile,
} from './model'
import { clearFiles, loadData, saveData } from './storage'
import { Context, Modal, type Page } from './shared'
import { Dashboard, Inbox, Monthly } from './Dashboard'
import { OwnReports, NewReport } from './Reports'
import { Directory, Rules } from './Settings'
import { Detail, Resident } from './Detail'
import logo from './assets/convive.svg'
import landscape from './assets/valle.svg'
import './styles.css'

const favicon = document.createElement('link')
favicon.rel = 'icon'
favicon.href = logo
document.head.append(favicon)

const theme = createTheme({
  typography: {
    htmlFontSize: 14,
    fontFamily: '"Inter Variable",Arial,sans-serif',
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: '-.01em' },
  },
  palette: {
    primary: { main: '#2463eb' },
    error: { main: '#c63346' },
    text: { primary: '#17243d', secondary: '#65758d' },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { minHeight: 40, padding: '8px 16px', borderRadius: 9, lineHeight: 1.4 },
        outlined: { background: 'white', borderColor: '#d6dfef' },
        sizeSmall: { padding: '5px 8px', minHeight: 30, fontSize: 13 },
      },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 17, margin: 16, width: 'calc(100% - 32px)' } } },
    MuiDialogTitle: { styleOverrides: { root: { fontWeight: 700, fontSize: 19, padding: '17px 23px' } } },
  },
})
const menu: [Page, string, LucideIcon][] = [
  ['dashboard', 'Panel general', LayoutDashboard],
  ['inbox', 'Bandeja de casos', InboxIcon],
  ['monthly', 'Informe mensual', ChartNoAxesCombined],
  ['directory', 'Directorio', UsersRound],
  ['rules', 'Reglas de convivencia', BookOpen],
]
const watchMenu: [Page, string, LucideIcon][] = [
  ['create', 'Nueva novedad', FilePlus2],
  ['own', 'Mis reportes', ClipboardList],
]
function Brand() {
  return (
    <div className="brand">
      <img src={logo} alt="" />
      Convive
    </div>
  )
}
function Badge() {
  return (
    <span className="demo">
      <i />
      Modo demo
    </span>
  )
}

const sessionKey = 'convive.demo.view'
function initialView(data: Data): { page: Page; profile: Profile; selected: string } {
  const last = sessionStorage.getItem(sessionKey)
  if (last === 'Vigilante') return { page: 'own', profile: 'Vigilante', selected: '' }
  if (last?.startsWith('resident:')) {
    const id = last.slice(9)
    if (data.cases.some((c) => c.id === id && c.notice))
      return { page: 'resident', profile: 'Administrador', selected: id }
    return { page: 'profiles', profile: 'Administrador', selected: '' }
  }
  return { page: 'dashboard', profile: 'Administrador', selected: '' }
}
function App() {
  const [data, setData] = useState(loadData)
  const [initial] = useState(() => initialView(data))
  const [profile, setProfile] = useState<Profile>(initial.profile)
  const [page, setPage] = useState<Page>(initial.page),
    [from, setFrom] = useState<Page>('dashboard')
  const [selected, select] = useState(initial.selected),
    [snack, message] = useState(''),
    [month, setMonth] = useState(currentMonth)
  const [filter, setFilter] = useState<Filter>(blankFilter),
    [monthly, setMonthly] = useState<Filter>({ ...blankFilter, month: currentMonth() })
  const [drawer, setDrawer] = useState(false),
    [reset, setReset] = useState(false)
  const [account, setAccount] = useState<HTMLElement | null>(null),
    [bell, setBell] = useState<HTMLElement | null>(null)
  const watch = profile === 'Vigilante',
    user = watch ? guard : admin
  const item = data.cases.find((c) => c.id === selected)
  useEffect(() => {
    sessionStorage.setItem(sessionKey, page === 'resident' ? 'resident:' + selected : profile)
  }, [profile, page, selected])
  const open = data.cases.filter(isOpen).length
  const alerts = data.cases
    .filter((c) => c.status === 'Reportado' || c.status === 'En evaluación')
    .slice(0, 4)
  function save(next: Data) {
    try {
      saveData(next)
      setData(next)
      return true
    } catch {
      message('No se pudo guardar. Revisa el almacenamiento del navegador.')
      return false
    }
  }
  async function restart() {
    try {
      await clearFiles()
      if (!save(seed())) return
      setMonth(currentMonth())
      setFilter(blankFilter)
      setMonthly({ ...blankFilter, month: currentMonth() })
      select('')
      changeProfile('Administrador')
      setReset(false)
      message('Demo restablecida con los datos de ejemplo.')
    } catch {
      message('No se pudieron restablecer los adjuntos locales.')
    }
  }
  function go(p: Page) {
    if (p === 'case' && !item) p = 'dashboard'
    if (p === 'create' && page !== 'profiles') setFrom(page === 'case' ? 'dashboard' : page)
    if (p === 'monthly' && page !== 'case') setMonthly({ ...blankFilter, month })
    if (watch && p !== 'profiles' && p !== 'create' && p !== 'own') p = 'own'
    setDrawer(false)
    setBell(null)
    setAccount(null)
    setPage(p)
    window.scrollTo(0, 0)
  }
  function changeProfile(p: Profile) {
    setProfile(p)
    setDrawer(false)
    setAccount(null)
    setBell(null)
    setPage(p === 'Vigilante' ? 'create' : 'dashboard')
    setFrom(p === 'Vigilante' ? 'own' : 'dashboard')
    setMonth(currentMonth())
    window.scrollTo(0, 0)
  }
  function showCase(id: string) {
    if (watch) return
    setFrom(page === 'create' || page === 'case' ? 'dashboard' : page)
    select(id)
    setPage('case')
    setBell(null)
    window.scrollTo(0, 0)
  }
  function inbox(f: Partial<Filter>) {
    setFilter({ ...blankFilter, ...f })
    go('inbox')
  }
  function edit(c: Case) {
    return save({ ...data, cases: data.cases.map((x) => (x.id === c.id ? c : x)) })
  }
  const back = () => go(from)
  function nav(entries: typeof menu) {
    return entries.map(([p, label, Icon]) => (
      <button
        key={p}
        aria-label={label}
        className={'navItem ' + (page === p || (page === 'case' && p === 'inbox') ? 'selected' : '')}
        onClick={() => (p === 'inbox' ? inbox({}) : go(p))}
      >
        <Icon />
        {label}
        {p === 'inbox' && <span className="navCount">{open}</span>}
      </button>
    ))
  }
  const sidebar = (
    <div className="sidebar">
      <Brand />
      <nav>
        <h4>Principal</h4>
        {nav(watch ? watchMenu : menu.slice(0, 3))}
        {!watch && (
          <>
            <h4>Administración</h4>
            {nav(menu.slice(3))}
          </>
        )}
      </nav>
      <div className="sideSpace">
        <img src={landscape} alt="" />
      </div>
      <div className="sideBottom">
        <button className="navItem" onClick={() => go('profiles')}>
          <ArrowLeftRight />
          Cambiar perfil
        </button>
        <button
          className="navItem"
          onClick={() => {
            setDrawer(false)
            setReset(true)
          }}
        >
          <RotateCcw />
          Restablecer demo
        </button>
      </div>
    </div>
  )
  let content: ReactNode
  switch (page) {
    case 'dashboard':
      content = <Dashboard />
      break
    case 'inbox':
      content = <Inbox filter={filter} setFilter={setFilter} />
      break
    case 'monthly':
      content = <Monthly filter={monthly} setFilter={setMonthly} />
      break
    case 'create':
      content = <NewReport />
      break
    case 'own':
      content = <OwnReports />
      break
    case 'directory':
      content = <Directory />
      break
    case 'rules':
      content = <Rules />
      break
    case 'case':
      if (item) content = <Detail item={item} />
      break
  }
  return (
    <Context.Provider
      value={{
        data,
        save,
        profile,
        go,
        showCase,
        back,
        message,
        inbox,
        changeProfile,
        edit,
        month,
        setMonth,
      }}
    >
      {page === 'resident' && item?.notice ? (
        <Resident item={item} />
      ) : page === 'profiles' ? (
        <main className="profiles">
          <div className="card pane stack">
            <div className="between">
              <Brand />
              <Badge />
            </div>
            <div>
              <h1>Elige tu perfil</h1>
              <p>{residence} · Medellín, Antioquia</p>
            </div>
            <button className="profileChoice" onClick={() => changeProfile('Vigilante')}>
              <ShieldCheck />
              <span>
                <b>Vigilante</b>
                <small>Registra novedades y consulta tus reportes.</small>
              </span>
              <ChevronRight />
            </button>
            <button className="profileChoice" onClick={() => changeProfile('Administrador')}>
              <UserRoundCog />
              <span>
                <b>Administrador</b>
                <small>Gestiona expedientes y consulta los informes.</small>
              </span>
              <ChevronRight />
            </button>
            <small>
              Acceso, permisos y correos simulados. Los cambios se guardan en este navegador. Usa únicamente
              información ficticia.
            </small>
          </div>
        </main>
      ) : (
        <div className="app">
          <aside>{sidebar}</aside>
          <Drawer open={drawer} onClose={() => setDrawer(false)}>
            {sidebar}
          </Drawer>
          <div className="workspace">
            <header>
              <div className="property">
                <IconButton className="hamburger" aria-label="Abrir menú" onClick={() => setDrawer(true)}>
                  <Bars />
                </IconButton>
                <Building2 size={20} />
                <span>{residence}</span>
                <span className="city">Medellín, Antioquia</span>
              </div>
              <div className="account">
                <Badge />
                {!watch && (
                  <IconButton aria-label="Notificaciones" onClick={(e) => setBell(e.currentTarget)}>
                    <Bell size={21} />
                    {!!alerts.length && <i />}
                  </IconButton>
                )}
                <button
                  className="user"
                  aria-label="Menú de perfil"
                  onClick={(e) => setAccount(e.currentTarget)}
                >
                  <span className="avatar">{watch ? 'AR' : 'LG'}</span>
                  <span>
                    {user}
                    <small>{profile}</small>
                  </span>
                  <ChevronDown size={16} />
                </button>
              </div>
              <Menu open={!!account} anchorEl={account} onClose={() => setAccount(null)}>
                <MenuItem onClick={() => go('profiles')}>Cambiar perfil</MenuItem>
                <MenuItem
                  onClick={() => {
                    setAccount(null)
                    setReset(true)
                  }}
                >
                  Restablecer demo
                </MenuItem>
              </Menu>
              <Menu open={!!bell} anchorEl={bell} onClose={() => setBell(null)}>
                <div className="notification">Pendientes de revisión</div>
                {alerts.length ? (
                  alerts.map((c) => (
                    <MenuItem key={c.id} onClick={() => showCase(c.id)}>
                      <span>
                        {c.reports[0].title}
                        <small>
                          {c.id} · {unitName(c.unit)} · {c.status}
                        </small>
                      </span>
                    </MenuItem>
                  ))
                ) : (
                  <MenuItem disabled>Sin pendientes</MenuItem>
                )}
              </Menu>
            </header>
            <main className="page">{content}</main>
          </div>
        </div>
      )}
      {reset && (
        <Modal title="¿Restablecer la demo?" close={() => setReset(false)}>
          <div className="stack">
            <p>
              Se eliminarán los cambios y adjuntos de Convive en este navegador y volverán los datos de
              ejemplo.
            </p>
            <div className="actions end">
              <Button onClick={() => setReset(false)}>Cancelar</Button>
              <Button color="error" variant="contained" onClick={restart}>
                Restablecer demo
              </Button>
            </div>
          </div>
        </Modal>
      )}
      <Snackbar
        open={!!snack}
        key={snack}
        message={snack}
        autoHideDuration={3200}
        onClose={() => message('')}
      />
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')!).render(
  <ThemeProvider theme={theme}>
    <App />
  </ThemeProvider>,
)
