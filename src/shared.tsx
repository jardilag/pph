import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Button, Dialog, DialogContent, DialogTitle, IconButton } from '@mui/material'
import {
  Camera,
  CarFront,
  ChevronDown,
  CircleCheck,
  Download,
  ImagePlus,
  Package,
  PawPrint,
  Trash2,
  Volume2,
  X,
  type LucideIcon,
} from 'lucide-react'
import {
  samplePhoto,
  type Data,
  type Profile,
  type Status,
  type Evidence,
  type Filter,
  type Case,
} from './model'
import { readFile } from './storage'
import sampleImage from './assets/pasillo.png'
import acta from './assets/acta-015.txt?url'

export type Page =
  | 'dashboard'
  | 'inbox'
  | 'monthly'
  | 'directory'
  | 'rules'
  | 'create'
  | 'case'
  | 'own'
  | 'profiles'
  | 'resident'
type AppState = {
  data: Data
  save: (next: Data) => boolean
  profile: Profile
  go: (p: Page) => void
  showCase: (id: string) => void
  back: () => void
  message: (s: string) => void
  inbox: (f: Partial<Filter>) => void
  changeProfile: (p: Profile) => void
  edit: (c: Case) => boolean
  month: string
  setMonth: (m: string) => void
}
export const Context = createContext<AppState>(null!)
export const useApp = () => useContext(Context)
export const colors = ['#2867ed', '#ffad3c', '#20b59c', '#9167ee', '#62b8f8', '#ed6c91', '#46567a']
export const icons: Record<string, LucideIcon> = {
  noise: Volume2,
  common: Package,
  parking: CarFront,
  pets: PawPrint,
  trash: Trash2,
}
export function CategoryIcon({ id }: { id: string }) {
  const Icon = icons[id] || Package
  return (
    <span className={'categoryIcon ' + id}>
      <Icon size={17} />
    </span>
  )
}
export function StatusTag({ value }: { value: Status }) {
  return (
    <span className={'status s' + value.split(' ').join('')}>
      <i />
      {value}
    </span>
  )
}
export function PageTitle({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children?: ReactNode
}) {
  return (
    <div className="pageTitle">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="actions">{children}</div>
    </div>
  )
}
export function Modal({
  title,
  children,
  close,
  large = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  large?: boolean
}) {
  return (
    <Dialog open onClose={close} fullWidth maxWidth={large ? 'md' : 'sm'} scroll="paper">
      <DialogTitle className="between">
        {title}
        <IconButton aria-label="Cerrar ventana" onClick={close}>
          <X />
        </IconButton>
      </DialogTitle>
      <DialogContent>{children}</DialogContent>
    </Dialog>
  )
}
export function Select({
  label,
  value,
  onChange,
  options,
  empty,
  required = false,
  compact = false,
  icon,
  disabled = false,
}: {
  label: string
  value: string
  onChange: (s: string) => void
  options: (string | [string, string])[]
  empty?: string
  required?: boolean
  compact?: boolean
  icon?: ReactNode
  disabled?: boolean
}) {
  return (
    <label className={'field selectField' + (compact ? ' compact' : '')}>
      {!compact && label}
      <span className="selectBox">
        {icon}
        <select
          disabled={disabled}
          aria-label={label}
          value={value}
          required={required}
          onChange={(e) => onChange(e.target.value)}
        >
          {empty !== undefined && <option value="">{empty}</option>}
          {options.map((opt) => {
            const [id, text] = typeof opt === 'string' ? [opt, opt] : opt
            return (
              <option key={id} value={id}>
                {text}
              </option>
            )
          })}
        </select>
        <ChevronDown size={16} />
      </span>
    </label>
  )
}
export function ErrorBox({ text }: { text: string }) {
  return text ? (
    <div role="alert" className="errorBox">
      {text}
    </div>
  ) : null
}
export function Preview({ file }: { file: Evidence | File }) {
  const [url, setUrl] = useState('')
  const [big, setBig] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true,
      objectUrl = ''
    setFailed(false)
    setUrl('')
    if (!(file instanceof File) && file.id === 'sample') setUrl(sampleImage)
    else if (!(file instanceof File) && file.id === 'minutes') setUrl(acta)
    else
      (file instanceof File ? Promise.resolve(file) : readFile(file.id))
        .then((value) => {
          if (alive) {
            objectUrl = URL.createObjectURL(value)
            setUrl(objectUrl)
          }
        })
        .catch(() => setFailed(true))
    return () => {
      alive = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [file])
  if (failed) return <small>No se pudo recuperar el adjunto.</small>
  if (!url) return <small>Cargando adjunto…</small>
  const photo = (file instanceof File ? file.type : file.mime).startsWith('image/')
  return photo ? (
    <>
      <button type="button" className="photo" onClick={() => setBig(true)}>
        <img src={url} alt={file.name} />
      </button>
      {big && (
        <Modal title={file.name} close={() => setBig(false)} large>
          <img src={url} alt={file.name} className="fullPhoto" />
        </Modal>
      )}
    </>
  ) : (
    <a className="download" href={url} download={file.name}>
      <Download size={17} />
      {file.name}
    </a>
  )
}
export function FilePicker({
  value,
  onChange,
  kind = 'photo',
  example = false,
}: {
  value?: File | Evidence
  onChange: (f?: File | Evidence) => void
  kind?: 'photo' | 'both' | 'pdf'
  example?: boolean
}) {
  const [err, setErr] = useState('')
  function pick(file?: File) {
    if (!file) return
    const ok =
      (kind !== 'photo' && file.type === 'application/pdf') ||
      (kind !== 'pdf' && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    if (!ok || file.size > 10 * 1024 * 1024 || !file.size) {
      setErr('Elige un archivo válido de hasta 10 MB.')
      return
    }
    setErr('')
    onChange(file)
  }
  const accept =
    kind === 'pdf'
      ? 'application/pdf'
      : 'image/jpeg,image/png,image/webp' + (kind === 'both' ? ',application/pdf' : '')
  return (
    <div className="filePicker">
      {value ? (
        <div className="actions">
          <Preview file={value} />
          <Button color="error" onClick={() => onChange()}>
            Quitar
          </Button>
        </div>
      ) : (
        <div className="actions">
          <Button variant="outlined" component="label" startIcon={<ImagePlus />}>
            {kind === 'pdf' ? 'Cargar PDF' : kind === 'photo' ? 'Adjuntar foto' : 'Adjuntar archivo'}
            <input
              hidden
              type="file"
              accept={accept}
              onChange={(e) => {
                pick(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </Button>
          {kind === 'photo' && (
            <Button component="label" variant="outlined" startIcon={<Camera />}>
              Tomar foto
              <input
                hidden
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => {
                  pick(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </Button>
          )}
          {example && (
            <Button
              onClick={() => {
                onChange(samplePhoto)
                setErr('')
              }}
            >
              Usar imagen de ejemplo
            </Button>
          )}
        </div>
      )}
      <ErrorBox text={err} />
    </div>
  )
}
export function Empty({ text }: { text: string }) {
  return (
    <div className="empty">
      <CircleCheck size={26} />
      <p>{text}</p>
    </div>
  )
}
