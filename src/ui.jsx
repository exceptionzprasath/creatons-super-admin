import React, { useEffect, useRef, useState, useContext, createContext } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowDownToLine,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CirclePause,
  CloudUpload,
  Eye,
  FileText,
  Inbox,
  LoaderCircle,
  Lock,
  Search as SearchIcon,
  X,
  Ban,
} from 'lucide-react'
export const Context = createContext({})
export const useApp = () => useContext(Context)
export const num = (n) => (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const money = (n) => (n < 0 ? '−' : '') + '₹' + num(Math.abs(n))
const calendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
export function day(v = Date.now()) {
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v
  const t = new Date(v)
  return isNaN(+t) ? '' : calendar.format(t)
}
export const today = () => day()
export const shiftDay = (n, d = today()) => day(Date.parse(d) + n * 86400000)
export const daysTo = (v) =>
  v ? Math.round((Date.parse(day(v)) - Date.parse(today())) / 86400000) : Infinity
export const date = (v) => (v && !isNaN(Date.parse(v)) ? day(v).split('-').reverse().join('/') : '—')
export const time = (v) =>
  new Date(v).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })
export const sum = (a, f) => a.reduce((s, v) => s + (Number(f(v)) || 0), 0)
export const totalDue = (p) =>
  ['Verified', 'Unbilled', 'Waived'].includes(p.status) || p.type === 'Deposit' ? 0 : +p.expected
