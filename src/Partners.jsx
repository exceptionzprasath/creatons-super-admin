import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  CircleCheck,
  CirclePause,
  CirclePlay,
  Download,
  FileText,
  HandCoins,
  IndianRupee,
  KeyRound,
  Landmark,
  Mail,
  Network,
  Pencil,
  Plus,
  Scale,
  ShieldCheck,
  ShieldX,
  Wallet,
  X,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import './partners.css'

const restrictions = [
  ['registrations', 'Stop new company registrations'],
  ['portal', 'Restrict partner portal access'],
  ['settlements', 'Pause settlement processing'],
  ['packages', 'Restrict package changes'],
]
const acceptance = [
  'I have read and understood the partnership terms.',
  'I agree to the revenue-sharing structure.',
  'I agree to the refundable deposit conditions.',
  'I accept the Creatons White-Label Partnership Agreement.',
]
const sum = (rows, key) => rows.reduce((total, row) => total + Number(row[key] || 0), 0)
const ratio = (a, b) => (b ? Math.round((1000 * a) / b) / 10 + '%' : '—')
const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
const colors = ['#932859', '#168670', '#bf8327', '#5365aa', '#9a5ac0', '#327f9c']
const stamp = (date) =>
  date
    ? new Date(date).toLocaleString('en-GB', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'short',
        timeStyle: 'short',
      }) + ' IST'
    : '—'
const monthKey = (date) =>
  date &&
  new Date(date).toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'Asia/Kolkata' })

function downloadText(name, content) {
  const file = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: file, download: name + '.txt' })
  a.click()
  setTimeout(() => URL.revokeObjectURL(file), 5000)
}

const businessFields = [
  ['name', 'Company name', 'text', true],
  ['tradeName', 'Trade name'],
  ['contact', 'Contact person', 'text', true],
  ['designation', 'Designation'],
  ['email', 'Official email', 'email', true],
  ['mobile', 'Mobile number', 'tel', true],
  ['whatsapp', 'WhatsApp number', 'tel'],
  ['website', 'Website', 'url'],
  ['gst', 'GST number', 'text', false, '[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]'],
  ['pan', 'PAN number', 'text', false, '[A-Z]{5}[0-9]{4}[A-Z]'],
  ['address', 'Business address'],
  ['pin', 'PIN code', 'text', false, '[1-9][0-9]{5}'],
  ['district', 'District'],
  ['state', 'State'],
  ['bank', 'Bank name'],
  ['accountName', 'Account holder'],
  ['accountNumber', 'Account number', 'text', false, '[0-9]{6,20}'],
  ['ifsc', 'IFSC', 'text', false, '[A-Z]{4}0[A-Z0-9]{6}'],
  ['upi', 'Settlement UPI ID', 'text', false, '[a-zA-Z0-9.\\-_]+@[a-zA-Z0-9.\\-]+'],
]
const brandingFields = [
  ['brand', 'Brand name'],
  ['heading', 'Login page title'],
  ['primary', 'Primary colour', 'color'],
  ['secondary', 'Secondary colour', 'color'],
  ['supportEmail', 'Support email', 'email'],
  ['supportPhone', 'Support mobile', 'tel'],
  ['subdomain', 'Subdomain', 'text', false, '[a-z0-9\\-]{1,63}'],
  ['domain', 'Custom domain'],
  ['mailBrand', 'Email signature'],
  ['invoiceBrand', 'Invoice footer'],
]

import {
  useApp,
  money,
  num,
  date,
  today,
  exportRows,
  Page,
  Card,
  Button,
  Badge,
  Modal,
  Field,
  Empty,
  Tabs,
  FileInput,
  Search,
  Stats,
  Pager,
  Avatar,
} from './ui'

export const partnerTerms = `The partnership runs for 12 months from activation. Both parties must agree to renew it. Any changes to pricing or revenue sharing require authorisation.

Revenue is shared on verified eligible collections at the agreed percentages. Creatons reconciles adjustments before approving transfers on the agreed settlement schedule. The refundable deposit is held separately from earnings.

On termination, the partner may request their deposit back. Creatons reviews obligations and outstanding claims, confirms the eligible amount and records the refund to the verified settlement account.

Customers retain ownership of their records. The partner may use approved branding to provide the contracted service and is responsible for first-line customer support. Creatons provides platform support.

Both parties must keep customer and commercial data confidential. A breach may result in restricted access, suspension or termination. On termination, the partner must stop using Creatons branding and return or delete customer data as required by law.`

const shareLabels = {
  Onboarding: 'Onboarding',
  Subscription: 'Subscriptions',
  Renewal: 'Renewals',
  Extra: 'Additional employees',
  Other: 'Custom services',
}
const schedules = ['Manual', 'Weekly', 'Monthly', 'Custom']
const waiting = (tx) => ['Pending', 'Approved'].includes(tx.status)
const held = (p) =>
  p.status === 'Suspended' || (p.status === 'Hold' && p.restrictions?.includes('settlements'))
const belongsTo = (partner, payment, ids) =>
  payment.type !== 'Deposit' &&
  (payment.partnerId ? payment.partnerId === partner.id : ids.has(payment.companyId))

function reportFor(p, data) {
  const companies = data.companies.filter((c) => c.partnerId === p.id)
  const ids = new Set(companies.map((c) => c.id))
  const payments = data.payments.filter((x) => belongsTo(p, x, ids))
  const verified = payments.filter((x) => x.status === 'Verified')
  const renewals = payments.filter((x) => x.type === 'Renewal' && !['Unbilled', 'Waived'].includes(x.status))
  const ledger = data.transactions.filter((x) => x.partnerId === p.id)
  const amount = (type, predicate = (tx) => tx.status === 'Completed') =>
    sum(
      ledger.filter((tx) => tx.type === type && predicate(tx)),
      'amount',
    )
  const collected = sum(verified, 'amount')
  const outstanding = sum(
    payments.filter((x) => !['Verified', 'Unbilled', 'Waived'].includes(x.status)),
    'expected',
  )
  const earnings = amount('Earning')
  const refunds = amount('Refund')
  const pendingRefunds = amount('Refund', waiting)
  const deposits = amount('Deposit') - refunds
  const settled = amount('Settlement')
  const pending = amount('Settlement', waiting)
  const balance = Math.max(0, earnings - settled - pending)
  return {
    ...p,
    companies,
    payments,
    verified,
    ledger,
    collected,
    outstanding,
    partner: sum(verified, 'partnerShare'),
    creatons: sum(verified, 'creatonsShare'),
    earnings,
    deposits,
    settled,
    refunds,
    pending,
    pendingRefunds,
    available: held(p) ? 0 : balance,
    held: held(p) ? balance : 0,
    efficiency: ratio(collected, collected + outstanding),
    renewalRate: ratio(renewals.filter((x) => x.status === 'Verified').length, renewals.length),
  }
}

function useReports() {
  const { data } = useApp()
  return useMemo(() => data.partners.map((p) => reportFor(p, data)), [data])
}

function PartnerName({ p, onClick }) {
  return (
    <div className="row pw-name">
      <Avatar name={p.name} src={p.logo?.url} />
      <div>
        <button className="pw-text-button strong" onClick={onClick}>
          {p.name}
        </button>
        <div className="small muted">{p.id}</div>
      </div>
    </div>
  )
}
function Capacity({ p }) {
  return (
    <div className="pw-capacity">
      <span className="strong">{num(p.companies.length)}</span>{' '}
      <span className="muted">/ {num(p.capacity)}</span>
      <progress max={p.capacity || 1} value={p.companies.length} aria-label="Company capacity" />
    </div>
  )
}
function Share({ p }) {
  return (
    <div>
      <span className="strong">{p.share}%</span>{' '}
      <span className="small muted">/ {+(100 - p.share).toFixed(2)}%</span>
      <div className="pw-share-track">
        <div style={{ width: p.share + '%' }} />
      </div>
    </div>
  )
}

