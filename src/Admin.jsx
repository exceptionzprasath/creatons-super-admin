import React, { useState, useEffect } from 'react'
import QRCode from 'qrcode'
import {
  Plus,
  Pencil,
  Check,
  Settings2,
  Clock3,
  UserPlus,
  UserRound,
  Package,
  Layers,
  ShieldCheck,
  BadgeIndianRupee,
  LockKeyhole,
  Trash2,
  History,
  ArrowRight,
  CheckCircle2,
  CalendarDays,
  ReceiptText,
  Building2,
  UsersRound,
  Gift,
  Mail,
  Handshake,
  FileText,
  KeyRound,
  Copy,
  Link2,
  Smartphone,
  Power,
  LogOut,
  Eye,
  Tag,
  X,
  RotateCcw,
} from 'lucide-react'
import {
  useApp,
  money,
  num,
  date,
  priceFor,
  today,
  time,
  Page,
  Card,
  Button,
  IconBtn,
  Badge,
  Modal,
  Drawer,
  Field,
  Empty,
  Tabs,
  FileInput,
  Search,
  Avatar,
  Confirm,
} from './ui'
import './admin.css'

const cycles = ['Monthly', 'Quarterly', 'Half-yearly', 'Yearly']
const targets = ['Onboarding', 'Subscription', 'Both']
const rate = { min: 0, max: 100, step: '0.01' }
const numeric = { min: 0, step: '0.01' }
const mandatory = { required: true }
const imageType = 'image/png,image/jpeg'
const offerSchema = [
  ['percent', 'Discount (%)', 'number', { ...mandatory, ...rate }],
  ['hours', 'Offer valid for (hours)', 'number', { ...mandatory, min: 1, max: 8760 }],
  ['appliesTo', 'Discount applies to', targets, mandatory],
]

