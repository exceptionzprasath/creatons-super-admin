import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  Building2,
  Handshake,
  Gift,
  ChartNoAxesCombined,
  CreditCard,
  CalendarClock,
  Wallet,
  Package,
  ShieldCheck,
  Tags,
  UsersRound,
  Bell,
  ScrollText,
  Settings,
  Sun,
  Moon,
  Search,
  Plus,
  ChevronDown,
  PanelLeft,
  Menu,
  X,
  LogOut,
  LockKeyhole,
  LoaderCircle,
  Link2,
  UserRoundPlus,
  UserRound,
  ArrowUpRight,
  Sparkles,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  CalendarDays,
  ChevronsLeft,
  MapPin,
  AlertTriangle,
} from 'lucide-react'
import {
  Context,
  useApp,
  token,
  request,
  ToastRegion,
  Field,
  Button,
  IconBtn,
  Avatar,
  Modal,
  Empty,
  Search as SearchBox,
  money,
  priceFor,
} from './ui'
import './base.css'
import './shell.css'
import { Companies, Compliance, PublicRegistration } from './Companies'
import { Partners, Wallets } from './Partners'
import { Dashboard, Revenue, Referrals } from './Dashboard'
import { Payments, Subscriptions, PaymentDialog, PaymentLink, PublicPayment, Communication } from './Finance'
import { Packages, Offers, SettingsPage, Admins, Profile } from './Admin'
import { Notifications, Logs, AuditLogs, Swift } from './Insights'

