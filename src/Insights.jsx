import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BellRing,
  Building2,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  CreditCard,
  Download,
  FileCheck,
  Gift,
  Handshake,
  History,
  IndianRupee,
  Mail,
  MailOpen,
  MessageSquare,
  Scale,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  UsersRound,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  useApp,
  Button,
  IconBtn,
  Card,
  Drawer,
  Page,
  Empty,
  Pager,
  Tabs,
  Search,
  day,
  date,
  time,
  today,
  daysTo,
  shiftDay,
  money,
  num,
  exportRows,
  sum,
  totalDue,
} from './ui'
import './insights.css'

const kinds = {
  Payments: [CreditCard, 'payments'],
  Companies: [Building2, 'companies'],
  'White Labels': [Handshake, 'partners'],
  Renewals: [CalendarClock, 'companies'],
  Compliance: [FileCheck, 'compliance'],
  Referrals: [Gift, 'companies'],
  Security: [ShieldCheck, 'admins'],
  'SWIFT AI': [Sparkles, null],
}
const priority = { high: 'High priority', medium: 'Medium priority', low: 'Low priority' }
const active = (n) => !n.archived && !(Date.parse(n.snoozeUntil) > Date.now())
const groupTitle = (stamp) =>
  daysTo(stamp) === 0 ? 'Today' : daysTo(stamp) === -1 ? 'Yesterday' : date(stamp)

function notificationAction(n, { can, go, open }) {
  const allowed = (area) => can(area, 'view')
  if (n.category === 'Compliance' && allowed('compliance'))
    return ['View certificates', () => go('compliance', { q: n.companyId })]
  if (n.paymentId && allowed('payments'))
    return ['Review payment', () => open('payment', { id: n.paymentId })]
  if (n.partnerId && /settlement/i.test(n.title) && allowed('wallets'))
    return ['Open wallet', () => go('wallets', { id: n.partnerId })]
  if (n.partnerId && allowed('partners')) return ['View partner', () => go('partners', { id: n.partnerId })]
  if (n.companyId && allowed('companies')) return ['View company', () => go('companies', { id: n.companyId })]
  if (n.category === 'SWIFT AI') return ['Ask SWIFT', () => open('swift')]
  const shortcuts = {
    Payments: ['View payments', 'payments'],
    Companies: ['View companies', 'companies'],
    Referrals: ['View referrals', 'referrals'],
    Renewals: ['View renewals', 'subscriptions'],
    'White Labels': ['View partners', 'partners'],
    Security: ['Review activity', 'logs'],
  }
  const entry = shortcuts[n.category]
  const area = kinds[n.category]?.[1]
  if (entry && (n.category === 'Security' || allowed(area))) return [entry[0], () => go(entry[1])]
  return null
}