function Directory({ reports, wallets = false }) {
  const { can, route, go } = useApp()
  const [query, setQuery] = useState(route.q || '')
  const [status, setStatus] = useState(route.status || '')
  const [plan, setPlan] = useState('')
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState('Newest')
  const view = wallets ? 'wallets' : 'partners'
  const filter = (set, value) => {
    set(value)
    setPage(1)
  }
  const inspect = (id) => go(view, { id })
  const filtered = reports.filter(
    (p) =>
      (!status || p.status === status) &&
      (!plan || p.plan === plan) &&
      [p.name, p.id, p.contact, p.brand, p.mobile, p.email, p.pin]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  if (sort === 'Name') filtered.sort((a, b) => a.name.localeCompare(b.name))
  if (sort === 'Highest balance') filtered.sort((a, b) => b.available - a.available)
  if (sort === 'Most collected') filtered.sort((a, b) => b.collected - a.collected)
  if (sort === 'Most companies') filtered.sort((a, b) => b.companies.length - a.companies.length)
  const cash = (key) => money(sum(filtered, key))
  const byStatus = (label, icon) => ({
    label: label === 'Hold' ? 'On hold' : label,
    icon,
    value: reports.filter((p) => p.status === label).length,
    onClick: () => filter(setStatus, label),
  })
  const walletItems = [
    { label: 'Refundable deposits', icon: Landmark, value: cash('deposits') },
    { label: 'Available balance', icon: Wallet, value: cash('available') },
    { label: 'Pending settlements', icon: CalendarDays, value: cash('pending') },
    { label: 'Completed settlements', icon: CircleCheck, value: cash('settled') },
  ]
  const partnerItems = [
    {
      label: 'All partners',
      icon: Network,
      value: num(reports.length),
      onClick: () => filter(setStatus, ''),
    },
    byStatus('Active', CircleCheck),
    byStatus('Hold', CirclePause),
    byStatus('Suspended', ShieldX),
    byStatus('Pending', CalendarDays),
  ]
  const cols = wallets
    ? ['Partner', 'Deposit held', 'Total earnings', 'Available', 'Pending', 'Settled', 'Status']
    : ['Partner', 'Plan', 'Companies', 'Collected', 'Partner share', 'Creatons share', 'Status']
  const exportData = () =>
    exportRows(
      view,
      filtered.map((p) =>
        Object.fromEntries([
          ['ID', p.id],
          ...cols.map((col, i) => [
            col,
            (wallets
              ? [p.name, p.deposits, p.earnings, p.available, p.pending, p.settled, p.status]
              : [p.name, p.plan, p.companies.length, p.collected, p.partner, p.creatons, p.status])[i],
          ]),
        ]),
      ),
      'xlsx',
    )
  const drafts = useApp().data.drafts.filter((x) => x.kind === 'Partner')
  return (
    <Page
      title={wallets ? 'Partner wallets' : 'White-label partners'}
      subtitle={
        wallets
          ? 'Review earnings, deposits and transfers for each partner.'
          : 'Manage partner accounts, capacity and revenue sharing.'
      }
      actions={
        <>
          {!wallets && (
            <Button
              variant="secondary"
              icon={Scale}
              disabled={reports.length < 2}
              onClick={() => go(view, { compare: 1 })}
            >
              Compare partners
            </Button>
          )}
          {!wallets && can('partners', 'create') && (
            <Button icon={Plus} onClick={() => go(view, { add: 1 })}>
              Add partner
            </Button>
          )}
          {wallets && can('partners', 'view') && (
            <Button variant="secondary" icon={Network} onClick={() => go('partners')}>
              View partners
            </Button>
          )}
        </>
      }
    >
      <div className={wallets ? 'pw-wallet-stats' : 'pw-partner-stats'}>
        <Stats items={wallets ? walletItems : partnerItems} />
      </div>
      {!wallets &&
        can('partners', 'create') &&
        drafts.map((draft) => (
          <div className="notice between wrap" key={draft.id}>
            <span>
              Unfinished registration · <b>{draft.data.name || 'New partner'}</b>
            </span>
            <Button size="sm" variant="secondary" onClick={() => go(view, { add: 1, draft: draft.id })}>
              Resume draft
            </Button>
          </div>
        ))}
      <Card
        title={wallets ? 'Wallet balances' : 'Partner directory'}
        actions={
          can(view, 'export') && (
            <Button
              icon={Download}
              size="sm"
              variant="secondary"
              onClick={exportData}
              disabled={!filtered.length}
            >
              Export Excel
            </Button>
          )
        }
      >
        <div className="stack">
          <div className="toolbar pw-filters">
            <Search
              placeholder="Search by partner or ID"
              value={query}
              onChange={(v) => filter(setQuery, v)}
            />
            <div className="row wrap">
              <select
                aria-label="Partner status"
                value={status}
                onChange={(e) => filter(setStatus, e.target.value)}
              >
                <option value="">All statuses</option>
                {['Active', 'Hold', 'Suspended', 'Pending'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select
                aria-label="Partner plan"
                value={plan}
                onChange={(e) => filter(setPlan, e.target.value)}
              >
                <option value="">All plans</option>
                {Array.from(new Set(reports.map((x) => x.plan))).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select
                aria-label="Sort partners"
                value={sort}
                onChange={(e) => filter(setSort, e.target.value)}
              >
                {[
                  'Newest',
                  'Name',
                  ...(wallets ? ['Highest balance'] : ['Most collected', 'Most companies']),
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          {!wallets && filtered.length > 0 && (
            <div className="pw-totals">
              <span>
                <Building2 size={16} />
                {num(filtered.reduce((t, p) => t + p.companies.length, 0))} companies
              </span>
              <span>
                Partner earnings <b>{cash('partner')}</b>
              </span>
              <span>
                Creatons earnings <b>{cash('creatons')}</b>
              </span>
              <span>
                Deposits <b>{cash('deposits')}</b>
              </span>
            </div>
          )}
          {filtered.length ? (
            <>
              <div className="table-wrap">
                <table className="pw-table pw-directory">
                  <thead>
                    <tr>
                      {cols.map((c) => (
                        <th key={c}>{c}</th>
                      ))}
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.slice((page - 1) * 10, page * 10).map((p) => (
                      <tr key={p.id} className="clickable" onClick={() => inspect(p.id)}>
                        <td>
                          <PartnerName
                            p={p}
                            onClick={(e) => {
                              e.stopPropagation()
                              inspect(p.id)
                            }}
                          />
                          <span className="pw-mobile-status">
                            <Badge status={p.status} />
                          </span>
                        </td>
                        {wallets ? (
                          <>
                            <td>{money(p.deposits)}</td>
                            <td>{money(p.earnings)}</td>
                            <td className="strong">{money(p.available)}</td>
                            <td>{money(p.pending)}</td>
                            <td>{money(p.settled)}</td>
                          </>
                        ) : (
                          <>
                            <td>{p.plan}</td>
                            <td>
                              <Capacity p={p} />
                            </td>
                            <td className="strong">{money(p.collected)}</td>
                            <td>{money(p.partner)}</td>
                            <td>{money(p.creatons)}</td>
                          </>
                        )}
                        <td>
                          <Badge status={p.status} />
                        </td>
                        <td>
                          <ChevronRight className="muted" size={16} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={page} size={10} total={filtered.length} onChange={setPage} />
            </>
          ) : (
            <Empty title="No matching partners" text="Try another name, ID or filter." />
          )}
        </div>
      </Card>
      {wallets && <TransactionList reports={filtered} requests />}
    </Page>
  )
}

export function Partners() {
  const { route, can, go } = useApp()
  const reports = useReports()
  if (route.add && can('partners', 'create')) return <PartnerWizard key={route.draft || 'new'} />
  if (route.compare) return <Compare reports={reports} />
  const p = reports.find((p) => p.id === route.id)
  if (p) return <PartnerProfile key={p.id} p={p} />
  if (route.id)
    return (
      <Empty
        title="Partner unavailable"
        action={<Button onClick={() => go('partners')}>Back to partners</Button>}
      />
    )
  return <Directory key={[route.q, route.status].join(':')} reports={reports} />
}

export function Wallets() {
  const { route } = useApp()
  const reports = useReports()
  const p = reports.find((p) => p.id === route.id)
  if (p) return <PartnerProfile key={p.id} p={p} wallets />
  return <Directory key={[route.q, route.status].join(':')} reports={reports} wallets />
}

function FormFields({ fields, value, update }) {
  const upper = ['pan', 'gst', 'ifsc']
  return (
    <div className="grid2">
      {fields.map(([name, label, type = 'text', required, pattern]) => (
        <Field key={name} label={label} required={required}>
          <input
            name={name}
            type={type}
            value={value[name] || ''}
            required={required}
            autoComplete="off"
            pattern={
              type === 'tel' ? '(?:\\+91[ ]?)?[6-9][0-9]{9}' : pattern || (required ? '.*\\S.*' : undefined)
            }
            title={
              type === 'tel'
                ? 'Enter a 10-digit Indian mobile number'
                : pattern
                  ? 'Enter a valid ' + label
                  : undefined
            }
            onChange={(e) =>
              update({ [name]: upper.includes(name) ? e.target.value.toUpperCase() : e.target.value })
            }
          />
        </Field>
      ))}
    </div>
  )
}

function BusinessForm({ value, update }) {
  return (
    <div className="stack">
      <FormFields fields={businessFields.slice(0, 8)} value={value} update={update} />
      <details
        className="pw-details"
        onInvalidCapture={(e) => {
          e.currentTarget.open = true
        }}
      >
        <summary>Registration &amp; address</summary>
        <div className="stack">
          <FormFields fields={businessFields.slice(8, 14)} value={value} update={update} />
          <FileInput
            label="GST certificate"
            value={value.gstFile}
            onChange={(gstFile) => update({ gstFile })}
          />
        </div>
      </details>
      <details
        className="pw-details"
        onInvalidCapture={(e) => {
          e.currentTarget.open = true
        }}
      >
        <summary>Settlement account</summary>
        <FormFields fields={businessFields.slice(14)} value={value} update={update} />
      </details>
    </div>
  )
}

function BrandForm({ value, update }) {
  return (
    <div className="pw-brand">
      <div className="stack">
        <FormFields fields={brandingFields.slice(0, 6)} value={value} update={update} />
        <FileInput
          label="Company logo"
          accept="image/png,image/jpeg"
          value={value.logo}
          onChange={(logo) => update({ logo })}
        />
        <details
          className="pw-details"
          onInvalidCapture={(e) => {
            e.currentTarget.open = true
          }}
        >
          <summary>Domain, favicon &amp; templates</summary>
          <div className="stack">
            <FormFields fields={brandingFields.slice(6)} value={value} update={update} />
            <FileInput
              label="Favicon"
              accept="image/png,image/jpeg"
              value={value.favicon}
              onChange={(favicon) => update({ favicon })}
            />
            <span className="muted small">Domain mapping requires separate DNS configuration.</span>
          </div>
        </details>
      </div>
      <div className="pw-preview">
        <span className="small muted strong">Login page preview</span>
        <div
          className="pw-login"
          style={{ '--brand': value.primary || '#500D2D', '--secondary': value.secondary || '#D8AD52' }}
        >
          <div className="pw-preview-mark">
            {value.logo?.url ? (
              <img alt="Partner logo" src={value.logo.url} />
            ) : (
              initials(value.brand || value.name)
            )}
          </div>
          <div className="strong">{value.brand || value.name}</div>
          <div className="small">{value.heading || 'Sign in to your HR portal'}</div>
          <span className="pw-preview-field">Email address</span>
          <span className="pw-preview-field">Password</span>
          <span className="pw-preview-button">Sign in</span>
          <div className="small">{value.supportEmail || value.email}</div>
        </div>
      </div>
    </div>
  )
}

const choosePlan = (plan) => ({
  plan: plan.name,
  capacity: plan.capacity,
  share: plan.share,
  deposit: plan.deposit,
  shares: {},
})
function PlanForm({ value, update, existing }) {
  const { data } = useApp()
  const plans = data.settings.plans
  return (
    <div className="stack">
      <div className="pw-plans">
        {plans.map((plan, i) => {
          const selected = plan.name === value.plan
          const PlanIcon = [Building2, Network, Landmark][i] || Network
          return (
            <button
              key={plan.name}
              type="button"
              className={'pw-plan ' + (selected ? 'pw-selected' : '')}
              aria-pressed={selected}
              onClick={() => update({ ...choosePlan(plan), ...(existing && { deposit: existing.deposit }) })}
            >
              <div className="between">
                <PlanIcon size={21} />
                {selected && <CircleCheck size={19} />}
              </div>
              <span className="pw-plan-name">{plan.name}</span>
              <span className="muted small">Up to {num(plan.capacity)} companies</span>
              <Share p={plan} />
              <span className="small muted">Partner / Creatons</span>
              <div className="pw-plan-deposit">
                {money(plan.deposit)} <span className="muted small">deposit</span>
              </div>
            </button>
          )
        })}
      </div>
      <div className="grid3">
        <Field label="Company capacity" required>
          <input
            type="number"
            step="1"
            min={Math.max(1, existing?.companies.length || 0)}
            required
            value={value.capacity ?? ''}
            onChange={(e) => update({ capacity: e.target.value === '' ? '' : Number(e.target.value) })}
          />
        </Field>
        <Field label="Partner share (%)" required>
          <input
            type="number"
            step=".01"
            min="0"
            max="100"
            required
            value={value.share ?? ''}
            onChange={(e) => update({ share: e.target.value === '' ? '' : Number(e.target.value) })}
          />
        </Field>
        <Field label="Refundable deposit (₹)" required>
          <input
            type="number"
            step=".01"
            min="1"
            required
            disabled={!!existing}
            value={value.deposit ?? ''}
            onChange={(e) => update({ deposit: e.target.value === '' ? '' : Number(e.target.value) })}
          />
        </Field>
      </div>
      <div className="notice">
        <b>For a verified payment of ₹10,000</b>
        <div className="pw-example">
          <span>
            Partner <b>{money(100 * value.share)}</b> ({Number(value.share)}%)
          </span>
          <span>
            Creatons <b>{money(10000 - 100 * value.share)}</b> ({+(100 - value.share).toFixed(2)}%)
          </span>
        </div>
      </div>
      <details
        className="pw-details"
        onInvalidCapture={(e) => {
          e.currentTarget.open = true
        }}
      >
        <summary>Custom percentages by payment type</summary>
        <div className="stack">
          <span className="muted small">
            Set the partner’s percentage. Creatons receives the remaining share. Leave blank to use the
            default.
          </span>
          <div className="grid3">
            {Object.entries(shareLabels).map(([key, label]) => (
              <Field
                key={key}
                label={label + ' (%)'}
                hint={'Creatons ' + +(100 - (value.shares?.[key] ?? value.share)).toFixed(2) + '%'}
              >
                <input
                  type="number"
                  min="0"
                  max="100"
                  step=".01"
                  placeholder={String(value.share)}
                  value={value.shares?.[key] ?? ''}
                  onChange={(e) => {
                    const shares = { ...value.shares }
                    if (e.target.value === '') delete shares[key]
                    else shares[key] = Number(e.target.value)
                    update({ shares })
                  }}
                />
              </Field>
            ))}
          </div>
        </div>
      </details>
      {existing && (
        <div className="muted small">
          Changes apply to future eligible payments. The original refundable deposit and signed agreement stay
          on record.
        </div>
      )}
    </div>
  )
}

function agreementText(value, settings) {
  const overrides = Object.entries(value.shares || {}).map(
    ([key, share]) =>
      shareLabels[key] + ' · ' + share + '% partner / ' + +(100 - share).toFixed(2) + '% Creatons',
  )
  return [
    'Creatons White-Label Partnership Agreement',
    value.name + ' · ' + value.plan + ' · ' + num(value.capacity) + ' companies',
    'Partner ' +
      value.share +
      '% · Creatons ' +
      +(100 - value.share).toFixed(2) +
      '% · Refundable deposit ' +
      money(value.deposit),
    ...overrides,
    '',
    settings.agreement?.terms || partnerTerms,
  ].join('\n')
}
function Agreement({ value, update, review = false }) {
  const { data } = useApp()
  const agreement = value.agreement || {}
  const text = review ? agreementText(value, data.settings) : agreement.text
  const version = review ? data.settings.agreement?.version || '1.0' : agreement.version
  const metadata = review
    ? 'Version ' + version
    : 'Version ' + version + ' · Accepted by ' + agreement.actor + ' · ' + stamp(agreement.signedAt)
  if (!text)
    return <Empty title="No agreement on file" text="This account has no stored acceptance record." />
  return (
    <div className="stack">
      <div className="between wrap">
        <span className="muted small">{metadata}</span>
        <Button
          icon={Download}
          size="sm"
          variant="secondary"
          onClick={() =>
            downloadText(
              (value.id || 'Partner') + '-agreement',
              metadata + '\n\n' + text + (review ? '' : '\n\n' + acceptance.join('\n')),
            )
          }
        >
          Download agreement
        </Button>
      </div>
      <div className="pw-terms" tabIndex={0}>
        {text}
      </div>
      {review && (
        <>
          <div className="muted small">
            Acceptance will be recorded under {data.user.name} at registration.
          </div>
          {acceptance.map((label, i) => (
            <label key={label} className="pw-check">
              <input
                type="checkbox"
                required
                checked={!!value.accepted?.[i]}
                onChange={(e) => {
                  const accepted = [...(value.accepted || [false, false, false, false])]
                  accepted[i] = e.target.checked
                  update({ accepted })
                }}
              />
              {label}
            </label>
          ))}
        </>
      )}
    </div>
  )
}

const wizardSteps = [
  'Business details',
  'Branding',
  'Plan & revenue share',
  'Agreement',
  'Refundable deposit',
]
function PartnerWizard() {
  const { data, act, go, route, toast } = useApp()
  const draft = data.drafts.find((d) => d.kind === 'Partner' && d.id === route.draft)
  const [value, setValue] = useState(() => ({
    primary: '#500D2D',
    secondary: '#D8AD52',
    ...choosePlan(data.settings.plans[0]),
    ...draft?.data,
    accepted: [false, false, false, false],
  }))
  const [step, setStep] = useState(draft?.data?.step || 0)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(draft ? 'Draft saved' : '')
  const [dirty, setDirty] = useState(false)
  const [created, setCreated] = useState(null)
  const draftId = useRef(draft?.id)
  const pending = useRef(Promise.resolve())
  const update = (patch) => {
    setDirty(true)
    setSaved('Saving draft…')
    setValue((v) => ({ ...v, ...patch, ...(step !== 3 && { accepted: [] }) }))
  }

  function persist() {
    const { accepted, ...fields } = value
    const save = async () => {
      const response = await act(
        'save',
        {
          entity: 'drafts',
          record: {
            id: draftId.current,
            kind: 'Partner',
            data: { ...fields, step },
          },
        },
        false,
      )
      draftId.current = response.record.id
      setSaved('Draft saved')
    }
    pending.current = pending.current.catch(() => {}).then(save)
    return pending.current
  }
  useEffect(() => {
    if (!dirty || busy || created) return
    const id = setTimeout(() => persist().catch(() => setSaved('Draft could not be saved')), 700)
    return () => clearTimeout(id)
  }, [value, step, dirty, busy, created])
  const { refresh } = useApp()
  async function leave() {
    if (busy) return
    setBusy(true)
    try {
      if (dirty && !created) {
        await persist()
        await refresh()
        toast('Partner draft saved')
      }
      go('partners')
    } catch {
      setBusy(false)
    }
  }
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (step < 3) {
      if (step === 0 && !value.brand) update({ brand: value.name })
      setStep(step + 1)
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    setBusy(true)
    try {
      await pending.current.catch(() => {})
      const { accepted, step: previousStep, ...fields } = value
      const agreement = {
        version: data.settings.agreement?.version || '1.0',
        text: agreementText(value, data.settings),
        accepted,
      }
      const result = await act('save', { entity: 'partners', record: { ...fields, agreement } })
      setCreated(result.record)
      setStep(4)
      setDirty(false)
      if (draftId.current) await act('deleteDraft', { id: draftId.current })
      window.scrollTo({ top: 0, behavior: 'instant' })
    } catch {
    } finally {
      setBusy(false)
    }
  }

  const partner = created && data.partners.find((p) => p.id === created.id)
  return (
    <Page
      title="Add white-label partner"
      subtitle={created ? created.id : 'The partner ID and reference are assigned at registration.'}
      actions={
        <Button icon={ArrowLeft} variant="secondary" onClick={leave} disabled={busy}>
          Back to partners
        </Button>
      }
    >
      <div className="pw-wizard">
        <ol className="pw-steps">
          {wizardSteps.map((s, i) => (
            <li key={s} aria-current={i === step ? 'step' : undefined} className={i < step ? 'pw-done' : ''}>
              <span>{i < step ? <Check size={16} /> : i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
        <Card title={wizardSteps[step]} actions={<span className="muted small">Step {step + 1} of 5</span>}>
          {created ? (
            <div className="stack">
              <div className="notice">
                {created.name} is registered. The refundable deposit must be verified before activation.
              </div>
              <Deposit p={partner || created} />
              <div className="row wrap">
                <Button onClick={() => go('partners', { id: created.id })} icon={ArrowUpRight}>
                  View partner
                </Button>
              </div>
            </div>
          ) : (
            <form className="stack" onSubmit={submit}>
              {step === 0 && <BusinessForm value={value} update={update} />}
              {step === 1 && <BrandForm value={value} update={update} />}
              {step === 2 && <PlanForm value={value} update={update} />}
              {step === 3 && <Agreement value={value} update={update} review />}
              <div className="between wrap pw-wizard-footer">
                <span className="small muted" aria-live="polite">
                  {saved}
                </span>
                <div className="row wrap">
                  {step > 0 && (
                    <Button
                      variant="ghost"
                      disabled={busy}
                      icon={ArrowLeft}
                      onClick={() => setStep(step - 1)}
                    >
                      Previous
                    </Button>
                  )}
                  <Button variant="secondary" disabled={busy || !value.name} onClick={leave}>
                    Save for later
                  </Button>
                  <Button type="submit" icon={step === 3 ? ShieldCheck : ArrowRight} disabled={busy}>
                    {step === 3 ? 'Register partner' : 'Continue'}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </Card>
      </div>
    </Page>
  )
}

function Deposit({ p }) {
  const { data, open, can } = useApp()
  const payment = data.payments.find((x) => x.type === 'Deposit' && x.partnerId === p.id)
  return (
    <div className="pw-deposit between wrap">
      <div>
        <div className="small muted">Refundable deposit {payment && ' · ' + payment.id}</div>
        <div className="pw-amount row wrap">
          {money(p.deposit)} <Badge status={payment?.status || 'Pending'} />
        </div>
        <div className="muted small">Held separately from partner earnings.</div>
      </div>
      {payment && can('payments', 'view') && (
        <Button icon={Banknote} onClick={() => open('payment', { id: payment.id })}>
          {payment.status === 'Verified'
            ? 'View receipt'
            : payment.status === 'Pending'
              ? 'Review payment'
              : 'Deposit payment'}
        </Button>
      )}
    </div>
  )
}

function Details({ items }) {
  return (
    <dl className="pw-details-list">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="muted small">{label}</dt>
          <dd>{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

function PartnerProfile({ p, wallets = false }) {
  const { route, go, data, can, open } = useApp()
  const [edit, setEdit] = useState(null)
  const tabs = [
    'Overview',
    'Companies',
    'Payments',
    ...(can('wallets', 'view') ? ['Wallet'] : []),
    'Agreement',
    'Activity',
  ]
  const tab = wallets ? 'Wallet' : tabs.includes(route.tab) ? route.tab : 'Overview'
  const logs = data.logs.filter((l) => l.partnerId === p.id)
  const show = (name) => go('partners', { id: p.id, tab: name })
  const peer = data.user.partnerId === p.id
  const editable = !peer && can('partners', 'edit')
  const restrict = !peer && can('partners', 'suspend') && p.status !== 'Pending'
  const paymentRows = p.payments.map((x) => ({
    ...x,
    company: data.companies.find((c) => x.companyId === c.id)?.name,
  }))
  const accessAction = p.status === 'Active' ? 'Hold' : 'Active'
  const statusLabel =
    p.status === 'Hold' ? 'Release hold' : p.status === 'Active' ? 'Hold partner' : 'Activate partner'
  return (
    <Page
      title={p.name}
      subtitle={[p.id, p.brand, p.plan + ' plan'].filter(Boolean).join(' · ')}
      actions={
        <>
          <Button variant="secondary" icon={ArrowLeft} onClick={() => go(wallets ? 'wallets' : 'partners')}>
            {wallets ? 'All wallets' : 'All partners'}
          </Button>
          {wallets ? (
            can('partners', 'view') && (
              <Button icon={Network} onClick={() => show('Overview')}>
                Partner profile
              </Button>
            )
          ) : (
            <>
              {restrict && (
                <Button
                  variant="secondary"
                  icon={p.status === 'Active' ? CirclePause : CirclePlay}
                  onClick={() => setEdit(accessAction)}
                >
                  {statusLabel}
                </Button>
              )}
              {editable && (
                <Button icon={Pencil} onClick={() => setEdit('Business details')}>
                  Edit partner
                </Button>
              )}
            </>
          )}
        </>
      }
    >
      {p.status !== 'Active' && p.status !== 'Pending' && (
        <div className="notice stack">
          <div className="row wrap">
            <Badge status={p.status} />
            <strong>{p.reason || p.statusReason}</strong>
          </div>
          <span>
            {p.status === 'Suspended'
              ? 'Partner portal access and transfers are paused.'
              : [
                  ...restrictions.filter(([key]) => p.restrictions?.includes(key)).map(([, label]) => label),
                  p.restrictionNotes,
                ]
                  .filter(Boolean)
                  .join(' · ')}
          </span>
          <span className="small">Existing client companies retain their current access.</span>
        </div>
      )}
      {p.status === 'Pending' && (
        <Card title="Awaiting verification">
          <Deposit p={p} />
        </Card>
      )}
      {!wallets && <Tabs items={tabs} value={tab} onChange={show} />}
      {tab === 'Overview' && (
        <>
          <Stats
            items={[
              {
                label: 'Companies',
                icon: Building2,
                value: num(p.companies.length) + ' / ' + num(p.capacity),
                onClick: () => show('Companies'),
              },
              {
                label: 'Revenue collected',
                icon: IndianRupee,
                value: money(p.collected),
                onClick: () => show('Payments'),
              },
              {
                label: 'Partner earnings',
                icon: Wallet,
                value: money(p.partner),
                onClick: () => show('Payments'),
              },
              {
                label: 'Creatons earnings',
                icon: Landmark,
                value: money(p.creatons),
                onClick: () => show('Payments'),
              },
            ]}
          />
          <div className="grid2">
            <Card title="Business details" actions={<Badge status={p.status} />}>
              <div className="stack">
                <Details
                  items={[
                    ['Contact person', p.contact],
                    ['Mobile', p.mobile],
                    ['Official email', p.email],
                    ['Reference code', p.reference || p.id],
                    ['Partner since', date(p.createdAt)],
                    ['Address', [p.address, p.district, p.state, p.pin].filter(Boolean).join(', ')],
                    ['GST number', p.gst],
                    ['PAN', p.pan],
                  ]}
                />
                {p.gstFile?.url && (
                  <a className="link" href={p.gstFile.url} download={p.gstFile.name}>
                    Download GST certificate
                  </a>
                )}
                <div className="row wrap">
                  {editable && (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={Mail}
                      onClick={() => open('reminder', { partnerId: p.id })}
                    >
                      Send notification
                    </Button>
                  )}
                  {!peer && can('partners', 'reset') && p.status !== 'Pending' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={KeyRound}
                      onClick={() => open('reset', { id: p.id, name: p.name })}
                    >
                      Reset password
                    </Button>
                  )}
                  {restrict && p.status !== 'Suspended' && (
                    <Button size="sm" variant="ghost" icon={ShieldX} onClick={() => setEdit('Suspended')}>
                      Suspend partner
                    </Button>
                  )}
                </div>
              </div>
            </Card>
            <Card
              title={p.plan + ' plan'}
              actions={
                editable &&
                !p.restrictions?.includes('packages') && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={Pencil}
                    onClick={() => setEdit('Plan & revenue share')}
                  >
                    Change plan
                  </Button>
                )
              }
            >
              <div className="stack">
                <div className="between">
                  <span className="muted">Company capacity</span>
                  <Capacity p={p} />
                </div>
                <div className="between">
                  <span className="muted">Partner / Creatons</span>
                  <Share p={p} />
                </div>
                {Object.entries(p.shares || {}).map(([key, v]) => (
                  <div key={key} className="between">
                    <span className="muted">{shareLabels[key]}</span>
                    <b>
                      {v}% / {+(100 - v).toFixed(2)}%
                    </b>
                  </div>
                ))}
                <div className="between">
                  <span className="muted">Refundable deposit</span>
                  <b>{money(p.deposit)}</b>
                </div>
                {can('wallets', 'view') && (
                  <Button variant="secondary" icon={Wallet} onClick={() => show('Wallet')}>
                    Manage wallet
                  </Button>
                )}
                {p.restrictions?.includes('packages') && (
                  <div className="small muted">Package changes are paused.</div>
                )}
              </div>
            </Card>
            <Card
              title="Brand identity"
              actions={
                editable && (
                  <Button icon={Pencil} size="sm" variant="secondary" onClick={() => setEdit('Branding')}>
                    Edit branding
                  </Button>
                )
              }
            >
              <div className="row">
                <Avatar name={p.brand || p.name} src={p.logo?.url} size={48} />
                <b>{p.brand || p.name}</b>
                <i className="pw-swatch" style={{ background: p.primary || '#500D2D' }} />
                <i className="pw-swatch" style={{ background: p.secondary || '#D8AD52' }} />
              </div>
              <Details
                items={[
                  ['Support email', p.supportEmail || p.email],
                  ['Support mobile', p.supportPhone || p.mobile],
                  ['Domain', p.domain || p.subdomain],
                  ['Website', p.website],
                ]}
              />
            </Card>
            <Card
              title="Collections"
              actions={
                <Button size="sm" variant="ghost" onClick={() => show('Payments')}>
                  View payments
                </Button>
              }
            >
              <Details
                items={[
                  ['Outstanding', money(p.outstanding)],
                  ['Collection efficiency', p.efficiency],
                  ['Average per company', p.companies.length ? money(p.collected / p.companies.length) : '—'],
                  ['Renewal rate', p.renewalRate],
                ]}
              />
              <div className="small muted">Only verified company receipts count toward earnings.</div>
            </Card>
          </div>
        </>
      )}
      {tab === 'Companies' && (
        <Card
          title="Registered companies"
          actions={
            can('companies', 'view') && (
              <Button
                size="sm"
                variant="secondary"
                icon={ArrowUpRight}
                onClick={() => go('companies', { partnerId: p.id })}
              >
                Company directory
              </Button>
            )
          }
        >
          <ProfileTable
            records={p.companies}
            columns={['Company', 'Employees', 'Package', 'Expiry', 'Status']}
            render={(x) => (
              <tr key={x.id}>
                <td>
                  {can('companies', 'view') ? (
                    <button className="link" onClick={() => go('companies', { id: x.id })}>
                      {x.name}
                    </button>
                  ) : (
                    x.name
                  )}
                  <div className="small muted">{x.id}</div>
                </td>
                <td>{num(x.employees)}</td>
                <td>{x.package}</td>
                <td>{date(x.expiry)}</td>
                <td>
                  <Badge status={x.status} />
                </td>
              </tr>
            )}
          />
        </Card>
      )}
      {tab === 'Payments' && (
        <div className="stack">
          {p.status !== 'Pending' && (
            <Card>
              <Deposit p={p} />
            </Card>
          )}
          <Card title="Company payments">
            <ProfileTable
              records={paymentRows}
              columns={[
                'Payment',
                'Date',
                'Company',
                'Expected',
                'Received',
                'Partner',
                'Creatons',
                'Status',
              ]}
              render={(x) => (
                <tr key={x.id}>
                  <td>
                    {can('payments', 'view') ? (
                      <button className="link" onClick={() => open('payment', { id: x.id })}>
                        {x.id}
                      </button>
                    ) : (
                      x.id
                    )}
                  </td>
                  <td>{date(x.date || x.createdAt)}</td>
                  <td>{x.company}</td>
                  <td>{money(x.expected)}</td>
                  {['amount', 'partnerShare', 'creatonsShare'].map((k) => (
                    <td key={k}>{x.status === 'Verified' ? money(x[k]) : '—'}</td>
                  ))}
                  <td>
                    <Badge status={x.status} />
                  </td>
                </tr>
              )}
            />
          </Card>
        </div>
      )}
      {tab === 'Wallet' && <PartnerWallet p={p} />}
      {tab === 'Agreement' && (
        <Card title="Partnership agreement">
          <Agreement value={p} />
        </Card>
      )}
      {tab === 'Activity' && (
        <Card title="Partner activity">
          <ProfileTable
            records={logs}
            columns={['Time', 'Activity', 'Details', 'By']}
            render={(x) => (
              <tr key={x.id}>
                <td>{stamp(x.createdAt)}</td>
                <td>{x.title}</td>
                <td>{x.message}</td>
                <td>{x.actor}</td>
              </tr>
            )}
          />
        </Card>
      )}
      {edit &&
        (['Hold', 'Suspended', 'Active'].includes(edit) ? (
          <ChangeStatus p={p} status={edit} close={() => setEdit(null)} />
        ) : (
          <EditPartner p={p} section={edit} close={() => setEdit(null)} />
        ))}
    </Page>
  )
}

function ProfileTable({ records, columns, render }) {
  const [page, setPage] = useState(1)
  if (!records.length) return <Empty title="No records yet" />
  const current = Math.min(page, Math.ceil(records.length / 10))
  return (
    <div className="stack">
      <div className="table-wrap">
        <table className="pw-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>{records.slice((current - 1) * 10, current * 10).map(render)}</tbody>
        </table>
      </div>
      <Pager page={current} size={10} total={records.length} onChange={setPage} />
    </div>
  )
}

function EditPartner({ p, section, close }) {
  const { act, toast, data } = useApp()
  const original = data.partners.find((item) => item.id === p.id)
  const [fields, setFields] = useState({})
  const [busy, setBusy] = useState(false)
  const plan = section === 'Plan & revenue share'
  const Form = plan ? PlanForm : section === 'Branding' ? BrandForm : BusinessForm
  async function save(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await act('save', { entity: 'partners', record: { id: p.id, ...fields } })
      toast('Partner details updated')
      close()
    } catch {
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      title={section}
      subtitle={p.name}
      onClose={close}
      width={780}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="pw-edit-partner" loading={busy} disabled={!Object.keys(fields).length}>
            Save changes
          </Button>
        </>
      }
    >
      <form id="pw-edit-partner" className="stack" onSubmit={save}>
        <Form
          existing={p}
          value={{ primary: '#500D2D', secondary: '#D8AD52', ...original, ...fields }}
          update={(patch) => setFields((x) => ({ ...x, ...patch }))}
        />
        {plan && (
          <label className="pw-check">
            <input type="checkbox" required />I confirm the new plan and future revenue shares.
          </label>
        )}
      </form>
    </Modal>
  )
}

function ChangeStatus({ p, status, close }) {
  const { act, toast } = useApp()
  const [checks, setChecks] = useState(['registrations', 'settlements'])
  const [notes, setNotes] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const hold = status === 'Hold'
  const active = status === 'Active'
  const title = active
    ? p.status === 'Hold'
      ? 'Release hold'
      : 'Activate partner'
    : hold
      ? 'Hold partner'
      : 'Suspend partner'
  async function save(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await act('save', {
        entity: 'partners',
        record: {
          id: p.id,
          status,
          statusReason: reason.trim(),
          restrictions: hold ? checks : [],
          restrictionNotes: hold ? notes.trim() : '',
        },
        reason: reason.trim(),
      })
      toast('Partner status updated')
      close()
    } catch {
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      title={title}
      subtitle={p.name}
      onClose={close}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="pw-change-status"
            loading={busy}
            variant={active ? 'primary' : 'danger'}
            disabled={(!active && !reason.trim()) || (hold && !checks.length && !notes.trim())}
          >
            {title}
          </Button>
        </>
      }
    >
      <form id="pw-change-status" onSubmit={save} className="stack">
        {hold && (
          <>
            <b>Restrict the following services</b>
            {restrictions.map(([key, label]) => (
              <label key={key} className="pw-check">
                <input
                  type="checkbox"
                  checked={checks.includes(key)}
                  onChange={(e) =>
                    setChecks(e.target.checked ? [...checks, key] : checks.filter((k) => k !== key))
                  }
                />
                {label}
              </label>
            ))}
            <Field label="Custom restrictions" hint="Recorded for manual follow-up.">
              <input value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
          </>
        )}
        {!active && (
          <Field label="Reason" required hint="Recorded in the activity log.">
            <textarea required value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        )}
        <div className="notice">
          <b>{p.name}</b>{' '}
          {active
            ? 'will regain partner access and settlement eligibility.'
            : hold
              ? 'will be subject to the selected restrictions.'
              : 'will lose portal access. Transfers and new registrations will be paused.'}{' '}
          All {p.companies.length} existing client companies will keep their current access.
        </div>
      </form>
    </Modal>
  )
}

function PartnerWallet({ p }) {
  const { can } = useApp()
  const [modal, setModal] = useState(null)
  const schedule = p.schedule || { frequency: 'Manual' }
  const settlement = can('wallets', 'settle')
  const refund = can('wallets', 'refund')
  return (
    <>
      <Stats
        items={[
          { label: 'Available balance', icon: Wallet, value: money(p.available) },
          { label: 'Total earnings', icon: IndianRupee, value: money(p.earnings) },
          { label: 'Pending settlements', icon: CalendarDays, value: money(p.pending) },
          { label: 'Settled', icon: BadgeCheck, value: money(p.settled) },
        ]}
      />
      <div className="grid2">
        <Card
          title="Settlement account"
          actions={
            settlement && (
              <Button
                size="sm"
                icon={HandCoins}
                disabled={!p.available}
                onClick={() => setModal('Settlement')}
              >
                Request settlement
              </Button>
            )
          }
        >
          <Details
            items={[
              ['Bank', p.bank],
              ['Account ending', p.accountNumber && '•••• ' + p.accountNumber.slice(-4)],
              ['UPI ID', p.upi],
              ['Held balance', money(p.held)],
            ]}
          />
          {held(p) && <div className="notice">Settlement processing is paused for this partner.</div>}
          <div className="between wrap">
            <span className="muted small">
              Schedule · <b>{schedule.frequency}</b>
              {schedule.day && ' · ' + schedule.day}
              {schedule.next && ' · ' + date(schedule.next)}
            </span>
            {can('partners', 'edit') && (
              <Button size="sm" icon={CalendarDays} variant="secondary" onClick={() => setModal('Schedule')}>
                Edit schedule
              </Button>
            )}
          </div>
        </Card>
        <Card
          title="Refundable deposit"
          actions={
            refund && (
              <Button
                size="sm"
                icon={Landmark}
                variant="secondary"
                disabled={!(p.deposits > p.pendingRefunds) || held(p)}
                onClick={() => setModal('Refund')}
              >
                Request refund
              </Button>
            )
          }
        >
          <Details
            items={[
              ['Deposit balance', money(p.deposits)],
              ['Refund requests', money(p.pendingRefunds)],
              ['Refunded', money(p.refunds)],
              ['Eligible balance', money(Math.max(0, p.deposits - p.pendingRefunds))],
            ]}
          />
          <p className="muted small">
            Deposit funds are refundable under the partnership agreement. They are excluded from earnings and
            settlements.
          </p>
        </Card>
      </div>
      <TransactionList reports={[p]} />
      {modal === 'Schedule' && <Schedule p={p} close={() => setModal(null)} />}
      {(modal === 'Settlement' || modal === 'Refund') && (
        <TransferModal p={p} type={modal} close={() => setModal(null)} />
      )}
    </>
  )
}

function Schedule({ p, close }) {
  const { act, toast } = useApp()
  const [schedule, set] = useState(p.schedule || { frequency: 'Manual' })
  const [busy, setBusy] = useState(false)
  const { frequency } = schedule
  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await act('save', { entity: 'partners', record: { id: p.id, schedule } })
      toast('Settlement schedule saved')
      close()
    } catch {
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      title="Settlement schedule"
      subtitle={p.name}
      onClose={close}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="pw-schedule" loading={busy}>
            Save schedule
          </Button>
        </>
      }
    >
      <form id="pw-schedule" className="stack" onSubmit={submit}>
        <Field label="Settlement review">
          <select
            value={frequency}
            onChange={(e) => {
              const f = e.target.value
              set({
                frequency: f,
                ...(f === 'Weekly' && { day: 'Monday' }),
                ...(f === 'Monthly' && { day: 1 }),
              })
            }}
          >
            {schedules.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        {frequency === 'Weekly' && (
          <Field label="Day of week" required>
            <select value={schedule.day} onChange={(e) => set({ ...schedule, day: e.target.value })}>
              {weekDays.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
        )}
        {frequency === 'Monthly' && (
          <Field label="Day of month" required hint="Choose a date from 1 to 28 so every month is covered.">
            <input
              type="number"
              min={1}
              max={28}
              required
              value={schedule.day}
              onChange={(e) => set({ ...schedule, day: e.target.value })}
            />
          </Field>
        )}
        {frequency === 'Custom' && (
          <Field label="Next review date" required>
            <input
              type="date"
              min={today()}
              required
              value={schedule.next || ''}
              onChange={(e) => set({ ...schedule, next: e.target.value })}
            />
          </Field>
        )}
        <span className="notice">
          This schedule is for manual review. Every transfer requires approval and a bank reference.
        </span>
      </form>
    </Modal>
  )
}

function TransactionList({ reports, requests = false }) {
  const { can, go, open } = useApp()
  const [filter, setFilter] = useState('')
  const [action, setAction] = useState(null)
  const txs = reports
    .flatMap((p) => p.ledger.map((tx) => ({ ...tx, p })))
    .filter((tx) => (!requests || waiting(tx)) && (!filter || tx.type === filter))
    .sort((a, b) => Number(waiting(b)) - Number(waiting(a)) || b.createdAt.localeCompare(a.createdAt))
  const entries = requests ? ['Settlement', 'Refund'] : ['Settlement', 'Refund', 'Earning', 'Deposit']
  const canProcess = (tx) => can('wallets', tx.type === 'Refund' ? 'refund' : 'settle') && !held(tx.p)
  function exportLedger() {
    exportRows(
      'Wallet transactions',
      txs.map((tx) => ({
        ID: tx.id,
        Partner: tx.p.name,
        Date: stamp(tx.createdAt),
        Type: tx.type,
        Amount: tx.amount,
        Status: tx.status,
        UTR: tx.utr || '',
        Payment: tx.paymentId || '',
      })),
    )
  }
  const receipt = (tx) =>
    downloadText(
      tx.id + '-receipt',
      [
        'CREATONS HR CAPITAL',
        tx.type.toUpperCase() + ' RECEIPT',
        '',
        'Transaction ID  ' + tx.id,
        'Partner  ' + tx.p.name + ' (' + tx.p.id + ')',
        'Amount  ' + money(tx.amount),
        'Status  ' + tx.status,
        'Date  ' + stamp(tx.completedAt || tx.createdAt),
        'Reference  ' + (tx.utr || tx.paymentId || '—'),
        tx.remarks || '',
      ].join('\n'),
    )
  return (
    <Card
      title={requests ? 'Requests awaiting action' : 'Wallet transactions'}
      actions={
        <div className="row wrap pw-filters">
          <select aria-label="Transaction type" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All types</option>
            {entries.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          {!requests && can('wallets', 'export') && (
            <Button
              icon={Download}
              variant="secondary"
              size="sm"
              disabled={!txs.length}
              onClick={exportLedger}
            >
              Export CSV
            </Button>
          )}
        </div>
      }
    >
      <ProfileTable
        records={txs}
        columns={[
          'Transaction',
          ...(requests ? ['Partner'] : []),
          'Type',
          'Amount',
          'Status',
          'Reference',
          'Action',
        ]}
        render={(tx) => (
          <tr key={tx.id}>
            <td>
              {tx.id}
              <div className="small muted">{date(tx.createdAt)}</div>
            </td>
            {requests && (
              <td>
                <button className="link" onClick={() => go('wallets', { id: tx.partnerId })}>
                  {tx.p.name}
                </button>
              </td>
            )}
            <td>{tx.type}</td>
            <td className="strong">{money(tx.amount)}</td>
            <td>
              <Badge status={tx.status} />
            </td>
            <td>
              {tx.paymentId && can('payments', 'view') ? (
                <button className="link" onClick={() => open('payment', { id: tx.paymentId })}>
                  {tx.paymentId}
                </button>
              ) : (
                tx.utr || tx.paymentId || '—'
              )}
              {tx.proof && (
                <div>
                  <a className="link small" href={tx.proof.url} target="_blank" rel="noreferrer">
                    View proof
                  </a>
                </div>
              )}
            </td>
            <td>
              {waiting(tx) ? (
                canProcess(tx) ? (
                  <Button size="sm" variant="secondary" onClick={() => setAction(tx)}>
                    {tx.status === 'Pending' ? 'Review' : 'Record transfer'}
                  </Button>
                ) : (
                  <small className="muted">{held(tx.p) ? 'On hold' : 'Awaiting review'}</small>
                )
              ) : tx.status === 'Completed' ? (
                <Button variant="ghost" size="sm" icon={Download} onClick={() => receipt(tx)}>
                  Receipt
                </Button>
              ) : (
                tx.reason || tx.remarks || '—'
              )}
            </td>
          </tr>
        )}
      />
      {action && <TransferModal p={action.p} type={action.type} tx={action} close={() => setAction(null)} />}
    </Card>
  )
}

function TransferModal({ p, type, tx, close }) {
  const { act, toast } = useApp()
  const balance = type === 'Refund' ? p.deposits - p.pendingRefunds : p.available
  const [amount, setAmount] = useState(tx?.amount || Number(balance.toFixed(2)))
  const [utr, setUtr] = useState('')
  const [remarks, setRemarks] = useState('')
  const [proof, setProof] = useState(null)
  const [reject, setReject] = useState(false)
  const [busy, setBusy] = useState(false)
  const transfer = tx?.status === 'Approved'
  const next = !tx ? 'Pending' : reject ? 'Rejected' : transfer ? 'Completed' : 'Approved'
  const title = !tx
    ? 'Request ' + type.toLowerCase()
    : transfer
      ? 'Record transfer'
      : 'Review ' + type.toLowerCase()
  const label = !tx
    ? 'Create request'
    : reject
      ? 'Reject request'
      : transfer
        ? 'Confirm transfer'
        : 'Approve request'
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const record = !tx
        ? { partnerId: p.id, type, amount: Number(amount), status: next, remarks }
        : {
            id: tx.id,
            status: next,
            remarks,
            ...(reject && { reason: remarks }),
            ...(transfer && !reject && { utr: utr.trim(), proof }),
          }
      await act('transaction', { record })
      toast(
        transfer && !reject
          ? 'Transfer recorded'
          : type + ' request ' + (tx ? next.toLowerCase() : 'created'),
      )
      close()
    } catch {
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      title={title}
      subtitle={p.name + (tx ? ' · ' + tx.id : '')}
      onClose={close}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="pw-transfer" variant={reject ? 'danger' : 'primary'} loading={busy}>
            {label}
          </Button>
        </>
      }
    >
      <form id="pw-transfer" className="stack" onSubmit={submit}>
        <div className="notice">
          {tx ? (
            <>
              {type} · <b>{money(tx.amount)}</b>
              {tx.remarks && <div>{tx.remarks}</div>}
            </>
          ) : (
            <>
              Available for {type.toLowerCase()} · <b>{money(balance)}</b>
            </>
          )}
        </div>
        {!tx && (
          <Field label="Amount (₹)" required>
            <input
              type="number"
              required
              min=".01"
              step=".01"
              max={Number(balance.toFixed(2))}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
        )}
        {tx && (
          <Field label="Decision">
            <select
              value={reject ? 'reject' : 'approve'}
              onChange={(e) => setReject(e.target.value === 'reject')}
            >
              <option value="approve">{transfer ? 'Record completed transfer' : 'Approve request'}</option>
              <option value="reject">Reject request</option>
            </select>
          </Field>
        )}
        {transfer && !reject && (
          <>
            <Details
              items={[
                ['UPI ID', p.upi],
                ['Account ending', p.accountNumber && '•••• ' + p.accountNumber.slice(-4)],
              ]}
            />
            <Field label="Bank reference / UTR" required>
              <input
                required
                value={utr}
                autoComplete="off"
                onChange={(e) => setUtr(e.target.value)}
                minLength={6}
                maxLength={64}
              />
            </Field>
            <FileInput value={proof} label="Upload settlement proof" onChange={setProof} />
          </>
        )}
        <Field label={reject ? 'Rejection reason' : 'Remarks'} required={reject}>
          <textarea required={reject} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </Field>
        <label className="pw-check" key={next}>
          <input type="checkbox" required />
          {reject
            ? 'I confirm the request should be rejected.'
            : transfer
              ? 'I verified this completed transfer against bank records.'
              : 'I have reviewed the amount and eligibility. This action does not transfer funds.'}
        </label>
      </form>
    </Modal>
  )
}

function Compare({ reports }) {
  const { route, go, can } = useApp()
  const ranking = useMemo(() => [...reports].sort((a, b) => b.collected - a.collected), [reports])
  const count = route.top === '5' ? 5 : 3
  const [selected, setSelected] = useState(() =>
    route.ids ? route.ids.split(',').slice(0, 5) : ranking.slice(0, count).map((p) => p.id),
  )
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState('Revenue')
  const chosen = ranking.filter((p) => selected.includes(p.id))
  const [edit, setEdit] = useState(false)
  function toggle(id) {
    setSelected(selected.includes(id) ? selected.filter((v) => v !== id) : [...selected, id])
  }
  const total = sum(reports, 'collected')
  const status = (s) => (p) => num(p.companies.filter((c) => c.status === s).length)
  const rows = [
    ['Revenue rank', (p) => '#' + (ranking.indexOf(p) + 1)],
    ['Plan', (p) => p.plan],
    ['Registered companies', (p) => num(p.companies.length)],
    ['Active', status('Active')],
    ['Inactive', status('Inactive')],
    ['Suspended', status('Suspended')],
    ['Locked', status('Locked')],
    ['Capacity used', (p) => ratio(p.companies.length, p.capacity)],
    ['Revenue collected', (p) => money(p.collected)],
    ['Partner earnings', (p) => money(p.partner)],
    ['Creatons earnings', (p) => money(p.creatons)],
    ['Outstanding payments', (p) => money(p.outstanding)],
    ['Avg. per company', (p) => (p.companies.length ? money(p.collected / p.companies.length) : '—')],
    ['Renewal rate', (p) => p.renewalRate],
    ['Collection efficiency', (p) => p.efficiency],
    ['Revenue contribution', (p) => ratio(p.collected, total)],
  ]
  function download(format) {
    exportRows(
      'Partner comparison',
      rows.map(([metric, get]) =>
        Object.fromEntries([
          ['Performance', metric],
          ...chosen.map((p) => [p.name + ' (' + p.id + ')', get(p)]),
        ]),
      ),
      format,
    )
  }
  return (
    <Page
      title="Compare partners"
      subtitle="Compare acquisition, collections and performance across partners."
      actions={
        <>
          <Button variant="secondary" icon={ArrowLeft} onClick={() => go('partners')}>
            All partners
          </Button>
          {can('partners', 'export') && (
            <>
              <Button
                variant="secondary"
                icon={FileText}
                disabled={chosen.length < 2}
                onClick={() => download('pdf')}
              >
                Print / PDF
              </Button>
              <Button icon={Download} disabled={chosen.length < 2} onClick={() => download('xlsx')}>
                Export Excel
              </Button>
            </>
          )}
        </>
      }
    >
      <Card
        title={chosen.length + ' partners selected'}
        actions={
          <div className="row wrap">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelected(ranking.slice(0, 5).map((p) => p.id))}
            >
              Top five
            </Button>
            <Button variant="secondary" size="sm" icon={edit ? Check : Pencil} onClick={() => setEdit(!edit)}>
              {edit ? 'Done' : 'Choose partners'}
            </Button>
          </div>
        }
      >
        <div className="row wrap">
          {chosen.map((p, i) => (
            <button
              key={p.id}
              className="pw-chip"
              onClick={() => toggle(p.id)}
              aria-label={'Remove ' + p.name}
            >
              <span style={{ background: colors[i] }} />
              {p.name}
              <X size={13} />
            </button>
          ))}
        </div>
        {edit && (
          <div className="stack pw-chooser">
            <Search value={query} onChange={setQuery} placeholder="Find partner or ID" />
            <div className="pw-choices">
              {ranking
                .filter((p) => (p.name + ' ' + p.id).toLowerCase().includes(query.trim().toLowerCase()))
                .map((p) => (
                  <label className="pw-check" key={p.id}>
                    <input
                      type="checkbox"
                      disabled={selected.length >= 5 && !selected.includes(p.id)}
                      checked={selected.includes(p.id)}
                      onChange={() => toggle(p.id)}
                    />
                    <span>
                      {p.name}
                      <div className="small muted">{p.id}</div>
                    </span>
                  </label>
                ))}
            </div>
            <span className="small muted">
              Choose two to five partners. Partners are ranked by verified collections.
            </span>
          </div>
        )}
      </Card>
      {chosen.length > 1 ? (
        <>
          <Card
            title="Performance trends"
            actions={
              <div className="pw-filters">
                <select aria-label="Compare metric" value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option>Revenue</option>
                  <option>Monthly revenue</option>
                  <option>New companies</option>
                </select>
              </div>
            }
          >
            <ComparisonChart mode={mode} chosen={chosen} />
          </Card>
          <Card title="Performance comparison">
            <div className="table-wrap">
              <table className="pw-comparison">
                <thead>
                  <tr>
                    <th>Performance</th>
                    {chosen.map((p, i) => (
                      <th key={p.id}>
                        <button className="pw-text-button" onClick={() => go('partners', { id: p.id })}>
                          <i style={{ background: colors[i] }} />
                          {p.name}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([label, get]) => (
                    <tr key={label}>
                      <td>{label}</td>
                      {chosen.map((p) => (
                        <td key={p.id}>{get(p)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="small muted pw-footnote">
              All-time figures. Renewal rate counts paid renewal invoices. Revenue contribution uses total
              partner collections. A dash indicates insufficient data.
            </div>
          </Card>
        </>
      ) : (
        <Empty
          title="Select two to five partners"
          action={
            <Button icon={Plus} onClick={() => setEdit(true)}>
              Choose partners
            </Button>
          }
        />
      )}
      <Card title="Revenue leaderboard">
        <ProfileTable
          columns={['Rank', 'Partner', 'Companies', 'Collected', 'Earnings', 'Contribution']}
          records={ranking}
          render={(p) => (
            <tr key={p.id}>
              <td>
                <b>#{ranking.indexOf(p) + 1}</b>
              </td>
              <td>
                <PartnerName p={p} onClick={() => go('partners', { id: p.id })} />
              </td>
              <td>{num(p.companies.length)}</td>
              <td>{money(p.collected)}</td>
              <td>{money(p.partner)}</td>
              <td>{ratio(p.collected, total)}</td>
            </tr>
          )}
        />
      </Card>
    </Page>
  )
}

function ComparisonChart({ mode, chosen }) {
  const revenue = mode === 'Revenue',
    count = mode === 'New companies'
  const now = new Date(today())
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1))
    return { label: monthKey(d), key: d.toISOString().slice(0, 7) }
  })
  const buckets = new Map(months.map((m) => [m.key, m]))
  for (const p of chosen) {
    for (const m of months) m[p.id] = 0
    for (const r of count ? p.companies : p.verified) {
      const t = count ? r.createdAt : r.date || r.verifiedAt
      const key =
        t?.length > 10 ? new Date(Date.parse(t) + 19800000).toISOString().slice(0, 7) : t?.slice(0, 7)
      const m = buckets.get(key)
      if (m) m[p.id] += count ? 1 : r.amount
    }
  }
  const Chart = revenue ? BarChart : LineChart
  const format = (n) =>
    count ? num(n) : '₹' + (n >= 100000 ? num(n / 100000) + 'L' : n >= 1000 ? num(n / 1000) + 'k' : num(n))
  return (
    <div className="pw-chart">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <Chart
          data={revenue ? chosen.map((p, i) => ({ ...p, label: '#' + (i + 1) + '  ' + p.name })) : months}
          margin={{ left: 2, right: 12, top: 10, bottom: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            fontSize={11}
            stroke="var(--muted)"
            tickFormatter={(t) =>
              revenue
                ? window.innerWidth < 800
                  ? t.split(' ')[0]
                  : t.length > 26
                    ? t.slice(0, 25) + '…'
                    : t
                : t
            }
          />
          <YAxis
            width={62}
            axisLine={false}
            tickLine={false}
            allowDecimals={!count}
            stroke="var(--muted)"
            tickFormatter={format}
            fontSize={11}
          />
          <Tooltip
            formatter={(n) => (count ? num(n) : money(n))}
            contentStyle={{
              background: 'var(--card)',
              color: 'var(--text)',
              border: '1px solid var(--line)',
              borderRadius: 10,
            }}
            itemStyle={{ color: 'var(--text)' }}
            cursor={revenue ? { fill: 'var(--soft)' } : { stroke: 'var(--line)' }}
          />
          {revenue ? (
            <>
              <Legend iconType="circle" iconSize={8} />
              <Bar
                dataKey="partner"
                name="Partner share"
                stackId="split"
                fill="var(--primary)"
                maxBarSize={78}
                isAnimationActive={false}
              />
              <Bar
                dataKey="creatons"
                name="Creatons share"
                stackId="split"
                fill="var(--gold)"
                maxBarSize={78}
                radius={[5, 5, 0, 0]}
                isAnimationActive={false}
              />
            </>
          ) : (
            chosen.map((p, i) => (
              <Line
                name={p.name}
                key={p.id}
                dataKey={p.id}
                stroke={colors[i]}
                strokeWidth={2.5}
                dot={{ r: 3 }}
                isAnimationActive={false}
              />
            ))
          )}
        </Chart>
      </ResponsiveContainer>
    </div>
  )
}