function Fields({ schema, value, set }) {
  return schema.map(([id, label, type = 'text', opts = {}, hint]) => {
    const { wide, ...attrs } = opts
    const props = {
      ...attrs,
      name: id,
      value: value[id] ?? '',
      onChange: (e) =>
        set({ [id]: type === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value }),
    }
    return (
      <Field key={id} label={label} hint={hint} required={opts.required} className={wide ? 'adm-full' : ''}>
        {Array.isArray(type) ? (
          <select {...props}>
            {type.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ) : type === 'textarea' ? (
          <textarea rows={4} {...props} />
        ) : (
          <input type={type} {...props} />
        )}
      </Field>
    )
  })
}
function Tick({ checked, onChange, children, disabled }) {
  return (
    <label className="adm-check">
      <input
        type="checkbox"
        checked={!!checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
      {children}
    </label>
  )
}
function QR({ value, label }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let mounted = true
    if (value)
      QRCode.toDataURL(value, { width: 240, margin: 2, errorCorrectionLevel: 'M' })
        .then((url) => {
          if (mounted) setSrc(url)
        })
        .catch(() => setSrc(''))
    return () => {
      mounted = false
    }
  }, [value])
  return value && src ? <img className="adm-qr" src={src} alt={label} /> : null
}
function ConfigHistory({ setting }) {
  const { data } = useApp()
  const rows = data.history.filter((item) => item.keys.includes(setting))
  const [version, select] = useState(null)
  if (!rows.length) return <p className="muted">Saved revisions will appear here.</p>
  return (
    <>
      {rows.map((item) => (
        <div className="adm-line toolbar" key={item.id}>
          <div>
            <strong>
              {date(item.createdAt)} · {time(item.createdAt)}
            </strong>
            <div className="muted small">
              {item.actor} · {item.id}
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => select(item)}>
            View changes
          </Button>
        </div>
      ))}
      {version && (
        <Modal
          title="Settings revision"
          subtitle={version.actor + ' · ' + date(version.createdAt)}
          onClose={() => select(null)}
        >
          <div className="stack">
            {['previous', 'current'].map((key, i) => (
              <div key={key}>
                <h3>{i ? 'After' : 'Before'}</h3>
                <dl className="adm-diff">
                  {Object.entries(version[key]?.[setting] || {}).map(([k, v]) => (
                    <div key={k}>
                      <dt>{k.replace(/([A-Z])/g, ' $1')}</dt>
                      <dd>
                        {k === 'slabs'
                          ? v.map((s) => 'Up to ' + s.max + ' employees · ' + money(s.price)).join('\n')
                          : typeof v === 'object'
                            ? JSON.stringify(v)
                            : String(v)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}

function PricingEditor({ close }) {
  const { data, act, toast } = useApp()
  const [p, update] = useState(data.settings.pricing)
  const [confirm, ask] = useState(false)
  const set = (patch) => update({ ...p, ...patch })
  const changeSlab = (i, patch) => set({ slabs: p.slabs.map((s, j) => (j === i ? { ...s, ...patch } : s)) })
  async function save() {
    await act('settings', { patch: { pricing: p } })
    toast('Pricing updated')
    close()
  }
  return (
    <Drawer
      title="Configure pricing"
      subtitle="New registrations use the latest prices."
      onClose={close}
      width={630}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button form="adm-pricing" type="submit">
            Review changes
          </Button>
        </>
      }
    >
      <form
        className="stack"
        id="adm-pricing"
        onSubmit={(e) => {
          e.preventDefault()
          ask(true)
        }}
      >
        <div className="grid2">
          <Fields
            value={p}
            set={set}
            schema={[
              ['name', 'Package name', 'text', mandatory],
              ['frequency', 'Default billing cycle', cycles, mandatory],
            ]}
          />
        </div>
        <div className="toolbar">
          <h3>Monthly rates</h3>
          <Button
            size="sm"
            variant="secondary"
            icon={Plus}
            onClick={() =>
              set({
                slabs: [...p.slabs, { max: Number(p.slabs.at(-1).max) + 10, price: p.slabs.at(-1).price }],
              })
            }
          >
            Add slab
          </Button>
        </div>
        {p.slabs.map((s, i) => (
          <div key={i} className="adm-slab">
            <Fields
              value={s}
              set={(patch) => changeSlab(i, patch)}
              schema={[
                [
                  'max',
                  'Up to (employees)',
                  'number',
                  { ...mandatory, min: i ? +p.slabs[i - 1].max + 1 : 1 },
                ],
                ['price', 'Price (₹)', 'number', { ...numeric, ...mandatory }],
              ]}
            />
            <IconBtn
              icon={Trash2}
              label={'Remove slab ' + (i + 1)}
              disabled={p.slabs.length === 1}
              onClick={() => set({ slabs: p.slabs.filter((_, j) => i !== j) })}
            />
          </div>
        ))}
        <div className="grid2">
          <Fields
            value={p}
            set={set}
            schema={[
              ['extra', 'Each extra employee (₹)', 'number', { ...numeric, ...mandatory }],
              ['yearlyDiscount', 'Yearly discount (%)', 'number', { ...rate, ...mandatory }],
              ['onboarding', 'Onboarding below 50 (₹)', 'number', { ...numeric, ...mandatory }],
              ['largeOnboarding', 'Onboarding for 50+ (₹)', 'number', { ...numeric, ...mandatory }],
              ['tax', 'Tax (%)', 'number', { ...rate, ...mandatory }],
              ['grace', 'Grace period (days)', 'number', { min: 0, ...mandatory }],
              ['trial', 'Trial period (days)', 'number', { min: 0, ...mandatory }],
              ['features', 'Included features', 'textarea', { wide: true }, 'Enter one feature per line.'],
            ]}
          />
        </div>
      </form>
      {confirm && (
        <Confirm
          title="Apply new pricing?"
          message="These rates apply to future registrations. Existing subscriptions and issued bills retain their agreed prices."
          confirmLabel="Apply pricing"
          onClose={() => ask(false)}
          onConfirm={save}
        />
      )}
    </Drawer>
  )
}
export function Packages() {
  const { data, can, go } = useApp()
  const p = data.settings.pricing
  const [editing, edit] = useState(false)
  const [quote, setQuote] = useState({ employees: 25, frequency: p.frequency })
  const valid = quote.employees > 0 && Number.isInteger(quote.employees)
  const price = valid ? priceFor(quote.employees, p, quote.frequency) : 0
  const onboarding = valid ? (quote.employees < 50 ? p.onboarding : p.largeOnboarding) : 0
  const total = (price + onboarding) * (1 + p.tax / 100)
  const features = (p.features || 'Employee records\nAttendance & leave\nPayroll & statutory settings')
    .split('\n')
    .filter(Boolean)
  return (
    <Page
      title="Packages & pricing"
      subtitle="Manage subscription rates and estimate the cost of a new registration."
      actions={
        can('settings', 'price') &&
        can('settings') && (
          <Button icon={Settings2} onClick={() => edit(true)}>
            Configure pricing
          </Button>
        )
      }
    >
      <div className="grid3">
        {[
          [p.name, Package, p.slabs[0].price],
          ['Moderate', Layers],
          ['Premium', ShieldCheck],
        ].map(([name, Icon, amount], i) => (
          <Card className={'adm-plan ' + (i ? '' : 'adm-featured')} key={i}>
            <div className="toolbar">
              <div className="row">
                <span className="adm-tint">
                  <Icon size={20} />
                </span>
                <h2>{name}</h2>
              </div>
              <Badge status={i ? 'Coming soon' : 'Available'} />
            </div>
            {i ? (
              <p className="muted">Pricing and features will be available when this package launches.</p>
            ) : (
              <>
                <div className="row wrap">
                  <strong className="adm-price">{money(amount)}</strong>
                  <span className="muted small">/ month · up to {p.slabs[0].max} employees</span>
                </div>
                <div className="adm-features">
                  {features.map((f, j) => (
                    <div className="row" key={j}>
                      <Check size={15} />
                      {f}
                    </div>
                  ))}
                </div>
              </>
            )}
            {(i > 0 || can('companies', 'create')) && (
              <Button
                variant={i ? 'secondary' : 'primary'}
                disabled={i > 0}
                onClick={() => go('companies', { add: '1' })}
              >
                {i ? 'Coming soon' : 'Register company'}
                {!i && <ArrowRight size={16} />}
              </Button>
            )}
          </Card>
        ))}
      </div>
      <div className="grid2">
        <Card title="Employee pricing">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employees</th>
                  <th>Monthly</th>
                  <th>Yearly</th>
                </tr>
              </thead>
              <tbody>
                {p.slabs.map((s, i) => (
                  <tr key={i}>
                    <td>
                      {i ? p.slabs[i - 1].max + 1 : 1}–{s.max}
                    </td>
                    <td>{money(s.price)}</td>
                    <td>{money(priceFor(s.max, p, 'Yearly'))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="notice adm-gap">
            Above {p.slabs.at(-1).max} employees, add {money(p.extra)} per extra employee each month to{' '}
            {money(p.slabs.at(-1).price)}.
          </div>
          <div className="adm-line toolbar">
            <span>Onboarding · below 50</span>
            <strong>{money(p.onboarding)}</strong>
          </div>
          <div className="adm-line toolbar">
            <span>Onboarding · 50 or more</span>
            <strong>{money(p.largeOnboarding)}</strong>
          </div>
        </Card>
        <Card title="Price calculator">
          <div className="grid2">
            <Fields
              value={quote}
              set={(patch) => setQuote({ ...quote, ...patch })}
              schema={[
                ['employees', 'Employees', 'number', { min: 1, max: 10000000 }],
                ['frequency', 'Billing cycle', cycles],
              ]}
            />
          </div>
          {valid ? (
            <div aria-live="polite" className="adm-gap">
              <div className="adm-line toolbar">
                <span>Subscription</span>
                <strong>{money(price)}</strong>
              </div>
              <div className="adm-line toolbar">
                <span>One-time onboarding</span>
                <strong>{money(onboarding)}</strong>
              </div>
              <div className="adm-line toolbar">
                <span>Tax ({p.tax}%)</span>
                <strong>{money(total - price - onboarding)}</strong>
              </div>
              <div className="adm-total toolbar">
                <span>Before any offers</span>
                <strong>{money(total)}</strong>
              </div>
            </div>
          ) : (
            <p className="error adm-gap">Enter a positive employee count.</p>
          )}
        </Card>
      </div>
      <Card title="Pricing history">
        <ConfigHistory setting="pricing" />
      </Card>
      {editing && <PricingEditor close={() => edit(false)} />}
    </Page>
  )
}

function OfferEditor({ offer, close }) {
  const { act, toast } = useApp()
  const [record, set] = useState(offer)
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await act('save', { entity: 'offers', record })
      toast('Offer saved')
      close()
    } catch {
      setBusy(false)
    }
  }
  return (
    <Modal
      title={record.id ? 'Edit offer' : 'Create offer'}
      onClose={close}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="adm-offer" loading={busy}>
            Save offer
          </Button>
        </>
      }
    >
      <form id="adm-offer" className="grid2" onSubmit={submit}>
        <Fields
          value={record}
          set={(patch) => set({ ...record, ...patch })}
          schema={[
            ['name', 'Offer name', 'text', { required: true, wide: true }],
            ...offerSchema,
            ['status', 'Status', ['Active', 'Inactive']],
          ]}
        />
        <p className="adm-full notice">
          Active offers can be selected when generating a payment link. Existing links keep their original
          discounts.
        </p>
      </form>
    </Modal>
  )
}

export function Offers() {
  const { data, can, go, route } = useApp()
  const d = data.settings.discount
  const [record, edit] = useState(
    route.add === '1' && can('settings', 'create') ? { ...d, status: 'Active' } : null,
  )
  const [q, setQuery] = useState('')
  const filtered = data.offers.filter((o) =>
    [o.name, o.appliesTo, o.status].join(' ').toLowerCase().includes(q.toLowerCase()),
  )
  function close() {
    edit(null)
    if (route.add === '1') go('offers')
  }
  return (
    <Page
      title="Offers & discounts"
      subtitle="Create reusable offers and manage payment incentives."
      actions={
        can('settings', 'create') && (
          <Button icon={Plus} onClick={() => edit({ ...d, status: 'Active' })}>
            Create offer
          </Button>
        )
      }
    >
      <Card className="adm-offer">
        <div className="toolbar">
          <div className="row">
            <span className="adm-tint">
              <Gift size={21} />
            </span>
            <div>
              <h3>Default early payment offer</h3>
              <p className="muted">
                {d.percent}% off{' '}
                {d.appliesTo === 'Both' ? 'onboarding and subscription' : d.appliesTo.toLowerCase()} for{' '}
                {d.hours} hours
              </p>
            </div>
          </div>
          <Button variant="secondary" icon={Settings2} onClick={() => go('settings', { tab: 'Discounts' })}>
            Discount settings
          </Button>
        </div>
      </Card>
      <Card title="All offers" actions={<Search placeholder="Find an offer" value={q} onChange={setQuery} />}>
        {filtered.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {['Offer', 'Discount', 'Applies to', 'Duration', 'Status', ''].map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <strong>{o.name}</strong>
                    </td>
                    <td>{o.percent}%</td>
                    <td>{o.appliesTo}</td>
                    <td>{o.hours} hours</td>
                    <td>
                      <Badge status={o.status} />
                    </td>
                    <td>
                      {can('settings') && (
                        <Button size="sm" icon={Pencil} variant="secondary" onClick={() => edit(o)}>
                          Edit
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No matching offers" />
        )}
      </Card>
      {record && <OfferEditor offer={record} close={close} />}
    </Page>
  )
}

const configMenu = [
  ['General', 'general', Building2, 'Business identity and contact information'],
  ['Payments', 'payment', BadgeIndianRupee, 'Manual UPI collection and receiving account'],
  ['Renewals', 'renewal', CalendarDays, 'Reminder schedule and overdue access'],
  ['Discounts', 'discount', Tag, 'Early payment and registration links'],
  ['Referrals', 'referral', Gift, 'Rewards on successful referrals'],
  ['Partners', 'plans', Handshake, 'White-label plans, deposits and revenue sharing'],
  ['Communications', 'templates', Mail, 'Messaging templates and channel availability'],
  ['Agreements', 'agreement', FileText, 'Legal terms and version history'],
  ['Multi-Factor Authentication', 'mfa', ShieldCheck, 'Enable or disable MFA and configure Google Authenticator for Super Admin login'],
]
const templates = {
  welcome: 'Welcome to Creatons, {name}. Set up your account using the secure link below.',
  registration:
    'Hi {name}, complete your company registration and review your payment details using this private link.',
  reminder:
    'Hi {name}, please review your outstanding balance and share the transaction reference after payment.',
  renewal: 'Hi {name}, your Creatons renewal is approaching. Please check the due date and payment details.',
  suspension: 'Hi {name}, your account has been suspended. Please contact support about restoring access.',
  reset: 'Hi {name}, use the secure link below to create your password. This link expires in 24 hours.',
}
const defaults = {
  general: { name: 'Creatons HR Capital' },
  templates,
  renewal: { days: [30, 15, 7, 3, 1, 0], autoLock: false },
  mfa: { enabled: false, googleAuthenticator: true },
}
const configForms = {
  general: [
    ['name', 'Business name', 'text', mandatory],
    ['gst', 'GST number', 'text', { maxLength: 15 }],
    ['email', 'Support email', 'email'],
    ['mobile', 'Support phone', 'tel'],
    ['address', 'Registered office address', 'textarea', { wide: true }],
  ],
  payment: [
    ['upi', 'Receiving UPI ID', 'text', { placeholder: 'name@bank', required: true }],
    ['holder', 'Account holder', 'text', mandatory],
    ['bank', 'Bank name'],
    ['account', 'Bank account number'],
    ['ifsc', 'IFSC code'],
    [
      'receiptPrefix',
      'Receipt prefix',
      'text',
      { maxLength: 20, pattern: '[A-Z0-9\\-]{1,20}', placeholder: 'CR-RC' },
    ],
    [
      'invoicePrefix',
      'Invoice prefix',
      'text',
      { maxLength: 20, pattern: '[A-Z0-9\\-]{1,20}', placeholder: 'CR-INV' },
    ],
    ['instructions', 'Payment instructions', 'textarea', { wide: true }],
  ],
  referral: [
    ['percent', 'Referral discount (%)', 'number', { ...mandatory, ...rate }],
    ['minimum', 'Minimum qualifying amount (₹)', 'number', { ...mandatory, ...numeric }],
    ['days', 'Reward validity (days)', 'number', { ...mandatory, min: 1, max: 3650 }],
    ['maximum', 'Maximum renewal discount (%)', 'number', { ...mandatory, ...rate }],
  ],
  discount: [...offerSchema, ['days', 'Link validity (days)', 'number', { ...mandatory, min: 1, max: 365 }]],
  agreement: [
    ['version', 'Agreement version', 'text', { required: true, wide: true }],
    ['terms', 'White-label partnership agreement', 'textarea', { required: true, wide: true }],
    ['company', 'Company terms', 'textarea', { wide: true }],
    ['privacy', 'Privacy policy', 'textarea', { wide: true }],
    ['refund', 'Refund policy', 'textarea', { wide: true }],
  ],
}
function ConfigPanel({ section }) {
  const { data, act, toast, can, go } = useApp()
  const [title, key, Icon, description] = section
  const settings = data.settings
  const initial = () => (key === 'plans' ? settings.plans : { ...defaults[key], ...settings[key] })
  const [value, change] = useState(initial)
  const [template, selectTemplate] = useState('registration')
  const [confirm, ask] = useState(false)
  const [busy, wait] = useState(false)
  const set = (patch) => change((v) => ({ ...v, ...patch }))
  const editable = can('settings')
  const dirty = JSON.stringify(value) !== JSON.stringify(initial())
  const [customDay, setDay] = useState('')
  const schedule = [...(value.days instanceof Array ? value.days : [])]
  const submit = (e) => {
    e.preventDefault()
    if (
      key === 'agreement' &&
      value.terms !== settings.agreement.terms &&
      value.version === settings.agreement.version
    )
      return toast('Use a new version when changing partnership terms.', 'error')
    if (key === 'plans' && value.some((p) => p.share < 0 || p.share > 100 || !p.capacity || p.deposit <= 0))
      return toast('Check each capacity, deposit and revenue share.', 'error')
    ask(true)
  }
  const save = async () => {
    wait(true)
    try {
      await act('settings', { patch: { [key]: value } })
      toast(title + ' settings saved')
      ask(false)
    } catch {
      ask(false)
    } finally {
      wait(false)
    }
  }
  const options = {
    payment: 'This changes the account shown on manual payment pages, including open links.',
    plans: 'Changes apply to new partner agreements. Existing deposits and agreed shares are unchanged.',
    renewal: 'Updated reminders and locking rules will be used in the next daily review.',
    agreement: 'New registrations will use these terms. Previously signed agreements are unchanged.',
    mfa: 'Changes immediately control whether Multi-Factor Authentication is enforced during portal sign-in.',
  }
  return (
    <div className="stack">
      <Card title={title} actions={<Icon size={19} color="var(--primary)" />}>
        <form className="stack" onSubmit={submit}>
          <p className="muted">{description}</p>
          <fieldset className="adm-reset stack" disabled={!editable || busy}>
            {key === 'general' && (
              <>
                <FileInput
                  value={value.logo}
                  label="Upload company logo"
                  accept={imageType}
                  onChange={(logo) => set({ logo })}
                />
                <div className="notice">
                  Indian rupees · DD/MM/YYYY · Indian Standard Time · April to March
                </div>
              </>
            )}
            {key === 'payment' && (
              <>
                <div className="grid2">
                  <div className="adm-box adm-chosen">
                    <CheckCircle2 size={17} />
                    Manual UPI
                  </div>
                  <div className="adm-box muted">
                    <LockKeyhole size={16} />
                    Gateway · Coming soon
                  </div>
                </div>
                {data.demo && (
                  <p className="notice">
                    This is a demo workspace. Do not send money to the displayed account.
                  </p>
                )}
              </>
            )}
            {configForms[key] && (
              <div className="grid2">
                <Fields value={value} set={set} schema={configForms[key]} />
              </div>
            )}
            {key === 'payment' && /^[a-z0-9_.-]+@[a-z0-9.-]+$/i.test(value.upi || '') && (
              <div className="adm-box wrap">
                <QR
                  value={
                    'upi://pay?' +
                    new URLSearchParams({ pa: value.upi, pn: value.holder || 'Creatons', cu: 'INR' })
                  }
                  label="Receiving UPI account"
                />
                <div>
                  <strong>{value.holder}</strong>
                  <div className="muted">{value.upi}</div>
                  <small className="muted">Each bill adds its own amount and reference.</small>
                </div>
              </div>
            )}
            {key === 'renewal' && (
              <>
                <div>
                  <h3>Days before expiry</h3>
                  <p className="small muted">
                    Use zero for the expiry date. Scheduled reminders appear in the portal.
                  </p>
                </div>
                <div className="row wrap">
                  {schedule.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="adm-chip"
                      aria-label={'Remove reminder at ' + n + ' days'}
                      onClick={() => set({ days: schedule.filter((d) => d !== n) })}
                    >
                      {n ? n + ' days' : 'Expiry date'} <X size={13} />
                    </button>
                  ))}
                </div>
                <div className="row wrap">
                  <input
                    type="number"
                    min="0"
                    max="365"
                    aria-label="New reminder in days"
                    placeholder="Days"
                    value={customDay}
                    onChange={(e) => setDay(e.target.value)}
                  />
                  <Button
                    icon={Plus}
                    variant="secondary"
                    onClick={() => {
                      const n = Number(customDay)
                      if (!customDay || !Number.isInteger(n) || n < 0 || n > 365 || schedule.includes(n))
                        return toast('Enter a new reminder between 0 and 365 days.', 'error')
                      set({ days: [...schedule, n].sort((a, b) => b - a) })
                      setDay('')
                    }}
                  >
                    Add reminder
                  </Button>
                </div>
                <Tick checked={value.autoLock} onChange={(autoLock) => set({ autoLock })}>
                  Lock accounts after the {settings.pricing.grace}-day grace period
                </Tick>
                <div>
                  <Button variant="secondary" size="sm" onClick={() => go('packages')}>
                    Manage grace period & pricing <ArrowRight size={15} />
                  </Button>
                </div>
              </>
            )}
            {key === 'referral' && (
              <>
                <Tick checked={value.accumulate} onChange={(accumulate) => set({ accumulate })}>
                  Allow multiple rewards up to the renewal discount limit
                </Tick>
                <Tick checked={value.renewal !== false} onChange={(renewal) => set({ renewal })}>
                  Allow referral discounts on renewal links
                </Tick>
                <div className="notice">
                  Rewards require a verified qualifying payment. A referral discount cannot be combined with
                  another offer on the same link.
                </div>
              </>
            )}
            {key === 'discount' && (
              <p className="notice">
                Administrators can adjust these defaults before generating each link. The offer window begins
                when the link is created.
              </p>
            )}
            {key === 'plans' &&
              value.map((plan, i) => (
                <div key={plan.name} className="adm-box stack">
                  <div className="toolbar">
                    <h3>{plan.name}</h3>
                    <span className="muted small">Creatons share · {num(100 - plan.share)}%</span>
                  </div>
                  <div className="grid3">
                    <Fields
                      value={plan}
                      set={(patch) =>
                        change(value.map((entry, j) => (i === j ? { ...plan, ...patch } : entry)))
                      }
                      schema={[
                        ['capacity', 'Company limit', 'number', { ...mandatory, min: 1 }],
                        ['share', 'Partner share (%)', 'number', { ...rate, ...mandatory }],
                        ['deposit', 'Deposit (₹)', 'number', { ...mandatory, step: '0.01', min: 0.01 }],
                      ]}
                    />
                  </div>
                </div>
              ))}
            {key === 'templates' && (
              <>
                <div className="notice">
                  In-app notifications are available. Email and WhatsApp use your own apps for sharing.
                  Automated email, WhatsApp and SMS delivery are not connected.
                </div>
                <Field label="Message template">
                  <select value={template} onChange={(e) => selectTemplate(e.target.value)}>
                    {Object.keys(templates).map((k) => (
                      <option key={k} value={k}>
                        {k[0].toUpperCase() + k.slice(1)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  label="Message"
                  hint="Use {name} for the recipient’s name. Share secure links separately."
                >
                  <textarea
                    rows={6}
                    required
                    value={value[template]}
                    onChange={(e) => set({ [template]: e.target.value })}
                  />
                </Field>
                <div className="adm-box stack">
                  <strong>Preview</strong>
                  <span>{value[template].replaceAll('{name}', data.user.name)}</span>
                </div>
              </>
            )}
            {key === 'mfa' && (
              <>
                <div className="grid2">
                  <div className={'adm-box ' + (value.enabled ? 'adm-chosen' : '')}>
                    <ShieldCheck size={17} />
                    <span>{value.enabled ? 'MFA Policy Active' : 'MFA Policy Disabled'}</span>
                  </div>
                  <div className={'adm-box ' + (data.user.twoFactor ? 'adm-chosen' : 'muted')}>
                    <Smartphone size={17} />
                    <span>
                      Google Authenticator · {data.user.twoFactor ? 'Enrolled' : 'Not Enrolled'}
                    </span>
                  </div>
                </div>
                <Tick checked={value.enabled} onChange={(enabled) => set({ enabled })}>
                  Enable Multi-Factor Authentication (MFA) on sign-in
                </Tick>
                <Tick
                  checked={value.googleAuthenticator !== false}
                  onChange={(googleAuthenticator) => set({ googleAuthenticator })}
                >
                  Use Google Authenticator (6-digit TOTP code) for Super Admin &amp; administrator logins
                </Tick>
                {value.enabled && !data.user.twoFactor && (
                  <p className="notice">
                    MFA policy is toggled ON. Complete the Google Authenticator setup below so 6-digit
                    verification codes are required when signing in.
                  </p>
                )}
                {!value.enabled && data.user.twoFactor && (
                  <p className="notice">
                    MFA policy is toggled OFF. Saving this disables the Google Authenticator login prompt
                    without deleting your enrolled secret key.
                  </p>
                )}
              </>
            )}
          </fieldset>
          {editable && (
            <div className="row wrap">
              <Button disabled={!dirty} loading={busy} type="submit">
                Save changes
              </Button>
              <Button disabled={!dirty} variant="ghost" onClick={() => change(initial())}>
                Discard
              </Button>
            </div>
          )}
        </form>
      </Card>
      {key === 'mfa' && (
        <Card
          title="Google Authenticator Setup"
          actions={
            <Badge status={data.user.twoFactor ? 'Active' : 'Inactive'}>
              {data.user.twoFactor ? 'Enabled' : 'Disabled'}
            </Badge>
          }
        >
          <AuthenticatorEnrollment />
        </Card>
      )}
      {key === 'agreement' && (
        <Card title="Agreement history">
          <ConfigHistory setting={key} />
        </Card>
      )}
      {confirm && (
        <Confirm
          title={'Save ' + title.toLowerCase() + ' settings?'}
          message={options[key] || 'These settings will be updated across the workspace.'}
          confirmLabel="Save settings"
          onClose={() => ask(false)}
          onConfirm={save}
        />
      )}
    </div>
  )
}
export function SettingsPage() {
  const { route, go } = useApp()
  const tab = configMenu.find((x) => x[0].toLowerCase() === route.tab?.toLowerCase()) || configMenu[0]
  return (
    <Page title="Settings" subtitle="Manage your workspace and business rules.">
      <div className="adm-layout">
        <Card className="adm-nav">
          {configMenu.map(([title, , Icon]) => (
            <button
              key={title}
              aria-pressed={title === tab[0]}
              onClick={() => go('settings', { tab: title })}
            >
              <Icon size={17} />
              {title}
            </button>
          ))}
        </Card>
        <ConfigPanel key={tab[0]} section={tab} />
      </div>
    </Page>
  )
}

const modules = {
  companies: ['Companies', 'view', 'create', 'edit', 'approve', 'export', 'suspend', 'reset', 'price'],
  partners: ['White labels', 'view', 'create', 'edit', 'approve', 'export', 'suspend', 'reset'],
  payments: ['Payments', 'view', 'create', 'edit', 'approve', 'export', 'price'],
  revenue: ['Revenue', 'view', 'export'],
  compliance: ['Compliance', 'view', 'create', 'edit', 'approve', 'export'],
  wallets: ['Wallets', 'view', 'approve', 'settle', 'refund', 'export'],
  settings: ['Configuration', 'view', 'create', 'edit', 'price'],
}
const presets = {
  'Finance Admin': {
    companies: ['view'],
    partners: ['view'],
    payments: ['view', 'create', 'edit', 'approve', 'export'],
    revenue: ['view', 'export'],
    wallets: ['view', 'settle', 'approve', 'export'],
  },
  'Sales Admin': { companies: ['view', 'create', 'edit'], partners: ['view'], payments: ['view', 'create'] },
  'Partner Manager': {
    partners: ['view', 'create', 'edit', 'export', 'suspend', 'reset'],
    companies: ['view', 'create', 'edit'],
    wallets: ['view'],
    payments: ['view', 'create'],
  },
  'Compliance Admin': { companies: ['view'], compliance: ['view', 'create', 'edit', 'approve', 'export'] },
  'Support Admin': {
    companies: ['view', 'edit', 'reset'],
    partners: ['view'],
    payments: ['view'],
    compliance: ['view'],
  },
  Viewer: {
    companies: ['view'],
    partners: ['view'],
    revenue: ['view'],
    payments: ['view'],
    compliance: ['view'],
  },
  'Custom Role': {},
}
const basicRights = ['view', 'create', 'edit', 'approve', 'export']
const sensitive = {
  refund: 'Process refunds',
  settle: 'Process settlements',
  reset: 'Reset passwords',
  suspend: 'Restrict access',
  price: 'Change pricing',
}

function PermissionMatrix({ permissions, onChange }) {
  function checkbox(area, key) {
    const assigned = permissions[area] || []
    const checked = assigned.includes(key)
    const change = (add) => {
      const next = new Set(assigned)
      if (add) {
        next.add('view')
        if (key === 'price' || key === 'suspend') next.add('edit')
        next.add(key)
      } else {
        next.delete(key)
        if (key === 'view') next.clear()
        if (key === 'edit') {
          next.delete('price')
          next.delete('suspend')
        }
      }
      onChange({ ...permissions, [area]: [...next] })
    }
    return (
      <input
        type="checkbox"
        aria-label={modules[area][0] + ' ' + key}
        checked={checked}
        onChange={(e) => change(e.target.checked)}
      />
    )
  }
  return (
    <>
      <div className="table-wrap">
        <table className="adm-matrix">
          <thead>
            <tr>
              <th>Module</th>
              {basicRights.map((r) => (
                <th key={r}>{r}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(modules).map(([key, [label, ...rights]]) => (
              <tr key={key}>
                <td>{label}</td>
                {basicRights.map((r) => (
                  <td key={r}>{rights.includes(r) ? checkbox(key, r) : '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Additional permissions</h3>
      <div className="grid2">
        {Object.entries(modules).flatMap(([key, [label, ...rights]]) =>
          rights
            .filter((r) => sensitive[r])
            .map((r) => (
              <label className="adm-check" key={key + r}>
                {checkbox(key, r)}
                {label} · {sensitive[r]}
              </label>
            )),
        )}
      </div>
    </>
  )
}
function AdminEditor({ initial, close }) {
  const { data, act, toast } = useApp()
  const [record, change] = useState(initial)
  const [confirm, ask] = useState(false)
  const set = (p) => change({ ...record, ...p })
  async function save() {
    try {
      await act('save', { entity: 'admins', record })
      toast(record.id ? 'Access updated' : 'Sub-admin created. Use “Set up access” to issue a secure link.')
      close()
    } catch {
      ask(false)
    }
  }
  return (
    <Drawer
      title={record.id ? 'Edit sub-admin' : 'Create sub-admin'}
      subtitle="Assign a role and review individual permissions."
      width={710}
      onClose={close}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button form="adm-editor" type="submit">
            Review access
          </Button>
        </>
      }
    >
      <form
        className="stack"
        id="adm-editor"
        onSubmit={(e) => {
          e.preventDefault()
          ask(true)
        }}
      >
        <h3>Employee details</h3>
        <div className="grid2">
          <Fields
            value={record}
            set={set}
            schema={[
              ['name', 'Employee name', 'text', mandatory],
              ['employeeId', 'Employee ID'],
              ['email', 'Email address', 'email', mandatory],
              [
                'mobile',
                'Mobile number',
                'tel',
                { pattern: '[0-9]{10}', maxLength: 10, title: 'Enter a 10-digit number' },
              ],
              ['department', 'Department'],
              ['designation', 'Designation'],
              ['manager', 'Reporting manager'],
            ]}
          />
          <FileInput
            label="Profile picture"
            value={record.picture}
            accept={imageType}
            onChange={(picture) => set({ picture })}
          />
        </div>
        <div className="divider" />
        <h3>Account access</h3>
        <div className="grid2">
          <Field label="Role">
            <select
              value={record.role}
              onChange={(e) => set({ role: e.target.value, permissions: presets[e.target.value] })}
            >
              {Object.keys(presets).map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </Field>
          <Fields
            value={record}
            set={set}
            schema={[
              ['status', 'Account status', ['Active', 'Inactive']],
              ['expiry', 'Access expiry', 'date'],
              ['region', 'Assigned region', 'text', { placeholder: 'State, district or city' }],
            ]}
          />
          <Field className="adm-full" label="Assigned partner">
            <select value={record.partnerId || ''} onChange={(e) => set({ partnerId: e.target.value })}>
              <option value="">All partners</option>
              {data.partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.id}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <p className="notice">
          Leave region and partner blank for access across all locations. Selecting a role loads its default
          permissions.
        </p>
        <PermissionMatrix
          permissions={record.permissions || {}}
          onChange={(permissions) => set({ permissions })}
        />
      </form>
      {confirm && (
        <Confirm
          title={record.id ? 'Update account access?' : 'Create this account?'}
          message={record.name + ' · ' + record.role + ' · ' + record.email}
          onClose={() => ask(false)}
          onConfirm={save}
          confirmLabel={record.id ? 'Update access' : 'Create account'}
        >
          <p>
            {Object.entries(record.permissions || {})
              .filter(([, r]) => r.includes('view'))
              .map(([k]) => modules[k]?.[0] || k)
              .join(', ') || 'No modules selected'}
          </p>
          {initial.email && record.email !== initial.email && (
            <p className="error">
              Changing the login email revokes all sessions and removes the existing password and
              authenticator. A new setup link will be required.
            </p>
          )}
          <p className="muted small">Permissions take effect immediately.</p>
        </Confirm>
      )}
    </Drawer>
  )
}

export function Admins() {
  const { data, route, act, go, open, toast } = useApp()
  const root = data.user.role === 'Super Admin'
  const fresh = { role: 'Viewer', status: 'Active', permissions: presets.Viewer }
  const [editing, edit] = useState(route.add === '1' && root ? fresh : null)
  const [q, setQuery] = useState('')
  const [action, choose] = useState(null)
  const [history, select] = useState(null)
  const [tab, setTab] = useState('All')
  const close = () => {
    edit(null)
    if (route.add === '1') go('admins')
  }
  const staff = data.admins.filter(
    (a) =>
      [a.id, a.name, a.role, a.email, a.employeeId].join(' ').toLowerCase().includes(q.toLowerCase()) &&
      (tab === 'All' || a.status === tab),
  )
  const logs = history
    ? data.logs.filter(
        (l) =>
          l.adminId === history.id ||
          l.message?.includes(history.email) ||
          l.message?.includes(history.name + ' · '),
      )
    : []
  const change = async () => {
    if (action.type === 'Revoke sessions') await act('revoke', { id: action.admin.id })
    else
      await act('save', {
        entity: 'admins',
        record: { id: action.admin.id, status: action.admin.status === 'Active' ? 'Inactive' : 'Active' },
      })
    toast(action.type === 'Revoke sessions' ? 'Sessions revoked' : 'Account status updated')
    choose(null)
  }
  return (
    <Page
      title="Sub-admins"
      subtitle="Manage staff access, permissions and account security."
      actions={
        root && (
          <Button icon={UserPlus} onClick={() => edit(fresh)}>
            Create sub-admin
          </Button>
        )
      }
    >
      <Card>
        <div className="toolbar">
          <Tabs value={tab} onChange={setTab} items={['All', 'Active', 'Inactive']} />
          <Search value={q} onChange={setQuery} placeholder="Find staff or roles" />
        </div>
        {staff.length ? (
          <div className="adm-gap table-wrap">
            <table className="adm-team">
              <thead>
                <tr>
                  {['Administrator', 'Role', 'Security', 'Status', 'Access expiry', 'Actions'].map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {staff.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="row">
                        <Avatar name={a.name} src={a.picture?.url} />
                        <div>
                          <strong>{a.name}</strong>
                          <div className="muted small">{a.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{a.role}</td>
                    <td>
                      {a.twoFactor ? (
                        <span className="green">2FA enabled</span>
                      ) : (
                        <span className="muted">2FA off</span>
                      )}
                    </td>
                    <td>
                      <Badge status={a.status} />
                    </td>
                    <td>{a.expiry ? date(a.expiry) : 'No expiry'}</td>
                    <td>
                      <div className="row">
                        {a.role === 'Super Admin' ? (
                          <Button variant="secondary" size="sm" onClick={() => open('profile')}>
                            My profile
                          </Button>
                        ) : (
                          root && (
                            <>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => open('reset', { id: a.id, name: a.name })}
                                disabled={a.status === 'Inactive' || (a.expiry && a.expiry < today())}
                              >
                                {a.lastLogin ? 'Reset password' : 'Set up access'}
                              </Button>
                              <IconBtn label="Edit permissions" icon={Pencil} onClick={() => edit(a)} />
                              <IconBtn
                                label={a.status === 'Active' ? 'Deactivate account' : 'Activate account'}
                                icon={Power}
                                onClick={() =>
                                  choose({
                                    type: a.status === 'Active' ? 'Deactivate' : 'Activate',
                                    admin: a,
                                  })
                                }
                              />
                              <IconBtn
                                label="Revoke sessions"
                                icon={LogOut}
                                onClick={() => choose({ type: 'Revoke sessions', admin: a })}
                              />
                            </>
                          )
                        )}
                        <IconBtn
                          label="View login & activity history"
                          icon={History}
                          onClick={() => select(a)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No matching administrators" />
        )}
      </Card>
      <Card title="Account security">
        <p className="muted">
          Use a single-use link for password setup. Each administrator can enable an authenticator app from
          Profile & security. Only the Super Admin can grant staff access.
        </p>
      </Card>
      {editing && <AdminEditor initial={editing} close={close} />}
      {action && (
        <Confirm
          title={action.type + ' · ' + action.admin.name + '?'}
          danger={action.type !== 'Activate'}
          message={
            action.type === 'Revoke sessions'
              ? 'All active sessions and unused password links for this account will be revoked.'
              : action.type === 'Deactivate'
                ? 'This person will be signed out and prevented from accessing the portal.'
                : 'Access will be restored with the assigned permissions.'
          }
          onClose={() => choose(null)}
          onConfirm={change}
        />
      )}
      {history && (
        <Drawer title="Login & activity history" subtitle={history.name} onClose={() => select(null)}>
          <p className="notice">
            Last sign-in ·{' '}
            {history.lastLogin
              ? date(history.lastLogin) + ' ' + time(history.lastLogin)
              : 'No recorded sign-in'}
          </p>
          {logs.length ? (
            logs.map((l) => (
              <div className="adm-line" key={l.id}>
                <div className="toolbar">
                  <strong>{l.title}</strong>
                  <small>
                    {date(l.createdAt)} · {time(l.createdAt)}
                  </small>
                </div>
                <p className="muted">{l.message}</p>
              </div>
            ))
          ) : (
            <Empty title="No activity yet" />
          )}
        </Drawer>
      )}
    </Page>
  )
}

function AuthenticatorEnrollment({ compact = false }) {
  const { data, act, toast } = useApp()
  const user = data.user
  const [enrollment, setEnrollment] = useState(null)
  const [code, enter] = useState('')
  const [busy, wait] = useState(false)
  const [error, setError] = useState('')

  const invoke = async (fn) => {
    if (busy) return
    wait(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(e.message)
    } finally {
      wait(false)
    }
  }
  function start() {
    if (user.twoFactor) return setEnrollment({ disable: true })
    invoke(async () => setEnrollment(await act('enroll2fa', {}, false)))
  }
  function finish(e) {
    e.preventDefault()
    invoke(async () => {
      await act(enrollment.disable ? 'disable2fa' : 'confirm2fa', { code })
      toast(
        enrollment.disable
          ? 'Google Authenticator disabled'
          : 'Google Authenticator enabled for login',
      )
      enter('')
      setEnrollment(null)
    })
  }
  const copySecret = async () => {
    if (!enrollment?.secret) return
    try {
      await navigator.clipboard.writeText(enrollment.secret)
      toast('Setup key copied')
    } catch {
      toast('Copy the setup key manually from the box', 'error')
    }
  }

  return (
    <div className="stack">
      <div className="toolbar">
        <div className="row">
          <Smartphone size={17} />
          <strong>
            {compact ? 'Two-factor authentication' : 'Google Authenticator (TOTP)'}
          </strong>
        </div>
        {!enrollment && (
          <Button
            variant={user.twoFactor ? 'secondary' : 'primary'}
            size="sm"
            onClick={start}
            disabled={busy}
          >
            {user.twoFactor
              ? compact
                ? 'Disable 2FA'
                : 'Disable Google Authenticator'
              : compact
                ? 'Enable 2FA'
                : 'Enable Google Authenticator'}
          </Button>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {enrollment ? (
        <form className="stack" onSubmit={finish}>
          {!enrollment.disable && (
            <>
              <p className="muted">
                Open <strong>Google Authenticator</strong> on your phone, scan this QR code, or enter the
                setup key manually.
              </p>
              <QR value={enrollment.uri} label="Authenticator setup" />
              <div className="row wrap">
                <code className="notice">{enrollment.secret}</code>
                <Button variant="secondary" size="sm" icon={Copy} onClick={copySecret}>
                  Copy key
                </Button>
              </div>
            </>
          )}
          <Field label="Six-digit Google Authenticator code">
            <input
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              autoComplete="one-time-code"
              placeholder="123456"
              required
              value={code}
              onChange={(e) => enter(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </Field>
          <div className="row wrap">
            <Button type="submit" loading={busy} variant={enrollment.disable ? 'danger' : 'primary'}>
              {enrollment.disable ? 'Confirm removal' : 'Verify & enable'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setEnrollment(null)
                setError('')
                enter('')
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <p className="muted">
          {user.twoFactor
            ? 'Google Authenticator is linked to this account and protects your sign-in.'
            : 'Use Google Authenticator to protect Super Admin sign-in with rotating 6-digit verification codes.'}
        </p>
      )}
    </div>
  )
}

export function Profile() {
  const { data, act, open, close, toast } = useApp()
  const user = data.user
  const [draft, change] = useState({ name: user.name, mobile: user.mobile, picture: user.picture })
  const [busy, wait] = useState(false)
  const [error, setError] = useState('')
  const root = user.role === 'Super Admin'
  const invoke = async (fn) => {
    if (busy) return
    wait(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <Modal title="Profile & security" onClose={close}>
      <div className="stack">
        <div className="row">
          <Avatar
            name={user.name}
            size={50}
            src={user.picture?.url || (data.demo && root && '/avatar.jpg')}
          />
          <div>
            <h3>{user.name}</h3>
            <div className="muted">{user.email}</div>
            <small>{user.role}</small>
          </div>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {root && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              invoke(async () => {
                await act('save', { entity: 'admins', record: { id: user.id, ...draft } })
                toast('Profile saved')
              })
            }}
          >
            <div className="grid2">
              <Fields
                value={draft}
                set={(p) => change({ ...draft, ...p })}
                schema={[
                  ['name', 'Display name', 'text', mandatory],
                  ['mobile', 'Mobile number', 'tel', { pattern: '[0-9]{10}', maxLength: 10 }],
                ]}
              />
            </div>
            <FileInput
              label="Profile picture"
              accept={imageType}
              value={draft.picture}
              onChange={(picture) => change({ ...draft, picture })}
            />
            <div>
              <Button size="sm" loading={busy} type="submit">
                Save profile
              </Button>
            </div>
          </form>
        )}
        <div className="divider" />
        <div className="toolbar">
          <div className="row">
            <KeyRound size={17} />
            <strong>Password</strong>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => open('reset', { id: user.id, name: user.name })}
          >
            Create or reset password
          </Button>
        </div>
        <AuthenticatorEnrollment compact />
      </div>
    </Modal>
  )
}