function Notice({ item: n }) {
  const app = useApp()
  const [snoozing, setSnoozing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [Icon] = kinds[n.category] || [Bell]
  const action = notificationAction(n, app)
  const snoozed = Date.parse(n.snoozeUntil) > Date.now()
  async function save(changes, after) {
    if (busy) return
    setBusy(true)
    try {
      await app.act('save', { entity: 'notifications', record: { id: n.id, ...changes } })
      setSnoozing(false)
      after?.()
    } catch {
    } finally {
      setBusy(false)
    }
  }
  return (
    <article className={'in-entry ' + (n.read ? '' : 'in-unread')} aria-label={n.title}>
      <span className={'in-type in-' + n.priority}>
        <Icon size={19} />
      </span>
      <div className="in-details">
        <div className="between">
          <span className="small muted">
            {n.category} · {time(n.createdAt)}
          </span>
          <span className={'in-priority in-' + n.priority}>{priority[n.priority]}</span>
        </div>
        <h3>
          {!n.read && <i title="Unread" />}
          {n.title}
        </h3>
        <p>{n.message}</p>
        {snoozed && (
          <p>
            Snoozed until {date(n.snoozeUntil)} at {time(n.snoozeUntil)}
          </p>
        )}
        <div className="between wrap in-actions">
          {action && (
            <button
              className="link row"
              disabled={busy}
              onClick={() => (n.read ? action[1]() : save({ read: true }, action[1]))}
            >
              {action[0]} <ArrowRight size={14} />
            </button>
          )}
          <div className="row">
            <IconBtn
              label={n.read ? 'Mark as unread' : 'Mark as read'}
              icon={n.read ? Mail : MailOpen}
              disabled={busy}
              onClick={() => save({ read: !n.read })}
            />
            {!n.archived && (
              <IconBtn
                label={snoozed ? 'Unsnooze' : 'Snooze'}
                icon={Clock3}
                disabled={busy}
                onClick={() => (snoozed ? save({ snoozeUntil: '' }) : setSnoozing(!snoozing))}
              />
            )}
            <IconBtn
              label={n.archived ? 'Restore' : 'Archive'}
              icon={n.archived ? ArchiveRestore : Archive}
              disabled={busy}
              onClick={() => save({ archived: !n.archived, snoozeUntil: '' })}
            />
          </div>
        </div>
        {snoozing && (
          <div className="row wrap in-snooze">
            {[
              ['1 hour', 1],
              ['4 hours', 4],
              ['1 day', 24],
              ['1 week', 168],
            ].map(([label, h]) => (
              <Button
                variant="secondary"
                size="sm"
                key={label}
                disabled={busy}
                onClick={() => save({ snoozeUntil: new Date(Date.now() + h * 3600000).toISOString() })}
              >
                {label}
              </Button>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}

export function Notifications({ drawer = false }) {
  const { data, close, act, toast, go, can } = useApp()
  const [tab, setTab] = useState('All')
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  const notes = data.notifications
  const unread = notes.filter((n) => active(n) && !n.read).length
  const rows = notes.filter(
    (n) =>
      (tab === 'Archived'
        ? n.archived
        : tab === 'Snoozed'
          ? !n.archived && !active(n)
          : active(n) && (tab !== 'Unread' || !n.read)) &&
      (!category || n.category === category) &&
      [n.title, n.message, n.category].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  const size = drawer ? 8 : 12
  const current = Math.max(1, Math.min(page, Math.ceil(rows.length / size)))
  const shown = rows.slice((current - 1) * size, current * size)
  async function markRead() {
    setBusy(true)
    try {
      await act('readAll')
      toast('All notifications marked as read')
    } catch {
    } finally {
      setBusy(false)
    }
  }
  const header = (
    <Button
      variant="ghost"
      size="sm"
      icon={CheckCheck}
      loading={busy}
      disabled={!notes.some((n) => !n.read)}
      onClick={markRead}
    >
      Mark all as read
    </Button>
  )
  const filters = (
    <div className="stack in-filters">
      <Tabs
        items={['All', 'Unread', 'Snoozed', 'Archived']}
        value={tab}
        onChange={(t) => {
          setTab(t)
          setPage(1)
        }}
      />
      <div className="toolbar">
        {!drawer && (
          <Search
            placeholder="Search notifications"
            value={query}
            onChange={(q) => {
              setQuery(q)
              setPage(1)
            }}
          />
        )}
        <select
          aria-label="Notification category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All categories</option>
          {Object.entries(kinds)
            .filter(([, [, area]]) => !area || can(area, 'view'))
            .map(([name]) => (
              <option key={name} value={name}>
                {name === 'SWIFT AI' ? 'SWIFT AI Insights' : name}
              </option>
            ))}
        </select>
        {drawer && header}
      </div>
    </div>
  )
  const feed = (
    <div className="in-feed">
      {shown.length === 0 ? (
        <Empty
          title={tab === 'Unread' ? 'You’re all caught up' : 'No notifications here'}
          text={query || category ? 'Try another category or search.' : undefined}
        />
      ) : (
        shown.map((n, i) => (
          <div key={n.id}>
            {(i === 0 || day(n.createdAt) !== day(shown[i - 1].createdAt)) && (
              <h3 className="in-day">{groupTitle(n.createdAt)}</h3>
            )}
            <Notice item={n} />
          </div>
        ))
      )}
      {rows.length > size && <Pager size={size} page={current} total={rows.length} onChange={setPage} />}
    </div>
  )
  const subtitle = unread === 0 ? 'No unread notifications' : num(unread) + ' unread'
  if (drawer)
    return (
      <Drawer
        title="Notifications"
        subtitle={subtitle}
        onClose={close}
        width={505}
        footer={
          <Button variant="secondary" icon={ArrowUpRight} onClick={() => go('notifications')}>
            View notification centre
          </Button>
        }
      >
        {filters}
        {feed}
      </Drawer>
    )
  return (
    <Page
      title="Notifications"
      subtitle={subtitle}
      actions={
        <>
          {header}
          {can('settings', 'view') && (
            <Button
              variant="secondary"
              icon={Settings2}
              onClick={() => go('settings', { tab: 'Communications' })}
            >
              Preferences
            </Button>
          )}
        </>
      }
    >
      <Card>
        {filters}
        {feed}
      </Card>
    </Page>
  )
}

export function Logs() {
  const { data, go, can, route, open } = useApp()
  const [query, setQuery] = useState(route.q || '')
  const [actor, setActor] = useState('')
  const [period, setPeriod] = useState('')
  const [page, setPage] = useState(1)
  const actors = Array.from(new Set(data.logs.map((l) => l.actor).filter(Boolean))).sort()
  const rows = data.logs.filter(
    (l) =>
      (!actor || actor === l.actor) &&
      (!period || daysTo(l.createdAt) > -Number(period)) &&
      (!route.adminId || l.adminId === route.adminId) &&
      [l.title, l.message, l.actor, l.companyId, l.partnerId, l.paymentId, l.id]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  const current = Math.max(1, Math.min(page, Math.ceil(rows.length / 15)))
  const reset = (set, v) => {
    set(v)
    setPage(1)
  }
  const download = () =>
    exportRows(
      'Activity logs',
      rows.map((l) => ({
        ID: l.id,
        Date: date(l.createdAt),
        'Time (IST)': time(l.createdAt),
        Actor: l.actor,
        Activity: l.title,
        Detail: l.message,
        Reference: l.paymentId || l.companyId || l.partnerId || '',
      })),
    )
  const jump = (l) =>
    l.paymentId && can('payments', 'view')
      ? () => open('payment', { id: l.paymentId })
      : l.companyId && can('companies', 'view')
        ? () => go('companies', { id: l.companyId })
        : l.partnerId && can('partners', 'view')
          ? () => go('partners', { id: l.partnerId })
          : null
  return (
    <Page
      title="Activity logs"
      subtitle="Review account changes and financial activity in Indian Standard Time."
      actions={
        can('admins', 'export') && (
          <Button variant="secondary" icon={Download} disabled={!rows.length} onClick={download}>
            Export CSV
          </Button>
        )
      }
    >
      <Card>
        <div className="stack">
          {route.adminId && (
            <div className="notice between wrap">
              Filtered by administrator {route.adminId}
              <button className="link" onClick={() => go('logs')}>
                Clear filter
              </button>
            </div>
          )}
          <div className="toolbar">
            <Search
              value={query}
              placeholder="Search activity, names or IDs"
              onChange={(q) => reset(setQuery, q)}
            />
            <div className="row wrap">
              <select
                aria-label="Filter by actor"
                value={actor}
                onChange={(e) => reset(setActor, e.target.value)}
              >
                <option value="">All users</option>
                {actors.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
              <select
                aria-label="Activity period"
                value={period}
                onChange={(e) => reset(setPeriod, e.target.value)}
              >
                <option value="">All time</option>
                <option value="1">Today</option>
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
              </select>
            </div>
          </div>
          {!rows.length ? (
            <Empty title="No activity found" text="Entries appear for actions you have access to." />
          ) : (
            <>
              <div className="table-wrap">
                <table className="in-logs">
                  <thead>
                    <tr>
                      <th>Date &amp; time</th>
                      <th>Activity</th>
                      <th>Performed by</th>
                      <th>Reference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice((current - 1) * 15, current * 15).map((l) => (
                      <tr key={l.id}>
                        <td>
                          {date(l.createdAt)}
                          <div className="muted small">{time(l.createdAt)}</div>
                        </td>
                        <td>
                          <b>{l.title}</b>
                          <div className="muted">{l.message}</div>
                        </td>
                        <td>{l.actor}</td>
                        <td>
                          {jump(l) ? (
                            <button className="link row" onClick={jump(l)}>
                              {l.paymentId || l.companyId || l.partnerId}
                              <ArrowUpRight size={14} />
                            </button>
                          ) : (
                            l.id
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={current} total={rows.length} size={15} onChange={setPage} />
            </>
          )}
        </div>
      </Card>
    </Page>
  )
}

import {
  AlertTriangle as AuditAlertIcon,
  CheckCircle2 as AuditOkIcon,
  Cpu as AuditCpuIcon,
  Globe as AuditGlobeIcon,
  KeyRound as AuditKeyIcon,
  Layers as AuditLayersIcon,
  LogIn as AuditLogInIcon,
  LogOut as AuditLogOutIcon,
  MapPin as AuditMapPinIcon,
  Monitor as AuditMonitorIcon,
  ShieldAlert as AuditShieldAlertIcon,
  Smartphone as AuditPhoneIcon,
  Wifi as AuditWifiIcon,
  X as AuditCloseIcon,
  XCircle as AuditFailIcon,
} from 'lucide-react'
import { Avatar as AuditAvatar, Badge as AuditBadge, Stats as AuditStats } from './ui'

const AUTH_ACTION_RE = /^(Signed in|Sign-in failed|Signed out|Two-factor verification required|Two-factor code rejected|Master sign-in)/i

function exactIstTime(v) {
  const d = new Date(v)
  if (isNaN(+d)) return '—'
  return d.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
}

function istHourBucket(v) {
  const d = new Date(v)
  if (isNaN(+d)) return -1
  const h = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      hour12: false,
    }).format(d),
  )
  return Number.isFinite(h) ? h % 24 : -1
}

function classifyAuthOutcome(entry) {
  const outcome = String(entry?.meta?.outcome || '').toLowerCase()
  const title = String(entry?.title || '').toLowerCase()
  if (outcome === 'failed' || /failed|rejected/i.test(title)) return 'Failed'
  if (outcome === 'challenge' || outcome === '2fa required' || /verification required|challenge/i.test(title)) return '2FA'
  if (outcome === 'signed out' || outcome === 'logout' || /signed out/i.test(title)) return 'Signed Out'
  return 'Success'
}

function outcomeBadgeStatus(kind) {
  if (kind === 'Success') return 'Verified'
  if (kind === '2FA') return 'Pending'
  if (kind === 'Failed') return 'Rejected'
  return 'Signed Out'
}

function authMethodLabel(method = '') {
  return (
    {
      'password+totp': 'Password + Authenticator TOTP',
      password: 'Password',
      master: 'Master Override',
      session: 'Active Session',
      '2fa-pending': 'Password (2FA Pending)',
    }[String(method).toLowerCase()] ||
    method ||
    'Session Auth'
  )
}

function AuditChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload || {}
  return (
    <div className="audit-tip">
      <strong>{row.fullLabel || label}</strong>
      <div className="audit-tip-grid">
        <span className="ok">Success: {row.Success || 0}</span>
        <span className="warn">2FA: {row['2FA'] || 0}</span>
        <span className="bad">Failed: {row.Failed || 0}</span>
        <span className="info">Signed Out: {row['Signed Out'] || 0}</span>
      </div>
      <div className="muted small">
        {row.uniqueIps || 0} unique IP{row.uniqueIps === 1 ? '' : 's'}
        {row.locations ? ' · ' + row.locations : ''} · Click bar to filter
      </div>
    </div>
  )
}

export function AuditLogs() {
  const { data } = useApp()
  const [q, setQ] = useState('')
  const [actor, setActor] = useState('')
  const [outcomeTab, setOutcomeTab] = useState('All')
  const [period, setPeriod] = useState('30d')
  const [chartMode, setChartMode] = useState('daily')
  const [viewMode, setViewMode] = useState('timeline')
  const [selectedBucket, setSelectedBucket] = useState(null)
  const [inspected, setInspected] = useState(null)
  const [page, setPage] = useState(1)

  const authLogs = useMemo(
    () =>
      (data.logs || []).filter(
        (l) => l.category === 'auth' || AUTH_ACTION_RE.test(String(l.title || '')),
      ),
    [data.logs],
  )

  const actors = useMemo(
    () => [...new Set(authLogs.map((l) => l.actor).filter(Boolean))],
    [authLogs],
  )

  const periodCutoff = useMemo(() => {
    const now = Date.now()
    if (period === '24h') return now - 24 * 3600 * 1000
    if (period === '7d') return now - 7 * 86400 * 1000
    if (period === '30d') return now - 30 * 86400 * 1000
    return 0
  }, [period])

  const periodFiltered = useMemo(
    () =>
      authLogs.filter((l) => {
        if (!periodCutoff) return true
        const ts = Date.parse(l.createdAt)
        return isNaN(ts) || ts >= periodCutoff
      }),
    [authLogs, periodCutoff],
  )

  const kpis = useMemo(() => {
    let ok = 0,
      mfa = 0,
      fail = 0
    const ips = new Set()
    for (const l of periodFiltered) {
      const k = classifyAuthOutcome(l)
      if (k === 'Success') ok++
      else if (k === '2FA') mfa++
      else if (k === 'Failed') fail++
      if (l.meta?.ip) ips.add(l.meta.ip)
    }
    return { total: periodFiltered.length, ok, mfa, fail, uniqueIps: ips.size }
  }, [periodFiltered])

  const chartData = useMemo(() => {
    if (chartMode === 'hourly') {
      const buckets = Array.from({ length: 24 }, (_, hr) => ({
        key: String(hr).padStart(2, '0'),
        label: `${String(hr).padStart(2, '0')}:00`,
        fullLabel: `${String(hr).padStart(2, '0')}:00 – ${String(hr).padStart(2, '0')}:59 IST`,
        Success: 0,
        '2FA': 0,
        Failed: 0,
        'Signed Out': 0,
        ips: new Set(),
        locs: new Set(),
      }))
      for (const l of periodFiltered) {
        const h = istHourBucket(l.createdAt)
        if (h < 0) continue
        const b = buckets[h]
        b[classifyAuthOutcome(l)]++
        if (l.meta?.ip) b.ips.add(l.meta.ip)
        if (l.meta?.location) b.locs.add(l.meta.location)
      }
      return buckets.map((b) => ({
        ...b,
        uniqueIps: b.ips.size,
        locations: [...b.locs].slice(0, 2).join(', '),
      }))
    }

    const daysCount = period === '7d' ? 7 : 14
    const endDay = today()
    const map = new Map()
    for (let i = daysCount - 1; i >= 0; i--) {
      const dKey = shiftDay(-i, endDay)
      map.set(dKey, {
        key: dKey,
        label: date(dKey).slice(0, 5),
        fullLabel: date(dKey),
        Success: 0,
        '2FA': 0,
        Failed: 0,
        'Signed Out': 0,
        ips: new Set(),
        locs: new Set(),
      })
    }
    for (const l of periodFiltered) {
      const dKey = day(l.createdAt)
      if (!map.has(dKey)) {
        if (period === 'all' && dKey) {
          map.set(dKey, {
            key: dKey,
            label: date(dKey).slice(0, 5),
            fullLabel: date(dKey),
            Success: 0,
            '2FA': 0,
            Failed: 0,
            'Signed Out': 0,
            ips: new Set(),
            locs: new Set(),
          })
        } else {
          continue
        }
      }
      const b = map.get(dKey)
      b[classifyAuthOutcome(l)]++
      if (l.meta?.ip) b.ips.add(l.meta.ip)
      if (l.meta?.location) b.locs.add(l.meta.location)
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, b]) => ({
        ...b,
        uniqueIps: b.ips.size,
        locations: [...b.locs].slice(0, 2).join(', '),
      }))
  }, [periodFiltered, chartMode, period])

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return periodFiltered.filter((l) => {
      const kind = classifyAuthOutcome(l)
      if (outcomeTab !== 'All' && kind !== outcomeTab) return false
      if (actor && l.actor !== actor) return false
      if (selectedBucket) {
        if (selectedBucket.mode === 'daily' && day(l.createdAt) !== selectedBucket.key) return false
        if (
          selectedBucket.mode === 'hourly' &&
          String(istHourBucket(l.createdAt)).padStart(2, '0') !== selectedBucket.key
        )
          return false
      }
      if (!query) return true
      const m = l.meta || {}
      return [
        l.id,
        l.actor,
        l.title,
        l.message,
        m.role,
        m.email,
        m.ip,
        m.location,
        m.mac,
        m.macNote,
        m.hostname,
        m.os,
        m.browser,
        m.deviceType,
        m.screen,
        m.timezone,
        m.method,
        m.reason,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(query))
    })
  }, [periodFiltered, outcomeTab, actor, selectedBucket, q])

  const size = viewMode === 'timeline' ? 12 : 15
  const pagesCount = Math.max(1, Math.ceil(filtered.length / size))
  const current = Math.min(page, pagesCount)
  const visible = filtered.slice((current - 1) * size, current * size)

  function handleBarClick(state) {
    const entry = state?.activePayload?.[0]?.payload
    if (!entry?.key) return
    setSelectedBucket((prev) =>
      prev && prev.mode === chartMode && prev.key === entry.key
        ? null
        : { mode: chartMode, key: entry.key, label: entry.fullLabel || entry.label },
    )
    setPage(1)
  }

  function exportAuditCsv() {
    exportRows(
      'audit-logs.csv',
      filtered.map((l) => {
        const m = l.meta || {}
        return {
          ID: l.id || '',
          Date: date(l.createdAt),
          Time_IST: exactIstTime(l.createdAt),
          Actor: l.actor || '',
          Role: m.role || '',
          Email: m.email || '',
          Event: l.title || '',
          Outcome: classifyAuthOutcome(l),
          Method: authMethodLabel(m.method),
          IP_Address: m.ip || '',
          Location: m.location || '',
          Timezone: m.timezone || '',
          MAC_Address: m.mac || '',
          MAC_Scope: m.macNote || '',
          Host: m.hostname || '',
          OS: m.os || '',
          Browser: m.browser || '',
          Device: m.deviceType || '',
          Screen: m.screen || '',
          CPU_Cores: m.cores || '',
          Memory_GB: m.memoryGb || '',
          Connection: m.connection || '',
          Detail: l.message || '',
          Reason: m.reason || '',
        }
      }),
    )
  }

  const statItems = [
    {
      label: 'Total Auth Events',
      value: num(kpis.total),
      icon: ShieldCheck,
      onClick: () => {
        setOutcomeTab('All')
        setPage(1)
      },
    },
    {
      label: 'Successful Sign-ins',
      value: num(kpis.ok),
      icon: AuditOkIcon,
      onClick: () => {
        setOutcomeTab('Success')
        setPage(1)
      },
    },
    {
      label: '2FA Challenges',
      value: num(kpis.mfa),
      icon: AuditKeyIcon,
      onClick: () => {
        setOutcomeTab('2FA')
        setPage(1)
      },
    },
    {
      label: 'Failed Attempts',
      value: num(kpis.fail),
      icon: AuditShieldAlertIcon,
      onClick: () => {
        setOutcomeTab('Failed')
        setPage(1)
      },
    },
    {
      label: 'Unique System IPs',
      value: num(kpis.uniqueIps),
      icon: AuditGlobeIcon,
    },
  ]

  const meta = inspected?.meta || {}
  const hasTelemetry = !!(
    meta.ip ||
    meta.location ||
    meta.mac ||
    meta.os ||
    meta.browser ||
    meta.userAgent
  )

  return (
    <Page
      title="Audit Logs"
      subtitle="Authentication timeline, geolocation, network IP/MAC telemetry, and device fingerprints"
      actions={
        <Button icon={Download} onClick={exportAuditCsv} disabled={!filtered.length}>
          Export CSV
        </Button>
      }
    >
      <AuditStats items={statItems} />

      <Card className="audit-chart-card">
        <div className="between wrap gap-sm">
          <div>
            <h3>Login &amp; Security Timeline</h3>
            <p className="muted small">
              Interactive authentication activity across time — click any bar to filter events below
            </p>
          </div>
          <div className="row wrap gap-xs">
            {selectedBucket && (
              <button
                type="button"
                className="audit-chip active"
                onClick={() => setSelectedBucket(null)}
              >
                Filtered: {selectedBucket.label}
                <AuditCloseIcon size={13} />
              </button>
            )}
            <Tabs
              items={['Daily', 'Hourly (IST)']}
              value={chartMode === 'daily' ? 'Daily' : 'Hourly (IST)'}
              onChange={(v) => {
                setChartMode(v === 'Daily' ? 'daily' : 'hourly')
                setSelectedBucket(null)
              }}
            />
          </div>
        </div>

        <div className="audit-chart-wrap">
          <ResponsiveContainer width="100%" height={235}>
            <BarChart data={chartData} onClick={handleBarClick} barCategoryGap="24%">
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--line)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} width={30} />
              <Tooltip content={<AuditChartTooltip />} cursor={{ fill: 'rgba(130, 56, 86, 0.08)' }} />
              <Bar dataKey="Success" stackId="auth" fill="#15803d" radius={[0, 0, 0, 0]} cursor="pointer" />
              <Bar dataKey="2FA" stackId="auth" fill="#d97706" radius={[0, 0, 0, 0]} cursor="pointer" />
              <Bar dataKey="Failed" stackId="auth" fill="#dc2626" radius={[0, 0, 0, 0]} cursor="pointer" />
              <Bar dataKey="Signed Out" stackId="auth" fill="#2563eb" radius={[4, 4, 0, 0]} cursor="pointer" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="audit-legend row wrap muted small">
          <span><i className="dot ok" /> Signed In</span>
          <span><i className="dot warn" /> 2FA Challenge</span>
          <span><i className="dot bad" /> Failed / Rejected</span>
          <span><i className="dot info" /> Signed Out</span>
        </div>
      </Card>

      <Card>
        <div className="audit-toolbar between wrap">
          <Tabs
            items={['All', 'Success', '2FA', 'Failed', 'Signed Out']}
            value={outcomeTab}
            onChange={(v) => {
              setOutcomeTab(v)
              setPage(1)
            }}
          />
          <div className="row wrap gap-xs">
            <div className="audit-view-toggle">
              <button
                type="button"
                className={viewMode === 'timeline' ? 'selected' : ''}
                onClick={() => {
                  setViewMode('timeline')
                  setPage(1)
                }}
              >
                <Clock3 size={14} /> Timeline
              </button>
              <button
                type="button"
                className={viewMode === 'table' ? 'selected' : ''}
                onClick={() => {
                  setViewMode('table')
                  setPage(1)
                }}
              >
                <AuditLayersIcon size={14} /> Table
              </button>
            </div>
          </div>
        </div>

        <div className="toolbar wrap" style={{ marginTop: 12 }}>
          <Search
            value={q}
            onChange={(v) => {
              setQ(v)
              setPage(1)
            }}
            placeholder="Search user, IP, location, MAC, OS, browser…"
          />
          <select
            aria-label="Filter by actor"
            value={actor}
            onChange={(e) => {
              setActor(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All users</option>
            {actors.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by time period"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value)
              setSelectedBucket(null)
              setPage(1)
            }}
          >
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="all">All recorded events</option>
          </select>
        </div>

        {!visible.length ? (
          <Empty
            title="No authentication events match"
            text="Sign-in, 2FA, failed attempts, and sign-out events with system telemetry will appear here."
          />
        ) : viewMode === 'timeline' ? (
          <>
            <div className="audit-timeline">
              {visible.map((l) => {
                const m = l.meta || {}
                const kind = classifyAuthOutcome(l)
                const tone =
                  kind === 'Success'
                    ? 'ok'
                    : kind === '2FA'
                      ? 'warn'
                      : kind === 'Failed'
                        ? 'bad'
                        : 'info'
                const NodeIcon =
                  kind === 'Success'
                    ? AuditLogInIcon
                    : kind === '2FA'
                      ? AuditKeyIcon
                      : kind === 'Failed'
                        ? AuditFailIcon
                        : AuditLogOutIcon
                return (
                  <div
                    key={l.id}
                    className={`audit-node ${tone}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => setInspected(l)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setInspected(l)
                      }
                    }}
                  >
                    <div className={`audit-marker ${tone}`}>
                      <NodeIcon size={15} />
                    </div>
                    <div className="audit-card">
                      <div className="between wrap gap-xs">
                        <div className="row gap-sm">
                          <AuditAvatar name={l.actor || m.email || '?'} size={34} />
                          <div>
                            <div className="row wrap gap-xs">
                              <strong>{l.title}</strong>
                              <AuditBadge status={outcomeBadgeStatus(kind)}>{kind}</AuditBadge>
                              {m.method && (
                                <span className="audit-pill subtle">{authMethodLabel(m.method)}</span>
                              )}
                            </div>
                            <div className="muted small">
                              {l.actor || 'Unknown'} · {m.email || l.message || '—'} · {m.role || 'User'}
                            </div>
                          </div>
                        </div>
                        <div className="audit-stamp">
                          <strong>{exactIstTime(l.createdAt)}</strong>
                          <span className="muted small">{date(l.createdAt)}</span>
                        </div>
                      </div>

                      <div className="audit-meta-row">
                        <span className="audit-pill">
                          <AuditMapPinIcon size={13} /> {m.location || 'Location pending'}
                        </span>
                        <span className="audit-pill mono">
                          <AuditGlobeIcon size={13} /> {m.ip || 'IP unavailable'}
                        </span>
                        <span className="audit-pill mono">
                          <AuditWifiIcon size={13} /> {m.mac || 'Remote / Browser-restricted'}
                        </span>
                        <span className="audit-pill">
                          {m.deviceType === 'Mobile' || m.deviceType === 'Tablet' ? (
                            <AuditPhoneIcon size={13} />
                          ) : (
                            <AuditMonitorIcon size={13} />
                          )}
                          {[m.os, m.browser].filter(Boolean).join(' · ') || 'System fingerprint not captured'}
                        </span>
                        {m.screen && (
                          <span className="audit-pill">
                            <AuditCpuIcon size={13} /> {m.screen}
                            {(m.cpuCores ?? m.cores) ? ` · ${m.cpuCores ?? m.cores} cores` : ''}
                          </span>
                        )}
                      </div>
                      {m.reason && (
                        <div className="audit-reason small">
                          <AuditAlertIcon size={13} /> {m.reason}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
            <Pager page={current} total={filtered.length} size={size} onChange={setPage} />
          </>
        ) : (
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table className="audit-table">
              <thead>
                <tr>
                  <th>Date &amp; Time (IST)</th>
                  <th>Actor</th>
                  <th>Event &amp; Method</th>
                  <th>Location &amp; IP</th>
                  <th>Device / OS / Browser</th>
                  <th>MAC / Hardware</th>
                  <th>Outcome</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((l) => {
                  const m = l.meta || {}
                  const kind = classifyAuthOutcome(l)
                  return (
                    <tr key={l.id} onClick={() => setInspected(l)} style={{ cursor: 'pointer' }}>
                      <td className="nowrap">
                        <div>{date(l.createdAt)}</div>
                        <small className="muted">{exactIstTime(l.createdAt)}</small>
                      </td>
                      <td>
                        <div><strong>{l.actor || '—'}</strong></div>
                        <small className="muted">{m.email || m.role || ''}</small>
                      </td>
                      <td>
                        <div>{l.title}</div>
                        <small className="muted">{m.method ? authMethodLabel(m.method) : m.role || ''}</small>
                      </td>
                      <td>
                        <div>{m.location || '—'}</div>
                        <small className="muted mono">{m.ip || '—'}</small>
                      </td>
                      <td>
                        <div>{[m.os, m.browser].filter(Boolean).join(' · ') || '—'}</div>
                        <small className="muted">
                          {[m.deviceType, m.screen].filter(Boolean).join(' · ') || 'Legacy entry'}
                        </small>
                      </td>
                      <td>
                        <div className="mono small">{m.mac || 'Browser-restricted'}</div>
                        <small className="muted">
                          {(m.cpuCores ?? m.cores) ? `${m.cpuCores ?? m.cores} CPU` : ''}
                          {m.memoryGb ? ` · ${m.memoryGb} GB` : ''}
                        </small>
                      </td>
                      <td>
                        <AuditBadge status={outcomeBadgeStatus(kind)}>{kind}</AuditBadge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <Pager page={current} total={filtered.length} size={size} onChange={setPage} />
          </div>
        )}
      </Card>

      {inspected && (
        <Drawer
          title={inspected.title}
          subtitle={`${date(inspected.createdAt)} at ${exactIstTime(inspected.createdAt)} IST · ${inspected.actor || 'Unknown user'}`}
          onClose={() => setInspected(null)}
        >
          <div className="stack">
            <div className="between wrap gap-xs">
              <div className="row gap-sm">
                <AuditAvatar name={inspected.actor || meta.email || '?'} size={42} />
                <div>
                  <strong>{inspected.actor || 'Unknown'}</strong>
                  <div className="muted small">
                    {meta.email || inspected.message || '—'} · {meta.role || 'Admin'}
                  </div>
                </div>
              </div>
              <AuditBadge status={outcomeBadgeStatus(classifyAuthOutcome(inspected))}>
                {classifyAuthOutcome(inspected)}
              </AuditBadge>
            </div>

            {!hasTelemetry && (
              <div className="audit-note">
                This log entry was recorded before full network/device telemetry was enabled.
              </div>
            )}

            <div className="audit-detail-section">
              <h4>Network &amp; Geolocation</h4>
              <dl className="audit-kv">
                <div><dt>IP Address</dt><dd className="mono">{meta.ip || 'Not captured'}</dd></div>
                <div><dt>Location</dt><dd>{meta.location || 'Not captured'}</dd></div>
                <div><dt>Client Timezone</dt><dd>{meta.timezone || 'Asia/Kolkata (default)'}</dd></div>
                <div>
                  <dt>MAC Address</dt>
                  <dd className="mono">{meta.mac || 'Browser-restricted (remote HTTP)'}</dd>
                </div>
                {meta.macNote && (
                  <div><dt>MAC Source / Scope</dt><dd>{meta.macNote}</dd></div>
                )}
                {meta.hostname && (
                  <div><dt>Host Machine</dt><dd className="mono">{meta.hostname}</dd></div>
                )}
                {meta.origin && (
                  <div><dt>Request Origin / Host</dt><dd className="mono">{meta.origin}</dd></div>
                )}
                {(meta.gps || meta.geoCoords) && (
                  <div>
                    <dt>GPS Coordinates</dt>
                    <dd className="mono">
                      {meta.gps || `${meta.geoCoords.lat}, ${meta.geoCoords.lon}`}
                      {meta.gpsAccuracy ? ` (±${meta.gpsAccuracy}m)` : ''}
                    </dd>
                  </div>
                )}
                <div><dt>Network Connection</dt><dd>{meta.connection || 'Not reported'}</dd></div>
              </dl>
            </div>

            <div className="audit-detail-section">
              <h4>System &amp; Browser Fingerprint</h4>
              <dl className="audit-kv">
                <div><dt>Operating System</dt><dd>{meta.os || meta.hostOs || 'Not captured'}</dd></div>
                {meta.hostOs && meta.os && meta.hostOs !== meta.os && (
                  <div><dt>Host OS</dt><dd>{meta.hostOs}</dd></div>
                )}
                <div><dt>Browser</dt><dd>{meta.browser || 'Not captured'}</dd></div>
                <div><dt>Device Type</dt><dd>{meta.deviceType || 'Not captured'}</dd></div>
                <div><dt>Screen Resolution</dt><dd>{meta.screen || 'Not reported'}</dd></div>
                <div><dt>CPU / Memory</dt><dd>{(meta.cpuCores ?? meta.cores) ? `${meta.cpuCores ?? meta.cores} cores` : '—'}{meta.memoryGb ? ` · ${meta.memoryGb} GB RAM` : ''}</dd></div>
                <div><dt>Locale</dt><dd>{meta.locale || meta.language || '—'}</dd></div>
                <div><dt>User-Agent</dt><dd className="mono small" style={{ wordBreak: 'break-word' }}>{meta.userAgent || 'Not captured'}</dd></div>
              </dl>
            </div>

            <div className="audit-detail-section">
              <h4>Authentication &amp; Session</h4>
              <dl className="audit-kv">
                <div><dt>Auth Method</dt><dd>{authMethodLabel(meta.method)}</dd></div>
                <div><dt>Outcome</dt><dd>{classifyAuthOutcome(inspected)}</dd></div>
                <div><dt>Summary</dt><dd>{inspected.message || '—'}</dd></div>
                <div><dt>Session Token Prefix</dt><dd className="mono">{meta.sessionPrefix || '—'}</dd></div>
                <div><dt>Audit Event ID</dt><dd className="mono">{inspected.id}</dd></div>
                {meta.reason && <div><dt>Reason</dt><dd className="bad">{meta.reason}</dd></div>}
              </dl>
            </div>
          </div>
        </Drawer>
      )}
    </Page>
  )
}

// The assistant recognises a finite set of business questions. All answer
// values come from the signed-in user's scoped state, never model estimates.
const prompts = [
  ['Today’s revenue', IndianRupee, 'finance'],
  ['Unpaid companies', UsersRound, 'finance'],
  ['Upcoming renewals', CalendarDays, 'companies'],
  ['Compare partners', Scale, 'partners'],
  ['Monthly report', ArrowDownToLine, 'finance'],
  ['Expiring certificates', FileCheck, 'compliance'],
  ['Pending payments', CreditCard, 'payments'],
  ['Revenue growth', TrendingUp, 'finance'],
]
const hasFinance = (can) => can('revenue', 'view') || can('payments', 'view')
const localDay = (value) => (value?.length > 10 ? day(value) : value)
const ym = (offset = 0) => {
  const [y, m] = today().split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + offset, 1)).toISOString().slice(0, 7)
}
const monthLabel = (key) =>
  new Date(key + '-01').toLocaleDateString('en-IN', {
    month: 'short',
    year: '2-digit',
    timeZone: 'Asia/Kolkata',
  })
function periodFor(q, fallback) {
  const t = today(),
    month = ym(),
    last = ym(-1),
    next = ym(1)
  const n = q.match(/(?:next|within) (\d+) days?/)
  if (n) return ['Next ' + n[1] + ' days', (v) => v >= t && v <= shiftDay(Math.min(3660, Number(n[1])))]
  if (q.includes('today')) return ['Today', (v) => v === t]
  if (q.includes('yesterday')) return ['Yesterday', (v) => v === shiftDay(-1)]
  if (q.includes('this week')) {
    const monday = shiftDay(-((new Date(t).getUTCDay() + 6) % 7))
    return ['This week', (v) => v >= monday && v <= shiftDay(6, monday)]
  }
  if (q.includes('next month')) return [monthLabel(next), (v) => v?.startsWith(next)]
  if (/this month|monthly/.test(q)) return [monthLabel(month), (v) => v?.startsWith(month)]
  if (q.includes('last month')) return [monthLabel(last), (v) => v?.startsWith(last)]
  if (fallback) return periodFor(fallback)
  return ['All time', () => true]
}

const safeQuery = (q) => q.replace(/[’']/g, '').toLowerCase().trim().replace(/\s+/g, ' ')
const blocked = { title: 'Access restricted', text: 'Your current role does not include these records.' }
const noIntent = {
  title: 'Try a specific business question',
  text: 'I can check revenue, deposits, partners, companies, payments, renewals and statutory certificates. Try one of the suggestions below.',
}

function answer(question, { data, go, open, can }) {
  const q = safeQuery(question)
  const { companies, partners, payments, documents, transactions } = data
  const finance = hasFinance(can)
  const area = can('revenue', 'view') ? 'revenue' : 'payments'
  const permitted = (key) => can(key, 'view')
  const jump = (label, key, args) => (permitted(key) ? [label, () => go(key, args)] : null)
  const byId = new Map(companies.map((c) => [c.id, c]))
  const companyName = (id) => byId.get(id)?.name || id
  const pin = q.match(/\b\d{6}\b/)?.[0]
  const places = [...new Set(companies.flatMap((c) => [c.city, c.district, c.state]).filter(Boolean))]
  const location = places.sort((a, b) => b.length - a.length).find((p) => q.includes(p.toLowerCase()))
  const allowedCompany = (c) =>
    (!pin || String(c.pin) === pin) && (!location || [c.city, c.district, c.state].includes(location))
  const where = [location, pin].filter(Boolean).join(' · ')
  const [period, during] = periodFor(q)
  const bills = payments.filter(
    (p) => p.type !== 'Deposit' && (!where || allowedCompany(byId.get(p.companyId) || {})),
  )
  const verified = bills.filter((p) => p.status === 'Verified')
  const dateOf = (p) => localDay(p.verifiedAt || p.createdAt)
  const companyRoute = (rows) => jump('View companies', 'companies', { ids: rows.map((c) => c.id).join(',') })
  if (!q) return noIntent
  if (/^(hi|hello|hey|help|what can you do)[!.?]*$/.test(q))
    return {
      title: 'How can I help?',
      text: 'Choose a suggestion, or ask about your companies, revenue, renewals or certificates.',
    }
  if (/^(approve|reject|suspend|activate|send|change|delete|transfer|refund|unlock|lock|update)\b/.test(q)) {
    const key = /price|pricing/.test(q)
      ? 'settings'
      : /partner/.test(q)
        ? 'partners'
        : /payment|refund|transfer/.test(q)
          ? 'payments'
          : 'companies'
    return {
      title: 'Review required',
      text: 'I can only read records. Open the relevant module to review and confirm any changes.',
      action: jump('Open ' + key, key),
    }
  }
  if (
    !where &&
    /\b(?:companies|payments|renewals|revenue|licen[cs]es|certificates) in [a-z]{2,}/.test(q) &&
    !/ in (the|this|last|next|my)\b/.test(q)
  )
    return {
      title: 'Location not found',
      text: 'Try a city, district, state or six-digit PIN code in your company directory.',
    }
  if (/deposit/.test(q)) {
    if (!permitted('wallets')) return blocked
    const records = transactions.filter(
      (t) =>
        t.status === 'Completed' &&
        ['Deposit', 'Refund'].includes(t.type) &&
        during(localDay(t.completedAt || t.createdAt)),
    )
    const gross = sum(records, (t) => (t.type === 'Deposit' ? t.amount : 0)),
      refunds = sum(records, (t) => (t.type === 'Refund' ? t.amount : 0))
    return {
      title: 'Refundable deposits',
      metric: money(gross),
      text:
        period +
        ' · ' +
        money(refunds) +
        ' refunded. Net deposits ' +
        money(gross - refunds) +
        '. Excluded from revenue.',
      action: jump('Open wallets', 'wallets'),
      area: 'wallets',
      rows: records.map((t) => ({ Partner: t.partnerId, Type: t.type, Amount: t.amount, Reference: t.id })),
    }
  }
  if (/(?:partner|white[ -]?label)/.test(q) && !/after partner|sharing|split|revenue share/.test(q)) {
    if (!permitted('partners') || !finance) return blocked
    const ids = new Map(companies.map((c) => [c.id, c.partnerId]))
    const totals = new Map()
    for (const p of verified.filter((x) => during(dateOf(x)))) {
      const id = p.partnerId || ids.get(p.companyId)
      if (id) totals.set(id, (totals.get(id) || 0) + p.amount)
    }
    const ranked = partners
      .map((p) => ({ ...p, value: totals.get(p.id) || 0 }))
      .sort((a, b) => b.value - a.value)
    const top = ranked[0],
      count = /five|\b5\b/.test(q) ? 5 : 3
    const selected = ranked.slice(0, count)
    return {
      title: 'Partner collections',
      metric: top?.value ? money(top.value) : undefined,
      text:
        (top?.value
          ? top.name + ' leads verified company collections.'
          : 'No verified partner collections in this period.') +
        ' ' +
        [period, where].filter(Boolean).join(' · '),
      action:
        ranked.length >= 2
          ? jump('Compare partners', 'partners', {
              compare: 1,
              top: count,
              ids: selected.map((p) => p.id).join(','),
            })
          : jump('Open partners', 'partners'),
      area: 'partners',
      rows: selected.map((p) => ({ Partner: p.name, Collected: p.value, Status: p.status, ID: p.id })),
      onRow: (r) => go('partners', { id: r.ID }),
      chart: 'bar',
      series: selected.map((p, i) => ({ label: '#' + (i + 1), value: p.value, name: p.name })),
    }
  }
  if (/certificat|licen[cs]|compliance|documents?/.test(q)) {
    if (!permitted('compliance')) return blocked
    const [label, inPeriod] = periodFor(q, /expir/.test(q) ? 'next 30 days' : undefined)
    const list = documents
      .filter(
        (d) =>
          d.expiry &&
          inPeriod(d.expiry) &&
          (!/factory/.test(q) || /factory/i.test(d.name)) &&
          (!where || allowedCompany(byId.get(d.companyId) || {})),
      )
      .sort((a, b) => a.expiry.localeCompare(b.expiry))
    return {
      title: /factory/.test(q) ? 'Factory licences' : 'Compliance documents',
      metric: num(list.length),
      text: [label, where].filter(Boolean).join(' · '),
      area: 'compliance',
      rows: list.map((d) => ({
        Company: companyName(d.companyId),
        Expiry: date(d.expiry),
        Document: d.name,
        ID: d.companyId,
      })),
      onRow: (r) => go('compliance', { q: r.ID }),
      action: jump('Compliance centre', 'compliance'),
    }
  }
  if (/renewal|renewing|expiry|expiring/.test(q) && !/revenue|amount/.test(q)) {
    if (!permitted('companies')) return blocked
    const [label, inPeriod] = periodFor(q, 'next 30 days')
    const list = companies
      .filter((c) => allowedCompany(c) && c.expiry && inPeriod(c.expiry))
      .sort((a, b) => a.expiry.localeCompare(b.expiry))
    return {
      title: 'Subscription renewals',
      metric: num(list.length),
      text: [label, where].filter(Boolean).join(' · '),
      area: 'companies',
      rows: list.map((c) => ({ Company: c.name, Expiry: date(c.expiry), Package: c.package, ID: c.id })),
      onRow: (r) => go('companies', { id: r.ID, tab: 'Subscription' }),
      action: list.length ? companyRoute(list) : null,
    }
  }
  if (/pending payment|payment screenshot|awaiting verification|submitted payment/.test(q)) {
    if (!permitted('payments')) return blocked
    const list = payments.filter(
      (p) =>
        p.status === 'Pending' &&
        during(localDay(p.date || p.createdAt)) &&
        (!where || allowedCompany(byId.get(p.companyId) || {})),
    )
    return {
      title: 'Payments awaiting verification',
      metric: num(list.length),
      text: money(sum(list, (p) => p.amount)) + ' submitted. Unverified payments are excluded from revenue.',
      area: 'payments',
      rows: list.map((p) => ({
        Account: companyName(p.companyId) || partners.find((a) => a.id === p.partnerId)?.name || p.partnerId,
        Amount: p.amount,
        ID: p.id,
      })),
      onRow: (r) => open('payment', { id: r.ID }),
      action: jump('Review payments', 'payments', { status: 'Pending' }),
    }
  }
  if (/unpaid|overdue|outstanding|reminder/.test(q)) {
    if (!finance) return blocked
    const reminder = /reminder/.test(q),
      overdue = reminder || /overdue/.test(q)
    const list = bills.filter(
      (p) => totalDue(p) > 0 && (!overdue || daysTo(p.due) < 0) && during(p.due || localDay(p.createdAt)),
    )
    const grouped = new Map()
    for (const p of list) grouped.set(p.companyId, (grouped.get(p.companyId) || 0) + totalDue(p))
    const rows = Array.from(grouped, ([ID, Amount]) => ({
      Company: companyName(ID),
      Amount,
      ID,
      ...(reminder && {
        Message:
          'Dear ' +
          companyName(ID) +
          ', our records show ' +
          money(Amount) +
          ' overdue. Please review your outstanding invoices and share a payment reference if already paid.',
      }),
    })).sort((a, b) => b.Amount - a.Amount)
    return {
      title: reminder ? 'Reminder drafts' : overdue ? 'Overdue companies' : 'Unpaid companies',
      metric: money(sum(list, totalDue)),
      text: [
        num(rows.length) + ' companies',
        where,
        period,
        reminder ? 'Select a company to review its draft. Nothing has been sent.' : '',
      ]
        .filter(Boolean)
        .join(' · '),
      area,
      rows,
      onRow: permitted('companies')
        ? (r) =>
            reminder
              ? open('reminder', { companyId: r.ID, message: r.Message })
              : go('companies', { id: r.ID })
        : undefined,
      action: rows.length ? companyRoute(rows.map((r) => ({ id: r.ID }))) : null,
    }
  }
  if (/yet to|unbilled|future billing/.test(q)) {
    if (!finance) return blocked
    const list = bills.filter((p) => p.status === 'Unbilled' && during(p.due))
    return {
      title: 'Yet to be billed',
      metric: money(sum(list, (p) => p.expected)),
      text: [period, where, num(list.length) + ' upcoming bills'].filter(Boolean).join(' · '),
      area,
      rows: list.map((p) => ({
        Company: companyName(p.companyId),
        Expected: p.expected,
        Due: date(p.due),
        ID: p.id,
      })),
      onRow: permitted('payments') ? (r) => open('payment', { id: r.ID }) : undefined,
      action: jump('View payments', 'payments', { status: 'Unbilled' }),
    }
  }
  if (/revenue|collection|receiv|earnings|monthly report|income/.test(q)) {
    if (!finance) return blocked
    const split = /after partner|sharing|split|net|creatons|share/.test(q)
    if (data.user.companyId && split) return blocked
    const trend = /growth|trend|compar|last month.*this month/.test(q)
    const byMonth = new Map(Array.from({ length: 6 }, (_, i) => [ym(i - 5), 0]))
    for (const p of verified) {
      const key = dateOf(p)?.slice(0, 7)
      if (byMonth.has(key)) byMonth.set(key, byMonth.get(key) + (split ? p.creatonsShare : p.amount))
    }
    const monthly = Array.from(byMonth, ([key, value]) => ({ label: monthLabel(key), value }))
    const current = monthly.at(-1).value,
      last = monthly.at(-2).value
    const list = verified.filter((p) => during(dateOf(p)))
    const collected = sum(list, (p) => p.amount),
      own = sum(list, (p) => p.creatonsShare),
      partner = sum(list, (p) => p.partnerShare)
    const summary = split ? 'Creatons revenue share' : 'Verified revenue'
    const number = trend ? current : split ? own : collected
    const change = last
      ? num((Math.abs(current - last) / last) * 100) + '% ' + (current >= last ? 'higher' : 'lower')
      : 'No prior revenue to compare'
    return {
      title: summary,
      metric: money(number),
      area,
      text: trend
        ? 'This month so far · ' + money(last) + ' last month. ' + change + '.'
        : [
            period,
            where,
            ...(data.user.companyId ? [] : ['Creatons ' + money(own), 'Partners ' + money(partner)]),
          ]
            .filter(Boolean)
            .join(' · '),
      chart: trend ? 'line' : split ? 'pie' : null,
      series: trend
        ? monthly
        : [
            { label: 'Creatons', value: own },
            { label: 'Partners', value: partner },
          ],
      rows: trend
        ? monthly.map((m) => ({ Month: m.label, Revenue: m.value }))
        : list.map((p) => ({
            Company: companyName(p.companyId),
            Received: p.amount,
            ...(data.user.companyId ? {} : { Creatons: p.creatonsShare, Partner: p.partnerShare }),
            Date: date(dateOf(p)),
            ID: p.id,
          })),
      onRow: !trend && permitted('payments') ? (r) => open('payment', { id: r.ID }) : undefined,
      action: jump('View ' + area, area),
    }
  }
  if (/compan|employee|pin code|pincode/.test(q) || pin) {
    if (!permitted('companies')) return blocked
    const threshold = q.match(/(more than|over|above|at least|less than|under|below|>|<)\s*(\d+)/)
    const status = ['Active', 'Inactive', 'Suspended', 'Locked', 'Pending', 'Trial'].find((s) =>
      q.split(/\W+/).includes(s.toLowerCase()),
    )
    const list = companies.filter((c) => {
      if (!allowedCompany(c) || (status && status !== c.status) || !during(localDay(c.createdAt)))
        return false
      if (!threshold) return true
      const n = Number(threshold[2])
      return threshold[1] === 'at least'
        ? c.employees >= n
        : /less|under|below|</.test(threshold[1])
          ? c.employees < n
          : c.employees > n
    })
    return {
      title: 'Matching companies',
      metric: num(list.length),
      text: [status, period, where, threshold?.[0]].filter(Boolean).join(' · '),
      area: 'companies',
      rows: list.map((c) => ({
        Company: c.name,
        Employees: c.employees,
        City: c.city,
        Status: c.status,
        ID: c.id,
      })),
      onRow: (r) => go('companies', { id: r.ID }),
      action: list.length ? companyRoute(list) : null,
    }
  }
  return noIntent
}

function SwiftChart({ chart, series }) {
  if (!series.some((s) => s.value > 0)) return null
  const Chart = chart === 'bar' ? BarChart : LineChart
  const tip = (
    <Tooltip
      contentStyle={{
        background: 'var(--card)',
        color: 'var(--text)',
        border: '1px solid var(--line)',
        borderRadius: 10,
      }}
      itemStyle={{ color: 'var(--text)' }}
      formatter={(v) => money(v)}
      cursor={false}
    />
  )
  return (
    <div className="in-chart">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        {chart === 'pie' ? (
          <PieChart>
            <Pie
              data={series}
              dataKey="value"
              nameKey="label"
              innerRadius={39}
              outerRadius={61}
              isAnimationActive={false}
              stroke="var(--card)"
              strokeWidth={3}
            >
              <Cell fill="var(--primary)" />
              <Cell fill="var(--gold)" />
            </Pie>
            {tip}
          </PieChart>
        ) : (
          <Chart data={series} margin={{ right: 10, left: 2, top: 15, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--line)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              fontSize={10.5}
              stroke="var(--muted)"
              tickFormatter={(v) => v.split(' ')[0]}
            />
            <YAxis
              width={45}
              tickLine={false}
              axisLine={false}
              fontSize={10.5}
              stroke="var(--muted)"
              tickFormatter={(v) =>
                v >= 100000 ? num(v / 100000) + 'L' : v >= 1000 ? num(v / 1000) + 'k' : num(v)
              }
            />
            {tip}
            {chart === 'bar' ? (
              <Bar
                name="Collected"
                dataKey="value"
                fill="var(--primary)"
                isAnimationActive={false}
                radius={[5, 5, 0, 0]}
                maxBarSize={36}
              />
            ) : (
              <Line
                name="Revenue"
                dataKey="value"
                type="monotone"
                dot={{ r: 3 }}
                stroke="var(--primary)"
                strokeWidth={2.25}
                isAnimationActive={false}
              />
            )}
          </Chart>
        )}
      </ResponsiveContainer>
    </div>
  )
}

function SwiftResult({ question }) {
  const app = useApp()
  const result = useMemo(() => answer(question, app), [app.data, question])
  const [page, setPage] = useState(1)
  const { title, metric, text, action, area, rows = [], onRow, chart, series } = result
  const fields = Object.keys(rows[0] || {}).slice(0, 2)
  const moneyField = ['Collected', 'Received', 'Amount', 'Revenue', 'Expected']
  const current = Math.max(1, Math.min(page, Math.ceil(rows.length / 4)))
  const Row = onRow ? 'button' : 'div'
  return (
    <div className="in-result">
      <span className="in-user-query">{question}</span>
      <div className="in-assistant">
        <img width="28" height="28" src="/swift.svg" alt="" />
        SWIFT AI
      </div>
      <div className="in-answer">
        <h3>{title}</h3>
        {metric && <b className="in-total">{metric}</b>}
        <p>{text}</p>
        {chart && <SwiftChart chart={chart} series={series} />}
        {rows.length > 0 && (
          <div className="in-rows">
            <div className="between in-cols">
              <span>{fields[0]}</span>
              <span>{fields[1]}</span>
            </div>
            {rows.slice((current - 1) * 4, current * 4).map((r, i) => (
              <Row key={i} className="in-record" onClick={onRow ? () => onRow(r) : undefined}>
                <span>{r[fields[0]]}</span>
                <b>{moneyField.includes(fields[1]) ? money(r[fields[1]]) : r[fields[1]]}</b>
                {onRow && <ChevronRight size={14} />}
              </Row>
            ))}
            {rows.length > 4 && <Pager page={current} total={rows.length} size={4} onChange={setPage} />}
          </div>
        )}
        <div className="row wrap">
          {action && (
            <Button size="sm" variant="secondary" icon={ArrowUpRight} onClick={action[1]}>
              {action[0]}
            </Button>
          )}
          {area && rows.length > 0 && app.can(area, 'export') && (
            <Button
              size="sm"
              variant="ghost"
              icon={Download}
              onClick={() => exportRows('SWIFT ' + title, rows)}
            >
              Download CSV
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

// Keep only the questions in memory while the portal is open. Rebuild every
// response from the latest authorised records whenever the panel is reopened.
let session = { id: null, questions: [] }
export function Swift() {
  const { close, data, can, refresh } = useApp()
  const [questions, setQuestions] = useState(() => (session.id === data.user.id ? session.questions : []))
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef(null),
    input = useRef(null)
  const choices = prompts.filter(([, , key]) =>
    key === 'finance'
      ? hasFinance(can)
      : key === 'partners'
        ? can(key, 'view') && hasFinance(can)
        : can(key, 'view'),
  )
  useEffect(() => {
    session = { id: data.user.id, questions }
    const el = end.current
    if (el && questions.length) el.scrollIntoView({ block: 'end' })
    input.current?.focus({ preventScroll: true })
  }, [questions])
  async function submit(question) {
    if (!question.trim() || busy) return
    setBusy(true)
    setDraft('')
    try {
      await refresh()
      setQuestions((list) => [...list, question.trim()].slice(-8))
    } finally {
      setBusy(false)
    }
  }
  const welcome = questions.length === 0
  return (
    <Drawer
      title="SWIFT AI"
      subtitle="Business assistant"
      width={500}
      onClose={close}
      footer={
        <div className="in-composer">
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault()
              submit(draft)
            }}
          >
            <input
              ref={input}
              autoComplete="off"
              aria-label="Ask SWIFT"
              maxLength={280}
              value={draft}
              placeholder="Ask about your business…"
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button
              icon={Send}
              loading={busy}
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send question"
            />
          </form>
          <div className="between">
            <span>Rule-based answers from your portal records</span>
            {!welcome && (
              <button className="link" disabled={busy} onClick={() => setQuestions([])}>
                Clear chat
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="in-swift">
        {welcome && (
          <div className="in-greeting">
            <img src="/swift.svg" alt="" width="90" height="90" />
            <h2>
              Hi, I’m SWIFT! <span>👋</span>
            </h2>
            <p>Your intelligent HR business companion. How can I help you today?</p>
          </div>
        )}
        <div aria-live="polite">
          {questions.map((q, i) => (
            <SwiftResult key={i + '-' + q} question={q} />
          ))}
          {busy && (
            <div className="in-assistant">
              <img width="28" height="28" src="/swift.svg" alt="" />
              Checking your records…
            </div>
          )}
        </div>
        {choices.length > 0 ? (
          <details open={welcome} className="in-suggestions" key={String(welcome)}>
            <summary>{welcome ? 'Suggested questions' : 'Ask another question'}</summary>
            <div>
              {choices.map(([label, Icon]) => (
                <button key={label} disabled={busy} onClick={() => submit(label)}>
                  <Icon size={18} />
                  {label}
                </button>
              ))}
            </div>
          </details>
        ) : (
          <p className="muted small">Ask an administrator to grant access to business reports.</p>
        )}
        {welcome && (
          <div className="notice">
            I can prepare reports and reminder drafts. You control all approvals and messages.
          </div>
        )}
        <div ref={end} />
      </div>
    </Drawer>
  )
}