const sections = [
  ['', [['dashboard', 'Dashboard', LayoutDashboard]]],
  [
    'Business',
    [
      ['companies', 'Companies', Building2],
      ['partners', 'White-Label Partners', Handshake],
      ['referrals', 'Referrals', Gift],
    ],
  ],
  [
    'Finance',
    [
      ['revenue', 'Revenue & Analytics', ChartNoAxesCombined],
      ['payments', 'Payments', CreditCard],
      ['subscriptions', 'Subscriptions', CalendarClock],
      ['wallets', 'Partner Wallets', Wallet],
    ],
  ],
  [
    'Configuration',
    [
      ['packages', 'Packages & Pricing', Package],
      ['compliance', 'Compliance Centre', ShieldCheck],
      ['offers', 'Offers & Discounts', Tags],
    ],
  ],
  [
    'Administration',
    [
      ['admins', 'Sub-Admins', UsersRound],
      ['notifications', 'Notifications', Bell],
      ['logs', 'Activity Logs', ScrollText],
      ['audit', 'Audit Logs', ShieldCheck],
      ['settings', 'Settings', Settings],
    ],
  ],
]
const pages = {
  dashboard: Dashboard,
  companies: Companies,
  partners: Partners,
  referrals: Referrals,
  revenue: Revenue,
  payments: Payments,
  subscriptions: Subscriptions,
  wallets: Wallets,
  packages: Packages,
  compliance: Compliance,
  offers: Offers,
  admins: Admins,
  notifications: Notifications,
  logs: Logs,
  audit: AuditLogs,
  settings: SettingsPage,
}
const rights = {
  referrals: 'companies',
  subscriptions: 'companies',
  offers: 'settings',
  packages: 'settings',
  audit: 'admins',
}
const actions = [
  ['Add Company', Building2, 'companies'],
  ['Add White-Label Partner', Handshake, 'partners'],
  ['Create Sub-Admin', UserRoundPlus, 'admins'],
  ['Generate Payment Link', Link2, 'payments'],
  ['Create Offer', Tags, 'offers'],
]
const modals = {
  payment: PaymentDialog,
  paymentLink: PaymentLink,
  reminder: Communication,
  reset: Communication,
  notifications: Notifications,
  swift: Swift,
  profile: Profile,
  search: GlobalSearch,
}
const signIn = new URLSearchParams(location.search).has('signin')
const reset = new URLSearchParams(location.search).get('reset')
function getRoute() {
  const [page, q] = location.hash.slice(1).split('?')
  return { page: page || 'dashboard', ...Object.fromEntries(new URLSearchParams(q)) }
}
export function Logo() {
  return (
    <div className="brand">
      <img src="/logo.svg" alt="" />
      <div>
        <b>CREATONS</b>
        <span>HR CAPITAL</span>
      </div>
    </div>
  )
}
function GlobalSearch() {
  const { data, go, open, close, can } = useApp(),
    [q, setQ] = useState('')
  const match = (s) => s.toLowerCase().includes(q.trim().toLowerCase())
  const results = [
    ...sections
      .flatMap(([, a]) => a)
      .filter(
        ([p, s]) =>
          match(s) && (['dashboard', 'logs', 'notifications'].includes(p) || can(rights[p] || p, 'view')),
      )
      .slice(0, 4)
      .map(([page, s, icon]) => [s, 'Go to page', icon, () => go(page)]),
    ...data.companies
      .filter(
        (c) =>
          can('companies', 'view') && match([c.name, c.tradeName, c.id, c.email, c.pin, c.city].join(' ')),
      )
      .slice(0, 6)
      .map((c) => [c.name, c.id + ' · ' + c.city, Building2, () => go('companies', { id: c.id })]),
    ...data.partners
      .filter((c) => can('partners', 'view') && match([c.name, c.id, c.reference].join(' ')))
      .slice(0, 4)
      .map((c) => [c.name, c.id, Handshake, () => go('partners', { id: c.id })]),
    ...data.payments
      .filter((p) => match([p.id, p.utr, p.receipt].join(' ')))
      .slice(0, 4)
      .map((p) => [
        p.id + ' · ' + money(p.expected),
        p.status,
        CreditCard,
        () => open('payment', { id: p.id }),
      ]),
  ]
  return (
    <Modal title="Search Creatons" onClose={close}>
      <div className="stack">
        <SearchBox
          autoFocus
          value={q}
          onChange={setQ}
          onKeyDown={(e) => e.key === 'Enter' && results[0]?.[3]()}
          placeholder="Search companies, partners, payments or pages…"
        />
        <div>
          {results.map(([name, sub, I, cb], i) => (
            <button key={i} className="search-result" onClick={cb}>
              <I size={18} />
              <div style={{ flex: 1 }}>
                <b>{name}</b>
                <div className="small muted">{sub}</div>
              </div>
              <ArrowUpRight size={16} />
            </button>
          ))}
          {results.length === 0 && <Empty text="Try a name, ID or payment reference." />}
        </div>
      </div>
    </Modal>
  )
}
function Shell() {
  const { data, go, route, open, dialog, mode, toggleTheme, can, logout } = useApp(),
    { user } = data
  const [collapsed, setCollapsed] = useState(localStorage.sidebar === 'small'),
    [mobile, setMobile] = useState(false),
    [menu, setMenu] = useState(''),
    head = useRef()
  const actionsAllowed = user.companyId ? [] : actions.filter(([, , p]) => can(rights[p] || p, 'create'))
  const count = data.notifications.filter(
    (n) => !n.read && !n.archived && !(Date.parse(n.snoozeUntil) > Date.now()),
  ).length
  const show = (p) => ['dashboard', 'logs', 'notifications'].includes(p) || can(rights[p] || p, 'view')
  const View =
    user.companyId && route.page === 'dashboard'
      ? Companies
      : (show(route.page) && pages[route.page]) || Dashboard
  const Dialog = modals[dialog?.type]
  useEffect(() => {
    setMenu('')
    setMobile(false)
  }, [route, dialog])
  useEffect(() => {
    const click = (e) => {
        if (!head.current?.contains(e.target)) setMenu('')
      },
      key = (e) => {
        if (e.key === 'Escape') {
          setMenu('')
          setMobile(false)
        }
        if (
          (e.ctrlKey || e.metaKey) &&
          e.key.toLowerCase() === 'k' &&
          !document.querySelector('dialog[open]')
        ) {
          e.preventDefault()
          open('search')
        }
      }
    document.addEventListener('pointerdown', click)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', click)
      document.removeEventListener('keydown', key)
    }
  }, [])
  const toggle = () => {
    if (matchMedia('(max-width:1050px)').matches) setMobile((v) => !v)
    else {
      localStorage.sidebar = collapsed ? 'wide' : 'small'
      setCollapsed(!collapsed)
    }
  }
  const avatar = user.picture?.url || (data.demo && user.id === 'super-admin' ? '/avatar.jpg' : '')
  return (
    <div className={'shell ' + (collapsed ? 'collapsed ' : '') + (mobile ? 'mobile-open' : '')}>
      {mobile && <button className="scrim" aria-label="Close navigation" onClick={() => setMobile(false)} />}
      <aside className="sidebar" aria-label="Portal navigation">
        <div className="brand-wrap">
          <a href="#dashboard" onClick={() => setMobile(false)} aria-label="Creatons home">
            <Logo />
          </a>
          <IconBtn className="mobile-only" label="Close sidebar" icon={X} onClick={toggle} />
        </div>
        <nav>
          {sections.map(
            ([title, links]) =>
              links.some(([p]) => show(p)) && (
                <div key={title} className="nav-group">
                  {title && <div className="nav-title">{title}</div>}
                  {links
                    .filter(([p]) => show(p))
                    .map(([page, name, Icon]) => (
                      <a
                        key={page}
                        href={'#' + page}
                        onClick={() => setMobile(false)}
                        aria-current={route.page === page ? 'page' : undefined}
                        className={'nav-link ' + (route.page === page ? 'current' : '')}
                        title={name}
                      >
                        <Icon size={18} />
                        <span>{name}</span>
                        {page === 'notifications' && count > 0 && <i>{count}</i>}
                      </a>
                    ))}
                </div>
              ),
          )}
        </nav>
        <div className="sidebar-foot">
          <button onClick={() => open('swift')} title="SWIFT AI">
            <img src="/swift.svg" alt="" />
            <b>SWIFT AI</b>
            <Sparkles size={15} />
          </button>
          {data.demo && <span className="demo-dot">Demo workspace</span>}
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar" ref={head}>
          <div className="row top-left">
            <IconBtn
              className="desktop-toggle"
              label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              icon={PanelLeft}
              size={21}
              onClick={toggle}
            />
            <IconBtn className="mobile-only" icon={Menu} label="Open navigation" size={23} onClick={toggle} />
            <button className="top-search" onClick={() => open('search')} aria-label="Global search">
              <Search size={18} />
              <span>Search companies, partners, payments...</span>
              <kbd>⌘ K</kbd>
            </button>
          </div>
          <div className="row top-right">
            {actionsAllowed.length > 0 && (
              <div className="menu-wrap">
                <Button
                  icon={Plus}
                  className="quick"
                  aria-label="Quick Add"
                  aria-expanded={menu === 'quick'}
                  onClick={() => setMenu(menu === 'quick' ? '' : 'quick')}
                >
                  <span>Quick Add</span>
                  <ChevronDown size={15} />
                </Button>
                {menu === 'quick' && (
                  <div className="dropdown">
                    {actionsAllowed.map(([name, I, page]) => (
                      <button
                        key={page}
                        onClick={() => (page === 'payments' ? open('paymentLink') : go(page, { add: '1' }))}
                      >
                        <I size={17} />
                        {name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <IconBtn
              className="theme-toggle"
              icon={mode === 'light' ? Moon : Sun}
              size={20}
              label={'Switch to ' + (mode === 'light' ? 'dark' : 'light') + ' mode'}
              onClick={toggleTheme}
            />
            <IconBtn label="Open notifications" icon={Bell} size={21} onClick={() => open('notifications')}>
              {count > 0 && <span className="counter">{count > 99 ? '99+' : count}</span>}
            </IconBtn>
            <div className="menu-wrap profile-menu">
              <button
                aria-label="Account menu"
                className="row"
                onClick={() => setMenu(menu === 'user' ? '' : 'user')}
                aria-expanded={menu === 'user'}
              >
                <Avatar name={user.name} src={avatar} size={37} />
                <div>
                  <b>{user.name}</b>
                  <small>{user.role}</small>
                </div>
                <ChevronDown size={16} />
              </button>
              {menu === 'user' && (
                <div className="dropdown">
                  <div className="menu-intro">
                    {user.email}
                    <div className="muted small">{data.demo ? 'Demo workspace' : user.role}</div>
                  </div>
                  <button onClick={() => open('profile')}>
                    <UserRound size={17} />
                    Profile & security
                  </button>
                  <button
                    onClick={() => {
                      toggleTheme()
                      setMenu('')
                    }}
                  >
                    {mode === 'light' ? <Moon size={17} /> : <Sun size={17} />}Switch theme
                  </button>
                  <button onClick={logout}>
                    <LogOut size={17} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main>
          <View key={JSON.stringify(route)} />
        </main>
        <button className="swift-float" aria-label="Ask SWIFT AI" onClick={() => open('swift')}>
          <img alt="" src="/swift.svg" />
          <Sparkles size={16} />
        </button>
      </div>
      {Dialog && <Dialog key={JSON.stringify(dialog)} drawer={dialog.type === 'notifications'} />}
    </div>
  )
}
function Auth({ error, demo }) {
  const { refresh } = useApp(),
    [msg, setMsg] = useState(error === 'Please sign in.' ? '' : error),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false),
    [emailVal, setEmailVal] = useState(''),
    [passwordVal, setPasswordVal] = useState(''),
    [codeVal, setCodeVal] = useState(''),
    [needsCode, setNeedsCode] = useState(false),
    [locState, setLocState] = useState('checking'),
    [locGeo, setLocGeo] = useState(null),
    [locError, setLocError] = useState(''),
    [locBusy, setLocBusy] = useState(false),
    codeRef = useRef(null)

  useEffect(() => {
    setMsg(error === 'Please sign in.' ? '' : error)
  }, [error])

  useEffect(() => {
    if (needsCode) codeRef.current?.focus()
  }, [needsCode])

  function fetchCurrentPosition() {
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
            accuracy: Math.round(pos.coords.accuracy || 0),
          }
          setLocGeo(coords)
          setLocState('granted')
          setLocError('')
          resolve(coords)
        },
        (err) => {
          setLocGeo(null)
          if (err?.code === 1) {
            setLocState('denied')
            setLocError(
              'Location permission was denied. Enable Location in your browser site settings (lock/settings icon in the address bar) and retry to sign in.',
            )
          } else {
            setLocState('denied')
            setLocError(
              'Unable to detect device location. Ensure browser and system Location Services are turned on, then retry.',
            )
          }
          resolve(null)
        },
        { enableHighAccuracy: true, maximumAge: 60000, timeout: 10000 },
      )
    })
  }

  async function ensureLocationAccess(interactive = false) {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocState('unsupported')
      setLocError('This browser does not support location services required for security verification.')
      return null
    }
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      setLocState('insecure')
      setLocError('Location verification requires HTTPS or localhost. Open this portal over a secure URL.')
      return null
    }
    setLocBusy(true)
    try {
      if (!interactive && navigator.permissions?.query) {
        try {
          const perm = await navigator.permissions.query({ name: 'geolocation' })
          if (perm?.state === 'denied') {
            setLocState('denied')
            setLocGeo(null)
            setLocError(
              'Location access is blocked. Allow Location in browser site settings for this page to enter.',
            )
            return null
          }
          if (perm?.state === 'prompt') {
            setLocState('prompt')
            setLocError('')
            return null
          }
        } catch {}
      }
      return await fetchCurrentPosition()
    } finally {
      setLocBusy(false)
    }
  }

  useEffect(() => {
    if (reset || token) return
    let mounted = true
    let permStatus = null
    ensureLocationAccess(false)
    if (navigator?.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((status) => {
          if (!mounted) return
          permStatus = status
          status.onchange = () => {
            if (!mounted) return
            if (status.state === 'granted') ensureLocationAccess(false)
            else if (status.state === 'denied') {
              setLocState('denied')
              setLocGeo(null)
              setLocError(
                'Location access is blocked. Allow Location in browser site settings for this page to enter.',
              )
            } else {
              setLocState('prompt')
              setLocGeo(null)
              setLocError('')
            }
          }
        })
        .catch(() => {})
    }
    return () => {
      mounted = false
      if (permStatus) permStatus.onchange = null
    }
  }, [])

  function collectClientMeta(geo) {
    const nav = typeof navigator !== 'undefined' ? navigator : {}
    const scr = typeof window !== 'undefined' ? window.screen : null
    const conn = nav.connection || nav.mozConnection || nav.webkitConnection
    let timezone = ''
    try {
      timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    } catch {}
    return {
      geo: geo || null,
      timezone,
      locale: nav.language || '',
      platform: nav.userAgentData?.platform || nav.platform || '',
      screen: scr?.width && scr?.height ? `${scr.width}x${scr.height}` : '',
      cpuCores: typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null,
      memoryGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
      connection: conn?.effectiveType || conn?.type || '',
    }
  }

  async function send(body) {
    setBusy(true)
    try {
      if (reset) {
        await request('reset', { ...body, token: reset })
        setDone(true)
        setMsg('')
      } else {
        const geo = locGeo || (await ensureLocationAccess(true))
        if (!geo) {
          setMsg(
            'Access restricted: Location access is required for security verification before signing in.',
          )
          return
        }
        const clientMeta = collectClientMeta(geo)
        await request('login', { ...body, clientMeta })
        if (signIn) history.replaceState({}, '', '/')
        await refresh()
      }
    } catch (e) {
      if (e.requiresCode) {
        setNeedsCode(true)
        setCodeVal('')
      }
      setMsg(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="auth">
      <div>
        <Logo />
        <form
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault()
            send(
              reset
                ? { password: passwordVal, code: codeVal }
                : { email: emailVal, password: passwordVal, code: codeVal },
            )
          }}
        >
          <h1>{reset ? 'Create your password' : 'Welcome back'}</h1>
          {msg && <p className="error">{msg}</p>}
          {token ? (
            <a href="/">Back to portal</a>
          ) : done ? (
            <>
              <p>Password updated successfully.</p>
              <a className="btn primary" href="/">
                Continue to workspace
              </a>
            </>
          ) : (
            <>
              {!reset && (
                <Field label="Email address">
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="superadmin@creatons.in"
                    value={emailVal}
                    onChange={(e) => {
                      setEmailVal(e.target.value)
                      if (needsCode) setNeedsCode(false)
                    }}
                    required
                  />
                </Field>
              )}
              <Field label="Password" hint={reset ? 'Use at least 12 characters.' : ''}>
                <input
                  name="password"
                  type="password"
                  autoComplete={reset ? 'new-password' : 'current-password'}
                  placeholder="••••••••••••"
                  value={passwordVal}
                  onChange={(e) => setPasswordVal(e.target.value)}
                  required
                  minLength={reset ? 12 : 1}
                />
              </Field>
              {needsCode && (
                <div className="notice row">
                  <ShieldCheck size={16} />
                  <span>Enter the 6-digit code from Google Authenticator to finish signing in.</span>
                </div>
              )}
              <Field
                label="Google Authenticator code (if enabled)"
                required={needsCode}
                hint={needsCode ? 'Open Google Authenticator for Creatons and enter the 6-digit TOTP code.' : ''}
              >
                <input
                  ref={codeRef}
                  name="code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  autoComplete="one-time-code"
                  placeholder="6-digit code"
                  value={codeVal}
                  onChange={(e) => setCodeVal(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required={needsCode}
                />
              </Field>
              {!reset && (
                <div
                  className={
                    'loc-gate ' +
                    (locState === 'granted' && locGeo
                      ? 'ok'
                      : ['denied', 'insecure', 'unsupported'].includes(locState)
                        ? 'bad'
                        : 'pending')
                  }
                >
                  <div className="between wrap" style={{ gap: 8 }}>
                    <div className="row" style={{ gap: 8 }}>
                      {['denied', 'insecure', 'unsupported'].includes(locState) ? (
                        <AlertTriangle size={16} />
                      ) : (
                        <MapPin size={16} />
                      )}
                      <div>
                        <strong>
                          {locState === 'granted' && locGeo
                            ? 'Location verified for audit security'
                            : ['denied', 'insecure', 'unsupported'].includes(locState)
                              ? 'Location access required to enter'
                              : 'Location verification required'}
                        </strong>
                        <p className="small muted" style={{ marginTop: 2 }}>
                          {locState === 'granted' && locGeo
                            ? `${locGeo.lat}°, ${locGeo.lng}°${locGeo.accuracy ? ` (±${locGeo.accuracy}m)` : ''}`
                            : locError ||
                              'Allow browser location access so sign-in location can be recorded in Audit Logs.'}
                        </p>
                      </div>
                    </div>
                    {locState !== 'granted' && !['insecure', 'unsupported'].includes(locState) && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        loading={locBusy}
                        onClick={() => ensureLocationAccess(true)}
                      >
                        {locState === 'denied' ? 'Retry check' : 'Allow location'}
                      </Button>
                    )}
                  </div>
                </div>
              )}
              <Button
                type="submit"
                loading={busy}
                disabled={
                  !reset && ['denied', 'insecure', 'unsupported'].includes(locState) && !locGeo
                }
              >
                {reset
                  ? 'Save password'
                  : needsCode
                    ? 'Verify Google Authenticator & sign in'
                    : 'Sign in'}
              </Button>
              {!reset && demo && (
                <div className="demo-box stack">
                  <div className="demo-divider">
                    <span>Demo Sandbox</span>
                  </div>
                  <div className="between wrap" style={{ gap: 8 }}>
                    <div>
                      <strong>Super Admin Demo Workspace</strong>
                      <p className="small muted" style={{ marginTop: 2 }}>
                        Explore all features with preloaded sample data — no real email or password required.
                      </p>
                    </div>
                    <span className="demo-badge">1,250+ sample records</span>
                  </div>
                  <div className="demo-pills small">
                    <span>Companies &amp; Partners</span>
                    <span>Payments &amp; Wallets</span>
                    <span>Audit Logs &amp; MFA</span>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    loading={busy}
                    disabled={['denied', 'insecure', 'unsupported'].includes(locState) && !locGeo}
                    onClick={() => send({ demo: true })}
                  >
                    Enter Demo Workspace (Super Admin)
                  </Button>
                </div>
              )}
            </>
          )}
        </form>
      </div>
    </div>
  )
}
function App() {
  const [data, setData] = useState(null),
    [err, setErr] = useState(''),
    [serverDemo, setServerDemo] = useState(() => localStorage.demo === 'yes'),
    [route, setRoute] = useState(getRoute),
    [dialog, setDialog] = useState(null),
    [mode, setMode] = useState(localStorage.theme || 'light'),
    [notice, setNotice] = useState(null)
  const timer = useRef(),
    sequence = useRef(0)
  const open = (type, props = {}) => setDialog({ type, ...props }),
    close = () => setDialog(null)
  function toast(msg, type = 'success') {
    setNotice({ msg, type })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setNotice(null), 3600)
  }
  async function refresh() {
    const seq = ++sequence.current
    try {
      const state = await request('state')
      if (seq !== sequence.current) return
      localStorage.demo = state.demo ? 'yes' : 'no'
      setServerDemo(Boolean(state.demo))
      setData(state)
      setErr('')
    } catch (e) {
      if (seq !== sequence.current) return
      if (typeof e.demo === 'boolean') {
        localStorage.demo = e.demo ? 'yes' : 'no'
        setServerDemo(e.demo)
      }
      if (e.status === 401 || e.status === 403 || !data) {
        setData(null)
        setErr(e.message)
      } else toast(e.message, 'error')
    }
  }
  async function act(action, payload = {}, refreshAfter = true) {
    try {
      const r = await request('action', { ...payload, action })
      if (refreshAfter) await refresh()
      return r
    } catch (e) {
      toast(e.message, 'error')
      throw e
    }
  }
  function go(page, params = {}) {
    const q = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
    )
    const hash = '#' + page + (q.size ? '?' + q : '')
    if (location.hash === hash) {
      setRoute(getRoute())
      close()
      window.scrollTo(0, 0)
    } else location.hash = hash
  }
  const can = (area, right = 'edit') =>
    data?.user?.role === 'Super Admin' || !!data?.user?.permissions?.[area]?.includes(right)
  useEffect(() => {
    if (!reset && !signIn) refresh()
    else if (signIn) {
      request('meta')
        .then((r) => {
          if (typeof r?.demo === 'boolean') {
            localStorage.demo = r.demo ? 'yes' : 'no'
            setServerDemo(r.demo)
          }
        })
        .catch(() => {})
    }
    const onHash = () => {
      setRoute(getRoute())
      close()
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    if (!data) return
    const timer = setInterval(
      () => {
        if (!document.hidden && !document.querySelector('dialog[open]')) refresh()
      },
      token ? 12000 : 90000,
    )
    return () => clearInterval(timer)
  }, [data])
  useEffect(() => {
    document.documentElement.dataset.theme = mode
    localStorage.theme = mode
  }, [mode])
  const logout = async () => {
    try {
      await request('logout', {})
      sessionStorage.clear()
      location.replace('/')
    } catch (e) {
      toast(e.message, 'error')
    }
  }
  return (
    <Context.Provider
      value={{
        data,
        route,
        go,
        act,
        refresh,
        open,
        close,
        dialog,
        toast,
        notice,
        can,
        mode,
        toggleTheme: () => setMode(mode === 'dark' ? 'light' : 'dark'),
        logout,
      }}
    >
      {reset || err || (signIn && !data) ? (
        <Auth error={err} demo={serverDemo} />
      ) : !data ? (
        <div className="loading">
          <LoaderCircle className="spin" />
          Opening Creatons…
        </div>
      ) : token ? (
        data.link?.kind === 'Registration' && ['Sent', 'Generated', 'Opened'].includes(data.link.status) ? (
          <PublicRegistration />
        ) : (
          <PublicPayment />
        )
      ) : (
        <Shell />
      )}
      <ToastRegion />
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')).render(<App />)
