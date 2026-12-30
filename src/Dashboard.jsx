import React, { useEffect, useState, useMemo } from 'react'
import {
  Building2,
  Check,
  CircleCheck,
  CirclePause,
  Ban,
  LockKeyhole,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
  Plus,
  Handshake,
  Clock3,
  FileClock,
  FileCheck2,
  ReceiptText,
  IndianRupee,
  CreditCard,
  Wallet,
  TriangleAlert,
  Hourglass,
  CalendarClock,
  FileWarning,
  Download,
  Sparkles,
  UsersRound,
  X,
  TimerReset,
  Activity,
  Gift,
  TrendingUp,
  BadgeIndianRupee,
  ChartColumn,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  Legend,
} from 'recharts'
import {
  useApp,
  Page,
  Stats,
  Card,
  Button,
  IconBtn,
  Modal,
  Field,
  Empty,
  Badge,
  Avatar,
  Search,
  Pager,
  exportRows,
  day,
  today,
  shiftDay,
  daysTo,
  sum,
  totalDue,
  num,
  money,
  date,
  time,
} from './ui'
import './dashboard.css'
const statuses = ['Total Companies', 'Active', 'Inactive', 'Suspended', 'Locked']
const icons = [Building2, CircleCheck, CirclePause, Ban, LockKeyhole]
const colors = ['#892751', '#0aa47a', '#ed9911', '#e34859', '#64748b']
const groups = [
  'All time',
  'Today',
  'Yesterday',
  'This week',
  'This month',
  'This financial year',
  'Custom range',
]
const monthLabel = (d) => new Date(d).toLocaleString('en-IN', { month: 'short', timeZone: 'UTC' })
const axisMoney = (x) =>
  !x
    ? '₹0'
    : x >= 10000000
      ? '₹' + num(x / 10000000) + 'Cr'
      : x >= 100000
        ? '₹' + num(x / 100000) + 'L'
        : x >= 1000
          ? '₹' + num(x / 1000) + 'K'
          : money(x)