export const priceFor = (n, p, frequency = 'Monthly') => {
  const last = p.slabs.at(-1),
    tier = p.slabs.find((s) => n <= s.max)
  const basic = Number(tier?.price ?? last.price) + Math.max(n - last.max, 0) * p.extra
  return (
    Math.round(
      100 *
        basic *
        ({
          Quarterly: 3,
          'Half-yearly': 6,
          'Half-Yearly': 6,
          Yearly: 12 * (1 - (p.yearlyDiscount || 0) / 100),
        }[frequency] || 1),
    ) / 100
  )
}
export const download = (name, blob) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
export async function exportRows(name, rows, format = 'csv') {
  if (!rows.length) return
  const keys = Object.keys(rows[0]),
    values = rows.map((r) => keys.map((k) => r[k] ?? '')),
    filename = name.replace(/\.(csv|xlsx|pdf)$/i, '')
  if (format === 'xlsx') {
    const { default: ExcelJS } = await import('exceljs')
    const book = new ExcelJS.Workbook(),
      sheet = book.addWorksheet('Report')
    sheet.addRows([keys, ...values])
    sheet.columns.forEach((c) => (c.width = 24))
    sheet.getRow(1).font = { bold: true }
    download(filename + '.xlsx', new Blob([await book.xlsx.writeBuffer()]))
  } else if (format === 'pdf') {
    const w = window.open('', '_blank')
    if (!w) return
    w.document.title = filename
    const style = w.document.createElement('style')
    style.textContent =
      '@page{size:landscape}body{font:12px Arial;color:#20212c}h2{color:#500d2d}table{border-collapse:collapse;width:100%}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left;overflow-wrap:anywhere}th{background:#faf2f6}'
    w.document.head.append(style)
    const h = w.document.createElement('h2')
    h.textContent = 'Creatons HR Capital  /  ' + filename
    w.document.body.append(h)
    const table = w.document.createElement('table')
    for (const [i, row] of [keys, ...values].entries()) {
      const tr = table.insertRow()
      for (const v of row) {
        const td = w.document.createElement(i ? 'td' : 'th')
        td.textContent = v
        tr.append(td)
      }
    }
    w.document.body.append(table)
    w.focus()
    w.print()
  } else {
    const csv = [keys, ...values]
      .map((row) =>
        row
          .map(
            (v) =>
              '"' +
              (typeof v === 'string' && /^[=+@\-\t\r]/.test(v) ? "'" : '') +
              String(v).replaceAll('"', '""') +
              '"',
          )
          .join(','),
      )
      .join('\r\n')
    download(filename + '.csv', new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }))
  }
}
export const token = new URLSearchParams(location.search).get('token')
export const endpoint = (path) =>
  token ? path + (path.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(token) : path
export async function request(path, body) {
  const res = await fetch(
    endpoint('/api/' + path),
    body instanceof FormData
      ? { method: 'POST', body }
      : body
        ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
        : {},
  )
  let result
  try {
    result = await res.json()
  } catch {
    throw Error('Unable to reach the portal. Please try again.')
  }
  if (!res.ok)
    throw Object.assign(Error(result.error || 'Unable to complete this request.'), {
      status: res.status,
      requiresCode: Boolean(result.requiresCode),
      demo: typeof result.demo === 'boolean' ? result.demo : undefined,
    })
  return result
}
export function Page({ title, subtitle, actions, children }) {
  return (
    <div className="page">
      <div className="between wrap">
        <div>
          <h1>{title}</h1>
          {subtitle && <p className="subtitle">{subtitle}</p>}
        </div>
        <div className="row wrap">{actions}</div>
      </div>
      {children}
    </div>
  )
}
export function Card({ title, actions, children, className = '', ...rest }) {
  return (
    <section className={'card ' + className} {...rest}>
      {(title || actions) && (
        <div className="card-head between wrap">
          <h2>{title}</h2>
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}
export function Button({
  variant = 'primary',
  size = '',
  icon: Icon,
  children,
  className = '',
  type = 'button',
  loading,
  disabled,
  ...rest
}) {
  return (
    <button
      className={['btn', variant, size, className].join(' ')}
      disabled={disabled || loading}
      type={type}
      {...rest}
    >
      {loading ? (
        <LoaderCircle className="spin" size={16} />
      ) : (
        Icon && <Icon size={size === 'sm' ? 15 : 17} />
      )}
      {children}
    </button>
  )
}
export function IconBtn({ icon: Icon, label, className = '', size = 18, children, ...rest }) {
  return (
    <button type="button" title={label} aria-label={label} className={'icon-btn ' + className} {...rest}>
      <Icon size={size} />
      {children}
    </button>
  )
}
export function Badge({ status = '', children }) {
  const text = status || children
  const [color, Icon] = /inactive|expired|on hold|^hold$|pending|partial|overdue|unpaid|requested/i.test(text)
    ? ['amber', CirclePause]
    : /suspend|reject|fail|deactivat/i.test(text)
      ? ['red', Ban]
      : /locked/i.test(text)
        ? ['gray', Lock]
        : /active|approved|paid|verified|complete|success|available|earned|activated|renewed/i.test(text)
          ? ['green', CircleCheck]
          : ['blue', CircleDashed]
  return (
    <span className={'badge ' + color}>
      <Icon size={13} />
      {children || status}
    </span>
  )
}
export function Modal({
  title,
  subtitle,
  children,
  onClose,
  footer,
  width = 600,
  drawer = false,
  className = '',
}) {
  const ref = useRef(),
    close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const d = ref.current
    const previous = document.activeElement
    d.showModal()
    if (document.activeElement?.tagName === 'BUTTON') d.focus()
    const cancel = (e) => {
      e.preventDefault()
      close.current?.()
    }
    d.addEventListener('cancel', cancel)
    return () => {
      d.removeEventListener('cancel', cancel)
      d.close()
      previous?.focus?.({ preventScroll: true })
    }
  }, [])
  return createPortal(
    <dialog
      ref={ref}
      aria-label={typeof title === 'string' ? title : 'Details'}
      tabIndex={-1}
      className={(drawer ? 'drawer ' : '') + 'dialog ' + className}
      style={{ width }}
      onMouseDown={(e) => {
        if (e.target === ref.current) {
          const b = ref.current.getBoundingClientRect()
          if (e.clientX < b.x || e.clientX > b.right || e.clientY < b.y || e.clientY > b.bottom) onClose?.()
        }
      }}
    >
      <header className="between">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="muted small">{subtitle}</p>}
        </div>
        <IconBtn icon={X} label="Close" onClick={onClose} />
      </header>
      <div className="dialog-body">{children}</div>
      {footer && <footer className="row wrap">{footer}</footer>}
      <ToastRegion />
    </dialog>,
    document.body,
  )
}
export const Drawer = ({ width = 490, ...props }) => <Modal width={width} drawer {...props} />
export function Confirm({ title, message, onClose, onConfirm, danger, children, confirmLabel = 'Confirm' }) {
  const [busy, setBusy] = useState(false)
  return (
    <Modal
      width={455}
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={busy}
            variant={danger ? 'danger' : 'primary'}
            onClick={async () => {
              setBusy(true)
              try {
                await onConfirm()
              } catch {
              } finally {
                setBusy(false)
              }
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="stack">
        <div>{message}</div>
        {children}
      </div>
    </Modal>
  )
}
export const Field = ({ label, hint, required, children, className = '' }) => (
  <label className={'field ' + className}>
    <span>
      {label}
      {required && <span className="error"> *</span>}
    </span>
    {children}
    {hint && <small className="muted">{hint}</small>}
  </label>
)
export function Empty({ title = 'No results found', text, action }) {
  return (
    <div className="empty">
      <Inbox size={29} />
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}
export function Tabs({ items, value, onChange }) {
  return (
    <div className="tabs">
      {items.map((item) => (
        <button
          type="button"
          className={value === item ? 'selected' : ''}
          key={item}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  )
}
export function Search({ value = '', onChange, placeholder = 'Search…', ...props }) {
  return (
    <div className="search">
      <SearchIcon size={17} />
      <input
        type="search"
        aria-label={placeholder}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
    </div>
  )
}
export function FileInput({
  value,
  onChange,
  label = 'Upload file',
  accept = 'application/pdf,image/png,image/jpeg',
  ...props
}) {
  const { toast } = useApp(),
    [busy, setBusy] = useState(false),
    [preview, setPreview] = useState(false)
  async function load(file) {
    if (!file) return
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const f = await request('upload', fd)
      onChange(f)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }
  const href = value?.url && (token && !value.url.includes('token=') ? endpoint(value.url) : value.url)
  return (
    <div className="file-field">
      <label
        className="file-drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          load(e.dataTransfer.files[0])
        }}
      >
        {busy ? <LoaderCircle size={17} className="spin" /> : <CloudUpload size={18} />}
        <span>{busy ? 'Uploading…' : value ? 'Replace ' + value.name : label}</span>
        <input
          aria-label={label}
          type="file"
          accept={accept}
          onChange={(e) => {
            load(e.target.files[0])
            e.target.value = ''
          }}
          disabled={busy}
          {...props}
        />
      </label>
      {href && (
        <>
          <IconBtn label="Preview file" icon={Eye} onClick={() => setPreview(true)} />
          <a
            className="icon-btn"
            aria-label="Download file"
            title="Download file"
            href={href}
            download={value.name}
          >
            <ArrowDownToLine size={17} />
          </a>
        </>
      )}
      {preview && (
        <Modal title={value.name} onClose={() => setPreview(false)}>
          {/\.pdf$/i.test(value.name) ? (
            <iframe src={href} title={value.name} style={{ width: '100%', height: '60vh', border: 'none' }} />
          ) : (
            <img src={href} alt={value.name} style={{ width: '100%' }} />
          )}
        </Modal>
      )}
    </div>
  )
}
export function Stats({ items }) {
  return (
    <div className="stats">
      {items.map(({ label, value, icon: Icon, onClick }, i) => {
        const Tag = onClick ? 'button' : 'div'
        return (
          <Tag key={i} className="card stat" onClick={onClick}>
            <span className="row muted">
              {Icon && <Icon size={17} />}
              {label}
            </span>
            <strong>{value}</strong>
          </Tag>
        )
      })}
    </div>
  )
}
export function Pager({ page, size, total, onChange }) {
  if (!total) return null
  return (
    <div className="pager between">
      <span className="muted small">
        {num((page - 1) * size + 1)}–{num(Math.min(page * size, total))} of {num(total)}
      </span>
      <div className="row">
        <IconBtn
          label="Previous page"
          icon={ChevronLeft}
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        />
        {page} / {Math.ceil(total / size)}
        <IconBtn
          label="Next page"
          icon={ChevronRight}
          disabled={page * size >= total}
          onClick={() => onChange(page + 1)}
        />
      </div>
    </div>
  )
}
export function Avatar({ name = '', src, size = 36 }) {
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.35 }}>
      {src ? (
        <img src={src} alt="" />
      ) : (
        String(name || '?')
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((n) => n[0])
          .join('')
          .toUpperCase()
      )}
    </span>
  )
}
export function ToastRegion() {
  const { notice } = useApp()
  return notice ? (
    <div role="status" className={'toast ' + notice.type}>
      {notice.type === 'error' ? <CircleAlert size={17} /> : <Check size={17} />}
      {notice.msg}
    </div>
  ) : null
}