const commercial = (p) => p.type !== 'Deposit'
const paid = (p) => p.status === 'Verified'
const between = (d, from, to) => d && (!from || d >= from) && (!to || d <= to)
const round = (n) => Math.round(10 * n) / 10
function bounds(range, filters) {
  const t = today(),
    y = shiftDay(-1),
    dt = new Date(t)
  switch (range) {
    case 'Today':
      return [t, t]
    case 'Yesterday':
      return [y, y]
    case 'This week':
      return [shiftDay(-((dt.getUTCDay() + 6) % 7)), t]
    case 'This month':
      return [t.slice(0, 7) + '-01', t]
    case 'This financial year':
      return [dt.getUTCFullYear() - (dt.getUTCMonth() < 3) + '-04-01', t]
    case 'Custom range':
      return [filters.from, filters.to]
    default:
      return ['', '']
  }
}
export function drill(go, companies, status) {
  sessionStorage.setItem('dashboard-ids', JSON.stringify(companies.map((c) => c.id)))
  go('companies', { subset: 'dashboard', status })
}
function makeData(data, filters, range) {
  const [from, to] = bounds(range, filters)
  const fields = ['partnerId', 'state', 'city', 'district', 'pin', 'package', 'status']
  const all = data.companies.filter((c) =>
    fields.every((k) => !filters[k] || (filters[k] === 'Direct' ? !c.partnerId : c[k] === filters[k])),
  )
  const eligible = new Set(all.map((c) => c.id))
  const companies = all.filter((c) => between(day(c.createdAt), from, to))
  const payments = data.payments.filter(
    (p) => commercial(p) && eligible.has(p.companyId) && between(day(p.verifiedAt || p.createdAt), from, to),
  )
  const partners = data.partners.filter(
    (p) =>
      (!filters.partnerId || filters.partnerId === p.id) &&
      (!filters.state || filters.state === p.state) &&
      (!filters.district || filters.district === p.district) &&
      (!filters.pin || filters.pin === p.pin) &&
      between(day(p.createdAt), from, to),
  )
  const docs = data.documents.filter((d) => eligible.has(d.companyId) && between(day(d.createdAt), from, to))
  return { from, to, all, companies, payments, partners, docs, eligible }
}
function SelectButton({ value, onChange, options, icon: Icon, label }) {
  return (
    <label className="dash-select">
      {Icon && <Icon size={16} />}
      {value}
      <ChevronDown size={15} />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  )
}
function FilterBar({ title, filters, setFilters, range, setRange }) {
  const { data } = useApp()
  const [temp, setTemp] = useState(null),
    [custom, setCustom] = useState(false)
  const count = Object.entries(filters).filter(([k, v]) => v && !['from', 'to'].includes(k)).length
  const choose = (r) => {
    if (r === 'Custom range') {
      setTemp({ from: shiftDay(-30), to: today(), ...filters })
      setCustom(true)
    } else setRange(r)
  }
  return (
    <div className="between wrap dash-bar">
      <h2>{title}</h2>
      <div className="row wrap">
        {(range !== 'All time' || count > 0) && (
          <button
            className="link small"
            onClick={() => {
              setRange('All time')
              setFilters({})
            }}
          >
            Reset
          </button>
        )}
        <SelectButton
          value={range}
          onChange={choose}
          options={groups}
          label="Reporting period"
          icon={CalendarDays}
        />
        <Button
          variant="secondary"
          size="sm"
          icon={SlidersHorizontal}
          onClick={() => {
            setTemp(filters)
            setCustom(false)
          }}
        >
          Filters{count ? ' (' + count + ')' : ''}
        </Button>
      </div>
      {temp && (
        <Modal
          title={custom ? 'Custom date range' : 'Filter overview'}
          onClose={() => setTemp(null)}
          footer={
            <>
              <Button
                variant="ghost"
                onClick={() =>
                  setTemp(custom ? { from: shiftDay(-30), to: today() } : { from: temp.from, to: temp.to })
                }
              >
                Reset
              </Button>
              <Button type="submit" form="dash-filter">
                Apply filters
              </Button>
            </>
          }
        >
          <form
            id="dash-filter"
            className="grid2"
            onSubmit={(e) => {
              e.preventDefault()
              setFilters(temp)
              setTemp(null)
              if (custom) setRange('Custom range')
            }}
          >
            {custom
              ? ['from', 'to'].map((k) => (
                  <Field key={k} label={k === 'from' ? 'Start date' : 'End date'}>
                    <input
                      required
                      type="date"
                      min={k === 'to' ? temp.from : undefined}
                      max={today()}
                      value={temp[k] || ''}
                      onChange={(e) => setTemp({ ...temp, [k]: e.target.value })}
                    />
                  </Field>
                ))
              : Object.entries({
                  state: 'State',
                  district: 'District',
                  city: 'City',
                  pin: 'PIN code',
                  partnerId: 'White-label ID',
                  package: 'Package',
                  status: 'Company status',
                }).map(([k, label]) => (
                  <Field key={k} label={label}>
                    <select value={temp[k] || ''} onChange={(e) => setTemp({ ...temp, [k]: e.target.value })}>
                      <option value="">All</option>
                      {k === 'partnerId' ? (
                        <>
                          <option>Direct</option>
                          {data.partners.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.id} · {p.name}
                            </option>
                          ))}
                        </>
                      ) : (
                        [...new Set(data.companies.map((c) => c[k]).filter(Boolean))]
                          .sort()
                          .map((s) => <option key={s}>{s}</option>)
                      )}
                    </select>
                  </Field>
                ))}
          </form>
        </Modal>
      )}
    </div>
  )
}
function Growth({ change, label, adverse }) {
  const I = change < 0 ? ArrowDownRight : ArrowUpRight
  return (
    <span title={label} className={'growth ' + (change < 0 || adverse ? 'red' : 'green')}>
      <I size={14} strokeWidth={2.4} />
      {num(Math.abs(change))}%
    </span>
  )
}
function Metric({ i, list, to, onClick }) {
  const color = colors[i],
    Icon = icons[i],
    label = statuses[i]
  const end = to || today(),
    prev = shiftDay(-30, end)
  const period = list.filter((c) => day(c.createdAt) > prev).length,
    before = list.length - period
  const pct = before ? round((period / before) * 100) : period ? 100 : 0
  const a = Array.from({ length: 15 }, () => 0)
  for (const c of list) {
    const bin = 14 - Math.floor((Date.parse(end) - Date.parse(day(c.createdAt))) / 86400000 / 30)
    if (bin >= 0 && bin < 15) a[bin]++
  }
  const series = a.map((v, j) => ({ v: v + (j ? a[j - 1] * 0.4 : 0) }))
  return (
    <button className="card metric" style={{ '--tone': color }} onClick={onClick}>
      <div className="row">
        <span className="tint">
          <Icon size={19} />
        </span>
        <span>{label}</span>
      </div>
      <div className="metric-bottom">
        <div>
          <b>{num(list.length)}</b>
          <Growth
            change={pct}
            adverse={i >= 2 && pct > 0}
            label="Growth from new registrations over the last 30 days"
          />
        </div>
        <div className="spark" inert={true} title="New registrations by month, smoothed">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart
              accessibilityLayer={false}
              data={series}
              margin={{ top: 4, left: 1, right: 1, bottom: 0 }}
            >
              <defs>
                <linearGradient id={'mini' + i} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity=".27" />
                  <stop offset="100%" stopColor={color} stopOpacity=".01" />
                </linearGradient>
              </defs>
              <Area
                type="natural"
                dataKey="v"
                stroke={color}
                strokeWidth={2}
                fill={'url(#mini' + i + ')'}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </button>
  )
}
function timeline(rows, unit, end, from) {
  const d = new Date(end || today())
  const byMonth = unit === 'Monthly',
    byYear = unit === 'Yearly',
    span = unit === 'Weekly' ? 7 : 1
  const dates = Array.from({ length: byYear ? 5 : unit === 'Daily' ? 10 : 12 }, (_, i, arr) => i)
  const start = (i) =>
    byMonth
      ? day(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1))
      : byYear
        ? d.getUTCFullYear() + i + '-01-01'
        : shiftDay(i * span - span + 1, end || today())
  const buckets = dates
    .map((i) => {
      const k = i + 1 - dates.length,
        s = start(k),
        e = shiftDay(-1, start(k + 1))
      return {
        s,
        e,
        label: byMonth ? monthLabel(s) : byYear ? s.slice(0, 4) : +s.slice(-2) + ' ' + monthLabel(s),
        received: 0,
        creatons: 0,
        partner: 0,
        billed: 0,
        rows: [],
      }
    })
    .filter((b) => !from || b.e >= from)
  for (const p of rows) {
    const dt = day(p.verifiedAt || p.createdAt),
      b = buckets.find((b) => dt >= b.s && dt <= b.e)
    if (!b) continue
    b.rows.push(p)
    if (p.status !== 'Unbilled') b.billed += p.expected
    if (paid(p)) {
      b.received += p.amount
      b.creatons += p.creatonsShare || 0
      b.partner += p.partnerShare || 0
    }
  }
  return buckets
}
function Trend({ model, report }) {
  const [unit, setUnit] = useState(model.from ? (daysTo(model.from) < -60 ? 'Monthly' : 'Daily') : 'Monthly')
  const buckets = useMemo(() => timeline(model.payments, unit, model.to, model.from), [model, unit])
  const received = sum(buckets, (b) => b.received),
    last = buckets.at(-1),
    prior = buckets.at(-2)
  const growth = prior?.received ? round((last.received / prior.received - 1) * 100) : null
  const [mode, setMode] = useState('Revenue overview')
  const keys =
    mode === 'Revenue sharing'
      ? ['creatons', 'partner']
      : mode === 'Billed vs received'
        ? ['billed', 'received']
        : ['received', 'creatons']
  const names = {
    received: 'Total received',
    creatons: 'Creatons share',
    partner: 'Partner share',
    billed: 'Total billed',
  }
  const seriesColors = ['var(--chart-wine)', '#e5ad3c']
  const rows = buckets.flatMap((b) => b.rows)
  return (
    <section className="card revenue-chart">
      <div className="between">
        <h2 className="chart-title">
          {mode}
          <ChevronDown size={16} />
          <select aria-label="Revenue chart" value={mode} onChange={(e) => setMode(e.target.value)}>
            {['Revenue overview', 'Revenue sharing', 'Billed vs received'].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </h2>
        <SelectButton
          value={unit}
          label="Chart interval"
          options={['Daily', 'Weekly', 'Monthly', 'Yearly']}
          onChange={setUnit}
        />
      </div>
      <div className="between chart-summary wrap">
        <button
          className="row"
          title="View received payments"
          onClick={() => report('Total received', rows.filter(paid))}
        >
          <b>{money(received)}</b>
          {growth !== null && (
            <Growth change={growth} label={'Latest period vs previous ' + unit.toLowerCase() + ' period'} />
          )}
        </button>
        <div className="row legends">
          {keys.map((k, i) => (
            <button
              key={k}
              onClick={() =>
                report(names[k], rows.filter(k === 'billed' ? (p) => p.status !== 'Unbilled' : paid))
              }
            >
              <i style={{ background: seriesColors[i] }} />
              {names[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="chart-box">
        {!rows.length ? (
          <Empty title="No billing data for this period" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={buckets}
              onClick={(s) => {
                const b = buckets[s.activeTooltipIndex]
                if (b) report(b.label + ' · Transactions', b.rows)
              }}
              margin={{ top: 8, right: 14, bottom: 0, left: 0 }}
            >
              <defs>
                {seriesColors.map((c, i) => (
                  <linearGradient key={c} id={'area' + i} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={c} stopOpacity={i ? 0.2 : 0.21} />
                    <stop offset="100%" stopColor={c} stopOpacity=".01" />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                dy={9}
                minTickGap={10}
                fontSize={11.5}
                tick={{ fill: 'var(--muted)' }}
              />
              <YAxis
                width={49}
                tickMargin={8}
                axisLine={false}
                tickLine={false}
                tickFormatter={axisMoney}
                fontSize={11.5}
                tick={{ fill: 'var(--muted)' }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 10,
                  border: '1px solid var(--line)',
                  background: 'var(--card)',
                  fontSize: 12,
                }}
                formatter={(v, k) => [money(v), names[k]]}
                cursor={{ stroke: 'var(--muted)', strokeDasharray: '4 4' }}
              />
              {keys.map((k, i) => (
                <Area
                  key={k}
                  type="monotone"
                  dataKey={k}
                  stroke={seriesColors[i]}
                  strokeWidth={2.7}
                  activeDot={{ r: 5, strokeWidth: 3 }}
                  dot={buckets.length < 2}
                  fill={'url(#area' + i + ')'}
                  isAnimationActive={false}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="between chart-foot">
        <span className="chart-period">
          {date(model.from && model.from > buckets[0]?.s ? model.from : buckets[0]?.s)} –{' '}
          {date(model.to || today())}
        </span>
        <button className="dash-link" onClick={() => report('Revenue report', rows)}>
          View report <ArrowRight size={15} />
        </button>
      </div>
    </section>
  )
}
function Financial({ model, report }) {
  const { go } = useApp(),
    { payments, all } = model
  const billed = payments.filter((p) => p.status !== 'Unbilled'),
    actual = billed.filter(paid),
    out = billed.filter(totalDue),
    future = payments.filter((p) => p.status === 'Unbilled')
  const unpaid = all.filter((c) => out.some((p) => p.companyId === c.id)),
    locked = unpaid.filter((c) => c.status === 'Locked')
  const metrics = [
    ['Total billed', ReceiptText, billed, 'expected', '#893256'],
    ['Payment received', BadgeIndianRupee, actual, 'amount', '#119369'],
    ['Outstanding', Clock3, out, 'expected', '#e58a06'],
    ['Yet to be billed', FileClock, future, 'expected', '#5373d2'],
    ['Unpaid companies', Building2, unpaid, null, '#d8434f'],
    ['Locked for non-payment', LockKeyhole, locked, null, '#687688'],
    ['Creatons share', Wallet, actual, 'creatonsShare', '#84234e'],
    ['Partner share', Handshake, actual.filter((p) => p.partnerShare), 'partnerShare', '#23877c'],
  ]
  return (
    <div className="fin-grid">
      {metrics.map(([label, I, rows, k, color]) => (
        <button
          className="card fin-metric"
          key={label}
          style={{ '--tone': color }}
          onClick={() => (k ? report(label, rows) : drill(go, rows))}
        >
          <span className="tint">
            <I size={19} />
          </span>
          <div>
            <span>{label}</span>
            <b>{k ? money(sum(rows, (p) => p[k])) : num(rows.length)}</b>
          </div>
        </button>
      ))}
    </div>
  )
}
function Attention({ model, report }) {
  const { data, go } = useApp(),
    { payments, docs, companies, partners } = model
  const [all, setAll] = useState(false)
  const items = [
    [
      'Payments to verify',
      ReceiptText,
      '#d98908',
      payments.filter((p) => p.status === 'Pending'),
      (r) => report('Payments to verify', r),
    ],
    [
      'Overdue payments',
      TriangleAlert,
      '#e14551',
      payments.filter((p) => totalDue(p) && daysTo(p.due) < 0),
      (r) => report('Overdue payments', r),
    ],
    [
      'Upcoming renewals',
      CalendarClock,
      '#4c73d5',
      companies.filter((c) => daysTo(c.expiry) >= 0 && daysTo(c.expiry) <= 7),
      (r) => {
        sessionStorage.setItem('renewals', JSON.stringify(r.map((c) => c.id)))
        go('subscriptions', { subset: 'week' })
      },
    ],
    [
      'Expiring documents',
      FileWarning,
      '#9562cb',
      docs.filter((d) => daysTo(d.expiry) >= 0 && daysTo(d.expiry) <= 30),
      (r) => {
        sessionStorage.setItem('doc-ids', JSON.stringify(r.map((d) => d.id)))
        go('compliance', { expiring: '1' })
      },
    ],
    [
      'Pending partners',
      Handshake,
      '#158c77',
      partners.filter((p) => p.status === 'Pending'),
      (r) => (r.length === 1 ? go('partners', { id: r[0].id }) : go('partners', { status: 'Pending' })),
    ],
    [
      'Incomplete registrations',
      Building2,
      '#a03669',
      companies.filter((c) => c.status === 'Pending'),
      (r) => drill(go, r, 'Pending'),
    ],
    [
      'Locked companies',
      LockKeyhole,
      '#66748c',
      companies.filter((c) => c.status === 'Locked'),
      (r) => drill(go, r, 'Locked'),
    ],
  ]
  return (
    <section className="card attention">
      <div className="between">
        <h2>Attention required</h2>
        <button className="dash-link" onClick={() => setAll(!all)}>
          {all ? 'Show less' : 'View all'}
          <ArrowRight size={15} />
        </button>
      </div>
      <div className="attention-list">
        {items.slice(0, all ? 7 : 5).map(([name, I, color, rows, cb]) => (
          <button key={name} onClick={() => cb(rows)} style={{ '--tone': color }}>
            <span className="tint">
              <I size={17} />
            </span>
            <span>{name}</span>
            <b>{rows.length}</b>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </section>
  )
}
export function ExportButtons({ rows, title = 'Creatons report' }) {
  const [fmt, set] = useState('csv')
  return (
    <div className="row">
      <select value={fmt} aria-label="File format" onChange={(e) => set(e.target.value)}>
        <option value="csv">CSV</option>
        <option value="xlsx">Excel</option>
        <option value="pdf">Print / PDF</option>
      </select>
      <Button
        icon={Download}
        variant="secondary"
        disabled={!rows.length}
        onClick={() => exportRows(title, rows, fmt)}
      >
        Export
      </Button>
    </div>
  )
}
function Report({ state, close }) {
  const { data, open, can } = useApp(),
    [pg, set] = useState(1),
    [q, search] = useState('')
  const map = new Map(data.companies.map((c) => [c.id, c.name]))
  const rows = state.rows
    .map((p) => ({
      Reference: p.id,
      Company: map.get(p.companyId),
      Date: date(p.verifiedAt || p.createdAt),
      Type: p.type,
      Status: p.status,
      Expected: p.expected,
      Received: paid(p) ? p.amount : 0,
      Creatons: p.creatonsShare || 0,
      Partner: p.partnerShare || 0,
    }))
    .filter((p) => Object.values(p).join(' ').toLowerCase().includes(q.toLowerCase()))
  return (
    <Modal title={state.title} subtitle={num(rows.length) + ' transactions'} width={1000} onClose={close}>
      <div className="stack">
        <div className="toolbar">
          <Search
            value={q}
            onChange={(v) => {
              search(v)
              set(1)
            }}
            placeholder="Search transactions…"
          />
          {can('revenue', 'export') && <ExportButtons rows={rows} title={state.title} />}
        </div>
        {!rows.length ? (
          <Empty />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Expected</th>
                  <th>Received</th>
                  <th>Creatons</th>
                  <th>Partner</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(10 * pg - 10, pg * 10).map((r) => (
                  <tr key={r.Reference}>
                    <td>
                      <button
                        className="link"
                        onClick={() => {
                          close()
                          open('payment', { id: r.Reference })
                        }}
                      >
                        {r.Company || r.Reference}
                      </button>
                      <div className="muted small">{r.Reference}</div>
                    </td>
                    <td>{r.Date}</td>
                    <td>
                      <Badge status={r.Status} />
                    </td>
                    {['Expected', 'Received', 'Creatons', 'Partner'].map((k) => (
                      <td key={k}>{money(r[k])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager total={rows.length} page={pg} size={10} onChange={set} />
      </div>
    </Modal>
  )
}
function Breakdown({ model, report }) {
  const { data, go } = useApp(),
    [group, set] = useState('Source'),
    { all, companies, payments } = model
  const choices = [
    'Source',
    'Payment type',
    'Partner',
    'Package',
    'State',
    'District',
    'PIN code',
    'Registration month',
    'Renewal month',
    'Status',
  ]
  const map = new Map(all.map((c) => [c.id, c])),
    partners = new Map(data.partners.map((x) => [x.id, x.name]))
  const isCompany = ['Registration month', 'Renewal month', 'Status', 'Package'].includes(group)
  const sets = Object.groupBy(isCompany ? companies : payments.filter(paid), (o) => {
    const c = isCompany ? o : map.get(o.companyId)
    return (
      {
        Source: c.partnerId ? 'White-label' : 'Direct',
        Partner: partners.get(c.partnerId) || 'Direct',
        'Payment type': o.type,
        Package: c.package,
        State: c.state,
        District: c.district,
        'PIN code': c.pin,
        'Registration month': c.createdAt?.slice(0, 7),
        'Renewal month': c.expiry?.slice(0, 7),
        Status: c.status,
      }[group] || 'Unassigned'
    )
  })
  const rows = Object.entries(sets)
    .map(([k, v]) => ({ k, v, n: isCompany ? v.length : sum(v, (p) => p.amount) }))
    .sort((a, b) => b.n - a.n)
  return (
    <Card
      title={isCompany ? 'Company distribution' : 'Revenue distribution'}
      actions={<SelectButton value={group} options={choices} label="Group by" onChange={set} />}
    >
      <div className="stack breakdown">
        {rows.map(({ k, v, n }) => (
          <button key={k} onClick={() => (isCompany ? drill(go, v) : report(k, v))}>
            <div className="between">
              <span>{k}</span>
              <b>{isCompany ? num(n) : money(n)}</b>
            </div>
            <div>
              <i style={{ width: (100 * n) / rows[0].n + '%' }} />
            </div>
          </button>
        ))}
        {!rows.length && <Empty />}
      </div>
    </Card>
  )
}
function Overview({ finance }) {
  const { data, go, open, can } = useApp()
  const [filters, setFilters] = useState({}),
    [range, setRange] = useState('All time'),
    [detail, setDetail] = useState(null)
  const model = useMemo(() => makeData(data, filters, range), [data, filters, range])
  const { companies, payments, docs, partners, eligible, from, to } = model
  const report = (title, rows) => setDetail({ title, rows })
  const h = +new Date().toLocaleString('en-GB', {
    hour: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Kolkata',
  })
  const filtered = !!Object.values(filters).filter(Boolean).length || range !== 'All time'
  const recent = data.logs
    .filter(
      (l) =>
        between(day(l.createdAt), from, to) &&
        (!filtered || eligible.has(l.companyId) || partners.some((p) => p.id === l.partnerId)),
    )
    .slice(0, 5)
  const soon = companies.filter((c) => daysTo(c.expiry) >= 0 && daysTo(c.expiry) <= 7)
  const canFinance = can('revenue', 'view') || can('payments', 'view')
  return (
    <div className="page dashboard">
      <div className="toolbar welcome">
        <div>
          {finance ? (
            <>
              <h1>Revenue & Analytics</h1>
              <p className="subtitle">Collections and revenue shares exclude refundable deposits.</p>
            </>
          ) : (
            <>
              <h1>
                Good {h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}, {data.user.name.split(' ')[0]}{' '}
                <span className="wave">👋</span>
              </h1>
              <p className="subtitle">Here’s what’s happening with Creatons today.</p>
            </>
          )}
        </div>
        <div className="row wrap">
          {finance ? (
            can('revenue', 'export') && (
              <ExportButtons
                rows={payments.map((p) => ({
                  Reference: p.id,
                  Company: p.companyId,
                  Date: date(p.createdAt),
                  Type: p.type,
                  Status: p.status,
                  Billed: p.expected,
                  Received: paid(p) ? p.amount : 0,
                  Creatons: p.creatonsShare,
                  Partner: p.partnerShare,
                }))}
              />
            )
          ) : (
            <>
              {can('partners', 'create') && (
                <Button variant="secondary" icon={Plus} onClick={() => go('partners', { add: 1 })}>
                  Add Partner
                </Button>
              )}
              {can('companies', 'create') && (
                <Button icon={Plus} onClick={() => go('companies', { add: 1 })}>
                  Add Company
                </Button>
              )}
            </>
          )}
        </div>
      </div>
      <FilterBar
        title={finance ? 'Financial overview' : 'Company overview'}
        {...{ filters, setFilters, range, setRange }}
      />
      {range !== 'All time' && (
        <div className="small muted period">
          {date(from)} – {date(to)} · Registrations and transactions during this period
        </div>
      )}
      {finance ? (
        <Financial model={model} report={report} />
      ) : (
        <div className="metric-grid">
          {statuses.map((s, i) => {
            const list = i ? companies.filter((c) => c.status === s) : companies
            return (
              <Metric
                key={s}
                list={list}
                i={i}
                to={to}
                onClick={() =>
                  filtered ? drill(go, list, i ? s : '') : go('companies', { status: i ? s : '' })
                }
              />
            )
          })}
        </div>
      )}
      <div className={'charts-grid ' + (!canFinance ? 'solo' : '')}>
        {canFinance && <Trend key={range} model={model} report={report} />}
        {finance ? <Breakdown model={model} report={report} /> : <Attention model={model} report={report} />}
      </div>
      {!finance && canFinance && (
        <>
          <div className="between">
            <h2>Financial overview</h2>
            <button className="dash-link" onClick={() => go('revenue')}>
              View analytics <ArrowRight size={15} />
            </button>
          </div>
          <Financial model={model} report={report} />
        </>
      )}
      {finance ? (
        <Card title="Collections by category">
          <div className="grid2">
            {[
              ['Direct companies', (p) => !data.companies.find((c) => c.id === p.companyId)?.partnerId],
              ['White-label companies', (p) => !!data.companies.find((c) => c.id === p.companyId)?.partnerId],
              ['Renewals', (p) => p.type === 'Renewal'],
              ['Referred companies', (p) => data.referrals.some((r) => r.referredId === p.companyId)],
              ['Discounts given', (p) => p.discount > 0, 'discount'],
              ['Onboarding', (p) => p.onboarding > 0, 'onboarding'],
            ].map(([name, f, k]) => {
              const r = payments.filter(paid).filter(f)
              return (
                <button className="between notice" key={name} onClick={() => report(name, r)}>
                  {name}
                  <b>{money(sum(r, (p) => p[k || 'amount']))}</b>
                </button>
              )
            })}
          </div>
        </Card>
      ) : (
        <div className="grid2">
          <Card
            title="Recent activity"
            actions={
              <button className="dash-link" onClick={() => go('logs')}>
                View logs <ArrowRight size={15} />
              </button>
            }
          >
            {recent.map((l) => (
              <div key={l.id} className="between event-row">
                <Activity size={17} />
                <span>{l.title}</span>
                <small className="muted">
                  {daysTo(l.createdAt) === 0 ? time(l.createdAt) : date(l.createdAt)}
                </small>
              </div>
            ))}
            {!recent.length && <Empty title="No recent activity" />}
          </Card>
          <Card
            title={
              <span className="row">
                <img width={32} src="/swift.svg" alt="" />
                SWIFT Insights
              </span>
            }
            actions={
              <button className="dash-link" onClick={() => open('swift')}>
                Ask SWIFT <Sparkles size={15} />
              </button>
            }
          >
            <div className="stack">
              <button className="between notice" onClick={() => drill(go, soon)}>
                {soon.length} subscriptions renew within 7 days <ChevronRight size={17} />
              </button>
              <button
                className="between notice"
                onClick={() => report('Outstanding', payments.filter(totalDue))}
              >
                {money(sum(payments, totalDue))} outstanding <ChevronRight size={17} />
              </button>
              <button className="between notice" onClick={() => go('partners')}>
                {
                  partners.filter(
                    (p) => model.all.filter((c) => c.partnerId === p.id).length >= p.capacity * 0.9,
                  ).length
                }{' '}
                partners at 90% capacity or higher <ChevronRight size={17} />
              </button>
            </div>
          </Card>
        </div>
      )}
      {detail && <Report state={detail} close={() => setDetail(null)} />}
    </div>
  )
}
export const Dashboard = () => <Overview />
export const Revenue = () => <Overview finance />
export function Referrals() {
  const { data, go, can } = useApp(),
    { referrals, companies, payments } = data
  const [q, search] = useState(''),
    [pg, set] = useState(1)
  const map = new Map(companies.map((c) => [c.id, c]))
  const filtered = referrals.filter((r) =>
    [map.get(r.companyId)?.name, map.get(r.referredId)?.name, map.get(r.companyId)?.referralCode, r.status]
      .join(' ')
      .toLowerCase()
      .includes(q.toLowerCase()),
  )
  const leaderboard = Object.entries(
    Object.groupBy(
      referrals.filter((r) => ['Earned', 'Redeemed'].includes(r.status)),
      (r) => r.companyId,
    ),
  )
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 5)
  const monthly = Object.entries(Object.groupBy(referrals, (r) => day(r.createdAt).slice(0, 7)))
    .sort()
    .slice(-12)
    .map(([k, a]) => ({ name: monthLabel(k + '-01'), Referrals: a.length }))
  return (
    <Page
      title="Referrals"
      subtitle={
        'Companies earn a ' +
        data.settings.referral.percent +
        '% renewal discount for each eligible referral.'
      }
      actions={
        can('settings', 'edit') && (
          <Button variant="secondary" onClick={() => go('settings', { tab: 'Referrals' })}>
            Referral settings
          </Button>
        )
      }
    >
      <Stats
        items={[
          { label: 'Total referrals', value: referrals.length },
          {
            label: 'Successful',
            value: referrals.filter((r) => ['Earned', 'Redeemed'].includes(r.status)).length,
          },
          { label: 'Pending', value: referrals.filter((r) => r.status === 'Pending').length },
          {
            label: 'Revenue',
            value: money(
              sum(
                payments.filter((p) => paid(p) && referrals.some((r) => p.companyId === r.referredId)),
                (p) => p.amount,
              ),
            ),
          },
          {
            label: 'Rewards used',
            value: money(
              sum(
                referrals.filter((r) => r.status === 'Redeemed'),
                (r) => r.amount,
              ),
            ),
          },
        ]}
      />
      <div className="grid2">
        <Card title="Monthly referral growth">
          <div style={{ height: 218 }}>
            <ResponsiveContainer>
              <BarChart data={monthly}>
                <XAxis dataKey="name" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis width={28} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'var(--card)' }} />
                <Bar dataKey="Referrals" fill="var(--primary)" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Top referring companies">
          {leaderboard.map(([id, a]) => (
            <button key={id} className="between event-row" onClick={() => go('companies', { id })}>
              <Avatar name={map.get(id)?.name} size={28} />
              <span>{map.get(id)?.name}</span>
              <b>{a.length}</b>
            </button>
          ))}
          {!leaderboard.length && <Empty />}
        </Card>
      </div>
      <Card
        title="Referral history"
        actions={
          <Search
            value={q}
            onChange={(v) => {
              search(v)
              set(1)
            }}
          />
        }
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {['Referrer', 'Code', 'Referred company', 'Date', 'Reward', 'Status'].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(pg * 10 - 10, pg * 10).map((r) => (
                <tr key={r.id}>
                  <td>
                    <button
                      className="link"
                      onClick={() => go('companies', { id: r.companyId, tab: 'Referrals' })}
                    >
                      {map.get(r.companyId)?.name}
                    </button>
                  </td>
                  <td>{map.get(r.companyId)?.referralCode}</td>
                  <td>{map.get(r.referredId)?.name}</td>
                  <td>{date(r.createdAt)}</td>
                  <td>
                    {r.percent}% · {money(r.amount)}
                  </td>
                  <td>
                    <Badge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && <Empty />}
        <Pager page={pg} size={10} total={filtered.length} onChange={set} />
      </Card>
    </Page>
  )
}
