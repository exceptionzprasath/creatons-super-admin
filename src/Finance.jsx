import React, { useState, useMemo, useEffect, useRef } from 'react'
import QRCode from 'qrcode'
import {
  Link2,
  Eye,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  HandCoins,
  FileCheck2,
  Wallet,
  ReceiptText,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  CalendarDays,
  List,
  Download,
  Printer,
  FileText,
  Check,
  CopyCheck,
  Send,
  RefreshCcw,
  ShieldCheck,
  Hourglass,
  LockKeyhole,
  Plus,
  ArrowUpRight,
  CheckCircle2,
  Building2,
  TriangleAlert,
  Percent,
  CalendarPlus,
  Smartphone,
  ArrowRight,
  Search as SearchIcon,
} from 'lucide-react'
import {
  useApp,
  day,
  shiftDay,
  totalDue,
  daysTo,
  today,
  date,
  time,
  sum,
  money,
  num,
  endpoint,
  token,
  download,
  priceFor,
  Page,
  Card,
  Stats,
  Field,
  Button,
  IconBtn,
  Search,
  Empty,
  Drawer,
  Modal,
  Confirm,
  Tabs,
  Avatar,
  Badge,
  Pager,
  FileInput,
} from './ui'
import { ExportButtons } from './Dashboard'
import './finance.css'
const absolute = (url) => new URL(url, location.origin).href
const isLive = (l) => l && l.status !== 'Disabled' && Date.parse(l.expiresAt) > Date.now()
const round = (n) => Math.round(n * 100) / 100
const amountFor = (l) => {
  const base = round(+l.subscription + +l.onboarding)
  const discount = round(
    ((l.appliesTo === 'Both' ? base : l.appliesTo === 'Subscription' ? +l.subscription : +l.onboarding) *
      (l.hours === 0 || (l.offerEndsAt && Date.parse(l.offerEndsAt) <= Date.now()) ? 0 : l.percent)) /
      100,
  )
  const total = round((base - discount) * (1 + l.tax / 100))
  return { base, discount, tax: round(total - base + discount), total }
}
const lookup = (data, p) =>
  p?.companyId
    ? data.companies.find((c) => c.id === p.companyId)
    : data.partners.find((a) => a.id === p?.partnerId)
const pretty = (s) => s && date(s) + ' · ' + time(s) + ' IST'
function QR({ text, label, size = 158 }) {
  const [image, set] = useState('')
  useEffect(() => {
    let active = true
    QRCode.toDataURL(text, { margin: 2, width: size * 2, errorCorrectionLevel: 'M' }).then((r) => {
      if (active) set(r)
    })
    return () => (active = false)
  }, [text, size])
  return image ? (
    <a href={image} className="qr-code" download="Creatons-QR.png" title="Download QR code">
      <img width={size} height={size} src={image} alt={label} />
    </a>
  ) : null
}
function CopyButton({ value, label = 'Copy link' }) {
  const { toast } = useApp(),
    [copied, set] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      set(true)
      setTimeout(() => set(false), 1800)
    } catch {
      toast('Select the text to copy it manually.', 'error')
    }
  }
  return (
    <Button variant="secondary" size="sm" icon={copied ? CopyCheck : Copy} onClick={copy}>
      {copied ? 'Copied' : label}
    </Button>
  )
}
function Share({ target = {}, message, url, subject = 'Creatons HR Capital', editable = false }) {
  const [content, setContent] = useState(message)
  const text =
    content
      .replaceAll('{name}', target.contact || target.name || '')
      .replaceAll('{link}', url ? absolute(url) : '') +
    (url && !content.includes('{link}') ? '\n' + absolute(url) : '')
  const phone = (target.whatsapp || target.mobile || '').toString().replace(/\D/g, '')
  return (
    <div className="stack">
      {editable && (
        <Field label="Message">
          <textarea rows={5} value={content} onChange={(e) => setContent(e.target.value)} />
        </Field>
      )}
      {url && (
        <input readOnly aria-label="Secure link" value={absolute(url)} onFocus={(e) => e.target.select()} />
      )}
      <div className="row wrap">
        <CopyButton value={url ? absolute(url) : text} label={url ? 'Copy link' : 'Copy message'} />
        <a
          className="btn sm secondary"
          href={
            'mailto:' +
            encodeURIComponent(target.email || '') +
            '?subject=' +
            encodeURIComponent(subject) +
            '&body=' +
            encodeURIComponent(text)
          }
        >
          <Mail size={16} />
          Email
        </a>
        <a
          className="btn sm secondary"
          href={
            'https://wa.me/' + (phone.length === 10 ? '91' : '') + phone + '?text=' + encodeURIComponent(text)
          }
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle size={16} />
          WhatsApp
        </a>
      </div>
      <small className="muted">
        Review and send in your email or WhatsApp app. Delivery is not tracked here.
      </small>
    </div>
  )
}
export function Communication() {
  const { data, act, dialog, close } = useApp(),
    [created, set] = useState(null),
    [busy, wait] = useState(false)
  const reset = dialog.type === 'reset',
    target =
      lookup(data, dialog) ||
      [...data.companies, ...data.partners, ...data.admins, data.user].find((c) => c.id === dialog.id) ||
      dialog
  const due = sum(
    data.payments.filter((p) => p.companyId === target.id),
    totalDue,
  )
  const message =
    dialog.message ||
    data.settings.templates?.[due ? 'reminder' : 'renewal'] ||
    'Hello ' +
      (target.contact || target.name) +
      ',\n\n' +
      (due
        ? 'Your outstanding Creatons balance is ' +
          money(due) +
          '. Please complete your payment and share the transaction reference.'
        : target.expiry
          ? 'Your Creatons subscription is due for renewal on ' +
            date(target.expiry) +
            '. Please contact us to renew.'
          : '') +
      '\n\nCreatons HR Capital'
  return (
    <Modal title={reset ? 'Reset password' : 'Prepare message'} subtitle={target.name} onClose={close}>
      {reset ? (
        !created ? (
          <div className="stack">
            <p>
              Generate a single-use password link for <b>{target.email || target.name}</b>. It expires in 24
              hours. Any earlier reset link will stop working.
            </p>
            <Button
              loading={busy}
              icon={LockKeyhole}
              onClick={async () => {
                wait(true)
                try {
                  set(await act('resetLink', { id: dialog.id }))
                } catch {
                } finally {
                  wait(false)
                }
              }}
            >
              Generate secure link
            </Button>
          </div>
        ) : (
          <Share
            target={target}
            message={
              data.settings.templates?.reset ||
              'Hi ' +
                target.name +
                ', please set your Creatons password within 24 hours. Your login email is ' +
                created.email +
                '.'
            }
            url={created.url}
            subject="Set your Creatons password"
          />
        )
      ) : (
        <Share editable target={target} message={message} url={dialog.url} />
      )}
    </Modal>
  )
}
function Bill({ values, expected, discount }) {
  const q = amountFor(values),
    total = expected ?? q.total,
    off = discount ?? q.discount
  return (
    <div className="bill">
      <div>
        Subscription / service <b>{money(values.subscription)}</b>
      </div>
      <div>
        One-time onboarding <b>{money(values.onboarding)}</b>
      </div>
      {off > 0 && (
        <div className="green">
          Discount ({values.percent}%) <b>−{money(off)}</b>
        </div>
      )}
      <div>
        Tax ({values.tax}%) <b>{money(round(total - q.base + off))}</b>
      </div>
      <div>
        Total payable <b>{money(total)}</b>
      </div>
    </div>
  )
}
function LinkDetails({ initial, close }) {
  const { data, act, toast } = useApp(),
    [days, setDays] = useState(7),
    [confirm, setConfirm] = useState('')
  const l = data.links.find((x) => x.id === initial.id) || initial,
    target = lookup(data, l) || {},
    p = data.payments.find((p) => p.id === l.paymentId)
  const active = isLive(l),
    done = ['Activated', 'Verified', 'Disabled'].includes(l.status)
  async function modify(operation) {
    try {
      await act('updateLink', { id: l.id, operation, days })
      toast('Link updated')
      setConfirm('')
    } catch {}
  }
  return (
    <Modal width={540} title={l.kind + ' link'} onClose={close} subtitle={target.name + ' · ' + l.paymentId}>
      <div className="stack">
        <div className="between">
          <Badge status={!active && !done ? 'Expired' : l.status} />
          <b>{money(p?.expected)}</b>
        </div>
        {active && !done && (
          <>
            <div className="pay-center">
              <QR text={absolute(l.url)} label="Open this secure link" size={146} />
              <a className="row link small" href={l.url} target="_blank" rel="noreferrer">
                Open customer page <ExternalLink size={14} />
              </a>
            </div>
            <Share
              url={l.url}
              target={target}
              message={
                (l.kind === 'Registration' && data.settings.templates?.registration) ||
                'Hello ' +
                  (target.contact || target.name) +
                  ', complete your Creatons ' +
                  l.kind.toLowerCase() +
                  ' using this secure link by ' +
                  date(l.expiresAt) +
                  '.'
              }
              subject={'Creatons ' + l.kind}
            />
            {l.status === 'Generated' && (
              <Button variant="secondary" onClick={() => modify('sent')}>
                I’ve sent the link
              </Button>
            )}
          </>
        )}
        <div className="small muted">
          Generated {pretty(l.createdAt)}
          <br />
          Expires {pretty(l.expiresAt)}
        </div>
        {!done && (
          <div className="toolbar">
            <div className="row">
              <select aria-label="Extend validity" value={days} onChange={(e) => setDays(+e.target.value)}>
                {[1, 3, 7, 14, 30].map((n) => (
                  <option key={n} value={n}>
                    {n} day{n === 1 ? '' : 's'}
                  </option>
                ))}
              </select>
              <Button variant="secondary" size="sm" onClick={() => modify('extend')}>
                Extend
              </Button>
            </div>
            <button className="link error" onClick={() => setConfirm('disable')}>
              Disable link
            </button>
          </div>
        )}
        {confirm && (
          <Confirm
            danger
            title="Disable link?"
            message="The customer will no longer be able to open this link."
            onClose={() => setConfirm('')}
            onConfirm={() => modify('disable')}
          />
        )}
      </div>
    </Modal>
  )
}
export function PaymentLink() {
  const { dialog, data, act, close, toast, can } = useApp(),
    { settings } = data
  const customPrice = can('payments', 'price')
  const payment = data.payments.find((p) => p.id === dialog.paymentId)
  const [created, setCreated] = useState(data.links.find((l) => l.id === dialog.id))
  const [busy, setBusy] = useState(false),
    [q, setQ] = useState('')
  const [id, setId] = useState(dialog.companyId || payment?.companyId || '')
  const company = data.companies.find((c) => c.id === id),
    isDeposit = payment?.type === 'Deposit'
  const { discount: defaults, pricing } = settings
  function initial(c) {
    const start = c?.status === 'Pending' && !payment
    return {
      ...defaults,
      kind: dialog.kind || 'Payment',
      type: payment?.type || (start ? 'Subscription' : 'Renewal'),
      subscription: payment?.expected ?? c?.price ?? 0,
      onboarding: start ? (c.employees >= 50 ? pricing.largeOnboarding : pricing.onboarding) : 0,
      percent: start ? defaults.percent : 0,
      appliesTo: start ? defaults.appliesTo : 'Subscription',
      tax: payment ? 0 : pricing.tax,
      days: defaults.days || 7,
    }
  }
  const [form, setForm] = useState(() => initial(company))
  const update = (k, v) => setForm((old) => ({ ...old, [k]: v }))
  const earned = data.referrals.filter(
    (r) => r.companyId === id && r.status === 'Earned' && (!r.expires || r.expires >= today()),
  )
  const pct = Math.min(
    settings.referral?.maximum || 100,
    settings.referral?.accumulate ? sum(earned, (r) => r.percent) : earned[0]?.percent || 0,
  )
  const preview = form.useReferral ? { ...form, percent: pct, hours: 24 * form.days } : form
  const list = q
    ? data.companies.filter((c) => [c.name, c.id, c.email].join(' ').toLowerCase().includes(q.toLowerCase()))
    : data.companies
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const result = await act('link', { ...form, companyId: id, paymentId: payment?.id })
      setCreated(result.record)
    } catch {
    } finally {
      setBusy(false)
    }
  }
  if (created) return <LinkDetails initial={created} close={close} />
  const amount = (label, k, min = 0, max = 100000000, step = 0.01) => (
    <Field label={label}>
      <input
        type="number"
        disabled={!customPrice && k !== 'days'}
        min={min}
        max={max}
        step={step}
        required
        value={form[k]}
        onChange={(e) => update(k, e.target.value === '' ? '' : +e.target.value)}
      />
    </Field>
  )
  return (
    <Modal
      title={'Generate ' + form.kind.toLowerCase() + ' link'}
      width={610}
      onClose={close}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button form="generate" type="submit" loading={busy} disabled={!company && !payment} icon={Link2}>
            Generate link
          </Button>
        </>
      }
    >
      <form id="generate" onSubmit={submit} className="stack">
        {!company && !payment ? (
          <>
            <Search autoFocus placeholder="Search company name or ID" value={q} onChange={setQ} />
            <div>
              {list.slice(0, 7).map((c) => (
                <button
                  className="search-result"
                  type="button"
                  key={c.id}
                  onClick={() => {
                    setId(c.id)
                    setForm(initial(c))
                  }}
                >
                  <Avatar name={c.name} />
                  <div style={{ flex: 1 }}>
                    {c.name}
                    <div className="small muted">
                      {c.id} · {c.employees} employees
                    </div>
                  </div>
                  <ChevronRight size={16} />
                </button>
              ))}
              {!list.length && <Empty />}
            </div>
          </>
        ) : (
          <>
            <div className="between">
              <div>
                <h3>{company?.name || lookup(data, payment)?.name}</h3>
                <small className="muted">
                  {isDeposit
                    ? 'Refundable deposit'
                    : company?.package + ' · ' + company?.employees + ' employees · ' + company?.frequency}
                </small>
              </div>
              {!payment && !dialog.companyId && (
                <button type="button" className="link" onClick={() => setId('')}>
                  Change
                </button>
              )}
            </div>
            {!isDeposit && (
              <>
                {company?.status === 'Pending' && !payment && (
                  <Field label="Link type">
                    <select value={form.kind} onChange={(e) => update('kind', e.target.value)}>
                      <option>Payment</option>
                      <option>Registration</option>
                    </select>
                  </Field>
                )}
                <div className="grid2">
                  {amount('Subscription charge (₹)', 'subscription')}
                  {amount('Onboarding fee (₹)', 'onboarding')}
                </div>
                {earned.length > 0 && form.type === 'Renewal' && (
                  <label className="row">
                    <input
                      type="checkbox"
                      checked={!!form.useReferral}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          useReferral: e.target.checked,
                          percent: 0,
                          appliesTo: 'Subscription',
                        })
                      }
                    />
                    Apply {pct}% referral discount
                  </label>
                )}
                {!form.useReferral && (
                  <>
                    <Field label="Offer">
                      <select
                        disabled={!customPrice}
                        value={form.offer || ''}
                        onChange={(e) => {
                          const offer = data.offers.find((o) => o.id === e.target.value)
                          setForm({
                            ...form,
                            offer: offer?.id,
                            percent: offer?.percent || 0,
                            hours: offer?.hours || defaults.hours,
                            appliesTo: offer?.appliesTo || 'Subscription',
                          })
                        }}
                      >
                        <option value="">Custom / none</option>
                        {data.offers
                          .filter((o) => o.status === 'Active')
                          .map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name} · {o.percent}%
                            </option>
                          ))}
                      </select>
                    </Field>
                    <div className="grid3">
                      {amount('Discount (%)', 'percent', 0, 100)}
                      <Field label="Apply to">
                        <select
                          disabled={!customPrice}
                          value={form.appliesTo}
                          onChange={(e) => update('appliesTo', e.target.value)}
                        >
                          <option>Onboarding</option>
                          <option>Subscription</option>
                          <option>Both</option>
                        </select>
                      </Field>
                      {amount('Offer hours', 'hours', 1, 8760, 1)}
                    </div>
                  </>
                )}
              </>
            )}
            <div className="grid2">
              {amount('Link validity (days)', 'days', 1, 365, 1)}
              {!isDeposit && amount('Tax (%)', 'tax', 0, 100)}
            </div>
            {isDeposit ? (
              <p className="notice">Refundable deposit · {money(payment.expected)}</p>
            ) : (
              <Bill values={preview} />
            )}
            {payment?.linkId && (
              <p className="notice">
                Generating a replacement will disable the earlier link for this invoice.
              </p>
            )}
          </>
        )}
      </form>
    </Modal>
  )
}
function Receiving({ payment, expected }) {
  const { data } = useApp(),
    s = data.settings.payment
  if (!s.upi)
    return (
      <div className="notice">
        A receiving UPI account hasn’t been configured. Contact Creatons before paying.
      </div>
    )
  const uri =
    'upi://pay?' +
    new URLSearchParams({
      pa: s.upi,
      pn: s.holder || 'Creatons',
      am: Number(expected).toFixed(2),
      cu: 'INR',
      tr: payment.id,
      tn: 'Creatons ' + payment.id,
    })
      .toString()
      .replaceAll('+', '%20')
  return (
    <div className="pay-center pay-instructions">
      {data.demo && <p className="error strong">Demo only · Do not transfer money</p>}
      <QR text={uri} label="Scan to pay with UPI" />
      <b>{s.holder}</b>
      <span>{s.upi}</span>
      <div className="row wrap">
        <CopyButton value={s.upi} label="Copy UPI ID" />
        {!data.demo && (
          <a className="btn primary sm" href={uri}>
            <Smartphone size={15} />
            Open UPI app
          </a>
        )}
      </div>
      <p className="small muted">{s.instructions}</p>
    </div>
  )
}
function ProofForm({ p, expected }) {
  const { act, toast } = useApp(),
    [proof, setProof] = useState(null),
    [busy, set] = useState(false)
  async function submit(e) {
    e.preventDefault()
    if (!proof) return toast('Upload a payment screenshot.', 'error')
    const form = Object.fromEntries(new FormData(e.currentTarget))
    set(true)
    try {
      await act('submit', { id: p.id, proof, ...form, amount: +form.amount })
      toast('Payment submitted for verification.')
    } catch {
    } finally {
      set(false)
    }
  }
  return (
    <form className="stack" onSubmit={submit}>
      <h3>Submit payment proof</h3>
      <div className="grid2">
        <Field label="UTR / Transaction reference" required>
          <input name="utr" required minLength={4} maxLength={64} placeholder="Enter reference number" />
        </Field>
        <Field label="Payment date" required>
          <input required type="date" name="date" max={today()} defaultValue={today()} />
        </Field>
        <Field label="Amount paid (₹)" required>
          <input
            key={expected}
            type="number"
            required
            min=".01"
            step=".01"
            name="amount"
            defaultValue={expected}
          />
        </Field>
        <Field label="Payment mode">
          <select name="mode">
            <option>UPI</option>
            <option>Bank transfer</option>
            <option>Cash</option>
            <option>Other</option>
          </select>
        </Field>
      </div>
      <FileInput value={proof} onChange={setProof} label="Upload payment screenshot" />
      <Field label="Remarks (optional)">
        <input name="remarks" maxLength="500" />
      </Field>
      <Button type="submit" loading={busy} icon={Send}>
        Submit for verification
      </Button>
      <small className="muted">
        Submitting proof does not confirm payment. An administrator must verify the bank records.
      </small>
    </form>
  )
}
function Receipt({ p, target }) {
  const receipt = [
    ['Account', target?.name],
    ['Receipt', p.receipt],
    ['Reference', p.id],
    ['Paid on', date(p.date)],
    ['Verified', pretty(p.verifiedAt)],
    ['UTR', p.utr],
    ['Payment type', p.type === 'Deposit' ? 'Refundable deposit' : p.type],
    ['Amount received', money(p.amount)],
  ].filter((r) => r[1])
  const { data } = useApp()
  function save() {
    const heading = 'Creatons HR Capital · ' + (data.demo ? 'DEMO ONLY · ' : '') + 'Payment receipt'
    download(
      p.receipt + '.txt',
      new Blob([heading + '\n\n' + receipt.map((r) => r.join('   ')).join('\n')], { type: 'text/plain' }),
    )
  }
  return (
    <div className="stack">
      <div className="bill">
        {receipt.map(([k, v]) => (
          <div key={k}>
            {k}
            <b>{v}</b>
          </div>
        ))}
      </div>
      <Button variant="secondary" icon={Download} onClick={save}>
        Download receipt
      </Button>
    </div>
  )
}
function Review({ p, onResult }) {
  const { act, can, toast } = useApp(),
    [choice, choose] = useState(''),
    [remarks, set] = useState(''),
    [confirmed, confirm] = useState(false),
    [busy, wait] = useState(false)
  async function review(e) {
    e.preventDefault()
    wait(true)
    try {
      const result = await act('verify', { id: p.id, decision: choice, confirmed, remarks })
      toast(
        choice === 'Verified'
          ? 'Payment verified'
          : choice === 'Partial'
            ? 'Partial payment recorded'
            : 'Review saved',
      )
      onResult(result)
    } catch {
    } finally {
      wait(false)
    }
  }
  const approval = ['Verified', 'Partial'].includes(choice)
  return (
    <div className="stack">
      <div className="bill">
        <div>
          Payment date<b>{date(p.date)}</b>
        </div>
        <div>
          UTR<b>{p.utr}</b>
        </div>
        <div>
          Amount due<b>{money(p.expected)}</b>
        </div>
        <div>
          Submitted amount<b className={p.expected !== p.amount ? 'error' : ''}>{money(p.amount)}</b>
        </div>
      </div>
      {p.remarks && <span>{p.remarks}</span>}
      {p.proof?.url && (
        <a href={p.proof.url} target="_blank" rel="noreferrer" className="pay-proof">
          {/\.pdf$/i.test(p.proof.name) ? (
            <div className="row">
              <FileText />
              Open payment proof
            </div>
          ) : (
            <img src={p.proof.url} alt="Payment proof" />
          )}
        </a>
      )}
      {can('payments', 'approve') && (
        <form className="stack" onSubmit={review}>
          <Field label="Verification decision">
            <select
              required
              value={choice}
              onChange={(e) => {
                choose(e.target.value)
                confirm(false)
              }}
            >
              <option value="">Select a decision</option>
              <option value="Verified" disabled={p.amount !== p.expected}>
                Approve payment
              </option>
              <option value="Partial" disabled={p.amount >= p.expected}>
                Record partial payment
              </option>
              <option value="Proof requested">Request additional proof</option>
              <option value="Rejected">Reject payment</option>
            </select>
          </Field>
          {choice && (
            <>
              <Field label="Review remarks" required={!approval}>
                <textarea required={!approval} value={remarks} onChange={(e) => set(e.target.value)} />
              </Field>
              {choice === 'Partial' && (
                <div className="notice">
                  A new invoice for {money(p.expected - p.amount)} will be created. Access remains unchanged
                  until full payment.
                </div>
              )}
              {approval && (
                <label className="row">
                  <input
                    type="checkbox"
                    required
                    checked={confirmed}
                    onChange={(e) => confirm(e.target.checked)}
                  />
                  I matched the amount and UTR against the receiving bank records.
                </label>
              )}
              <Button
                type="submit"
                variant={choice === 'Rejected' ? 'danger' : 'primary'}
                icon={ShieldCheck}
                loading={busy}
                disabled={approval && !confirmed}
              >
                {approval ? 'Confirm ' + money(p.amount) + ' received' : 'Confirm decision'}
              </Button>
            </>
          )}
        </form>
      )}
    </div>
  )
}
function PaymentContent({ p, link, customer = false }) {
  const { data, open, can, act, toast, refresh } = useApp(),
    target = lookup(data, p)
  const [result, setResult] = useState(null),
    [action, change] = useState(''),
    [reason, setReason] = useState('')
  const [now, tick] = useState(Date.now)
  const timer = link?.percent > 0 && ['Unpaid', 'Proof requested', 'Rejected'].includes(p.status)
  useEffect(() => {
    if (!timer) return
    const id = setInterval(() => tick(Date.now()), 1000)
    return () => clearInterval(id)
  }, [timer])
  const diff = timer ? Math.max(0, Math.ceil((Date.parse(link.offerEndsAt) - now) / 1000)) : 0
  const expected = timer ? amountFor(link).total : p.expected
  const generate = can('payments', 'create') && !data.user.companyId && !customer
  const sharing = isLive(link)
  async function adjust() {
    try {
      if (action === 'Waive') await act('waive', { id: p.id, reason })
      else await act('save', { entity: 'payments', record: { id: p.id, status: 'Unpaid' } })
      toast('Invoice updated')
      change('')
    } catch {}
  }
  return (
    <div className="stack">
      <div className="toolbar">
        <div>
          <h3>{target?.name}</h3>
          <span className="muted small">
            {p.type === 'Deposit' ? 'Refundable deposit' : (target?.package || '') + ' · ' + p.type} · {p.id}
          </span>
        </div>
        <Badge status={p.status} />
      </div>
      {p.status === 'Verified' ? (
        <>
          <div className="row positive">
            <CheckCircle2 size={19} />
            {p.partial ? 'Partial payment verified' : 'Payment verified'}
          </div>
          <Receipt p={p} target={target} />
          {result?.url && (
            <>
              <h3>Share secure account access</h3>
              <p>Login email · {result.email}</p>
              <Share
                target={target}
                message={
                  data.settings.templates?.welcome ||
                  'Welcome to Creatons, ' + target.name + '. Please set your password within 24 hours.'
                }
                url={result.url}
              />
            </>
          )}
          {result?.balance && (
            <Button onClick={() => open('payment', { id: result.balance.id })}>
              Review remaining {money(result.balance.expected)}
            </Button>
          )}
          {customer && (
            <a className="btn primary" href="/?signin=1">
              Go to sign in
            </a>
          )}
        </>
      ) : p.status === 'Waived' ? (
        <div className="notice">This invoice has been waived.</div>
      ) : p.status === 'Pending' ? (
        customer ? (
          <div className="pay-center notice">
            <Hourglass />
            <b>Payment submitted successfully.</b>Verification is in progress.
          </div>
        ) : (
          <Review p={p} onResult={setResult} />
        )
      ) : (
        <>
          {p.reviewRemarks && <div className="notice">{p.reviewRemarks}</div>}
          {timer && diff > 0 && (
            <div className="between notice">
              <span className="row">
                <Clock size={17} />
                {link.percent}% offer ends in
              </span>
              <b>
                {[Math.floor(diff / 3600), Math.floor(diff / 60) % 60, diff % 60]
                  .map((n) => String(n).padStart(2, '0'))
                  .join(':')}
              </b>
            </div>
          )}
          {link && p.type !== 'Deposit' ? (
            <Bill values={link} expected={expected} discount={timer ? undefined : p.discount} />
          ) : (
            <div className="bill">
              <div>
                Due date<b>{date(p.due)}</b>
              </div>
              <div>
                {p.status === 'Unbilled' ? 'Expected amount' : 'Total payable'}
                <b>{money(expected)}</b>
              </div>
            </div>
          )}
          {generate && (
            <div className="row wrap">
              <Button
                icon={Link2}
                variant="secondary"
                onClick={() =>
                  open('paymentLink', sharing ? { id: link.id } : { paymentId: p.id, companyId: p.companyId })
                }
              >
                {sharing ? 'Manage link' : 'Generate payment link'}
              </Button>
              {p.status === 'Unbilled' && can('payments', 'edit') && (
                <Button onClick={() => change('Generate')}>Generate invoice</Button>
              )}
              {can('payments', 'approve') &&
                p.type === 'Renewal' &&
                ['Unpaid', 'Unbilled'].includes(p.status) && (
                  <Button variant="ghost" onClick={() => change('Waive')}>
                    Waive charge
                  </Button>
                )}
            </div>
          )}
          {p.status !== 'Unbilled' && (can('payments', 'create') || customer) && (
            <>
              <Receiving payment={p} expected={expected} />
              <ProofForm p={p} expected={expected} />
            </>
          )}
        </>
      )}
      {!customer && p.history?.length > 0 && (
        <details>
          <summary>Verification history</summary>
          {p.history.map((x, i) => (
            <div className="pay-history" key={i}>
              <strong>{x.status}</strong> · {x.actor}
              <p>{x.remarks}</p>
              <small className="muted">{pretty(x.createdAt)}</small>
            </div>
          ))}
        </details>
      )}
      {action && (
        <Modal
          title={action + ' invoice?'}
          onClose={() => change('')}
          footer={
            <Button
              variant={action === 'Waive' ? 'danger' : 'primary'}
              disabled={action === 'Waive' && !reason.trim()}
              onClick={adjust}
            >
              Confirm {action.toLowerCase()}
            </Button>
          }
        >
          {action === 'Waive' ? (
            <div className="stack">
              <p>Waive {money(p.expected)} and extend the subscription without collecting a payment.</p>
              <Field label="Reason" required>
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
            </div>
          ) : (
            <p>
              Bill {target.name} for {money(p.expected)}?
            </p>
          )}
        </Modal>
      )}
    </div>
  )
}
export function PaymentDialog() {
  const { data, dialog, close } = useApp(),
    p = data.payments.find((p) => p.id === dialog.id),
    l = data.links.find((l) => l.paymentId === p?.id && l.status !== 'Disabled')
  return (
    <Drawer
      title={p?.status === 'Pending' ? 'Payment verification' : 'Payment details'}
      onClose={close}
      width={515}
    >
      {p ? <PaymentContent key={p.id} p={p} link={l} /> : <Empty title="Payment unavailable" />}
    </Drawer>
  )
}
export function PublicPayment() {
  const { data } = useApp(),
    partner = data.partners[0],
    l = data.link
  return (
    <main className="customer-payment">
      <div className="row pay-brand">
        <img alt="" src={partner?.logo?.url ? endpoint(partner.logo.url) : '/logo.svg'} />
        {partner?.brand || partner?.brandName || data.settings.general?.name || 'Creatons HR Capital'}
      </div>
      <Card title={l.type === 'Deposit' ? 'Partner deposit' : 'Subscription payment'}>
        {data.payments[0] ? (
          <PaymentContent p={data.payments[0]} link={l} customer />
        ) : (
          <Empty title="This payment isn’t available" />
        )}
      </Card>
      <p className="muted small">
        Secure payment reference · {l.paymentId} · Valid until {pretty(l.expiresAt)}
      </p>
    </main>
  )
}
const paymentFilters = [
  'All',
  'Pending',
  'Unpaid',
  'Verified',
  'Unbilled',
  'Proof requested',
  'Rejected',
  'Partial',
  'Waived',
  'Overdue',
  'Deposits',
]
export function Payments() {
  const { data, go, open, route, can } = useApp()
  const [status, filter] = useState(route.status || 'All'),
    [q, search] = useState(route.q || ''),
    [pg, set] = useState(1),
    [tab, select] = useState(route.tab || 'Transactions')
  const links = tab === 'Payment links'
  const map = useMemo(() => new Map([...data.companies, ...data.partners].map((x) => [x.id, x])), [data])
  const bills = data.payments,
    commercial = bills.filter((p) => p.type !== 'Deposit')
  const rows = (links ? data.links : bills).filter((p) => {
    const person = map.get(p.companyId || p.partnerId)
    if (route.companyId && p.companyId !== route.companyId) return false
    if (route.partnerId && person?.partnerId !== route.partnerId && p.partnerId !== route.partnerId)
      return false
    const ok =
      links ||
      status === 'All' ||
      (status === 'Deposits'
        ? p.type === 'Deposit'
        : status === 'Overdue'
          ? totalDue(p) && daysTo(p.due) < 0
          : status === 'Partial'
            ? p.partial
            : p.status === status)
    return (
      ok &&
      [person?.name, person?.id, p.paymentId, p.id, p.utr, p.type, p.receipt]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase())
    )
  })
  const choose = (v) => {
    filter(v)
    set(1)
    select('Transactions')
  }
  useEffect(() => {
    if (route.id) open('payment', { id: route.id })
  }, [route.id])
  return (
    <Page
      title="Payments & Verification"
      subtitle="Review incoming payments and check proofs against your bank records."
      actions={
        can('payments', 'create') &&
        !data.user.companyId && (
          <Button icon={Link2} onClick={() => open('paymentLink')}>
            Generate payment link
          </Button>
        )
      }
    >
      <Stats
        items={[
          {
            icon: FileCheck2,
            label: 'Awaiting verification',
            value: num(bills.filter((p) => p.status === 'Pending').length),
            onClick: () => choose('Pending'),
          },
          {
            label: 'Revenue received',
            icon: HandCoins,
            value: money(
              sum(
                commercial.filter((p) => p.status === 'Verified'),
                (p) => p.amount,
              ),
            ),
            onClick: () => choose('Verified'),
          },
          {
            label: 'Overdue',
            icon: Clock,
            value: money(
              sum(
                commercial.filter((p) => daysTo(p.due) < 0),
                totalDue,
              ),
            ),
            onClick: () => choose('Overdue'),
          },
          {
            label: 'Deposits received',
            icon: Wallet,
            value: money(
              sum(
                bills.filter((p) => p.status === 'Verified' && p.type === 'Deposit'),
                (p) => p.amount,
              ),
            ),
            onClick: () => choose('Deposits'),
          },
        ]}
      />
      <Card className="stack">
        {!data.user.companyId && can('payments', 'create') && (
          <Tabs
            items={['Transactions', 'Payment links']}
            value={tab}
            onChange={(v) => {
              set(1)
              search('')
              select(v)
            }}
          />
        )}
        <div className="toolbar">
          <div className="row wrap">
            <Search
              value={q}
              onChange={(v) => {
                search(v)
                set(1)
              }}
              placeholder="Search company, ID or UTR…"
            />
            {!links && (
              <select aria-label="Payment status" value={status} onChange={(e) => choose(e.target.value)}>
                {paymentFilters.map((s) => (
                  <option value={s} key={s}>
                    {s === 'All' ? 'All payments' : s === 'Pending' ? 'Pending verification' : s}
                  </option>
                ))}
              </select>
            )}
          </div>
          {!links && can('payments', 'export') && (
            <ExportButtons
              rows={rows.map((p) => ({
                Company: map.get(p.companyId || p.partnerId)?.name,
                ID: p.id,
                Type: p.type,
                Date: date(p.date),
                Expected: p.expected,
                Submitted: p.amount,
                UTR: p.utr,
                Status: p.status,
                Receipt: p.receipt,
              }))}
              title="Payments"
            />
          )}
        </div>
        {rows.length ? (
          <div className={'table-wrap payments-table ' + (links ? 'links-view' : '')}>
            <table>
              <thead>
                <tr>
                  {(links
                    ? ['Account', 'Reference', 'Type', 'Expires', 'Status', 'Action']
                    : ['Account', 'Date', 'Type', 'Amount due', 'UTR', 'Status', 'Action']
                  ).map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(pg * 12 - 12, pg * 12).map((p) => {
                  const target = map.get(p.companyId || p.partnerId),
                    view = () => open(links ? 'paymentLink' : 'payment', { id: p.id })
                  return (
                    <tr key={p.id} className="clickable" onClick={view}>
                      <td>
                        <b>{target?.name || '—'}</b>
                        <div className="small muted">{p.id}</div>
                      </td>
                      {links ? (
                        <>
                          <td>{p.paymentId}</td>
                          <td>{p.kind}</td>
                          <td>{date(p.expiresAt)}</td>
                        </>
                      ) : (
                        <>
                          <td>{date(p.date)}</td>
                          <td>{p.type}</td>
                          <td className="strong">{money(p.expected)}</td>
                          <td>{p.utr || '—'}</td>
                        </>
                      )}
                      <td>
                        <Badge
                          status={
                            links && !isLive(p) && !['Disabled', 'Verified', 'Activated'].includes(p.status)
                              ? 'Expired'
                              : p.status
                          }
                        />
                        {p.partial && <small> Partial</small>}
                      </td>
                      <td>
                        <Button variant="secondary" size="sm">
                          {p.status === 'Pending' && can('payments', 'approve') ? 'Verify' : 'View'}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title={links ? 'No matching links' : 'No matching transactions'} />
        )}
        <Pager page={pg} total={rows.length} size={12} onChange={set} />
      </Card>
    </Page>
  )
}
const renewalFilters = [
  'All',
  'Today',
  'Within 7 days',
  'Within 15 days',
  'Within 30 days',
  'Expired',
  'Grace period',
  'Payment pending',
  'Locked',
  'Renewed',
]
function RenewalCalendar({ list, onSelect }) {
  const [offset, set] = useState(0)
  const t = new Date(today()),
    start = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + offset, 1))
  const count = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate()
  const dates = Object.groupBy(list, (c) => c.expiry)
  return (
    <div className="stack">
      <div className="between">
        <IconBtn label="Previous month" icon={ChevronLeft} onClick={() => set(offset - 1)} />
        <h2>{start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h2>
        <IconBtn label="Next month" icon={ChevronRight} onClick={() => set(offset + 1)} />
      </div>
      <div className="pay-calendar">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((s) => (
          <span key={s}>{s}</span>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const d = shiftDay(i, day(start)),
            n = dates[d]?.length
          return (
            <button
              key={d}
              disabled={!n}
              className={d === today() ? 'current' : ''}
              style={{ gridColumnStart: i === 0 ? start.getUTCDay() + 1 : undefined }}
              onClick={() => onSelect(d)}
            >
              {i + 1}
              {n > 0 && (
                <b>
                  {n}
                  <span> due</span>
                </b>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
export function Subscriptions() {
  const { data, go, open, act, can, route, toast } = useApp()
  const [status, choose] = useState(route.filter || (route.subset ? 'Within 7 days' : 'All')),
    [q, search] = useState(''),
    [pg, set] = useState(1),
    [tab, select] = useState('List'),
    [focus, pick] = useState(''),
    [extend, edit] = useState(null),
    [valid, until] = useState('')
  const unpaid = new Map(data.payments.filter(totalDue).map((p) => [p.companyId, p]))
  const renewed = new Set(
    data.payments.filter((p) => p.type === 'Renewal' && p.status === 'Verified').map((p) => p.companyId),
  )
  const companies = data.companies.filter((c) => c.expiry).sort((a, b) => a.expiry.localeCompare(b.expiry))
  const subset = route.subset && JSON.parse(sessionStorage.getItem('renewals') || '[]')
  function match(c, s) {
    const n = daysTo(c.expiry)
    switch (s) {
      case 'All':
        return true
      case 'Today':
        return n === 0
      case 'Expired':
        return n < 0
      case 'Grace period':
        return n < 0 && n >= -data.settings.pricing.grace
      case 'Payment pending':
        return unpaid.has(c.id)
      case 'Locked':
        return c.status === 'Locked'
      case 'Renewed':
        return renewed.has(c.id)
      default:
        return n >= 0 && n <= +s.split(' ')[1]
    }
  }
  const list = companies.filter(
    (c) =>
      (!subset || subset.includes(c.id)) &&
      match(c, status) &&
      [c.id, c.name, c.package].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  )
  const rows = focus ? list.filter((c) => c.expiry === focus) : list
  const filter = (s) => {
    choose(s)
    set(1)
    pick('')
  }
  async function save() {
    try {
      await act('save', {
        entity: 'companies',
        record: { id: extend.id, expiry: valid },
        reason: 'Subscription extension',
      })
      edit(null)
      toast('Subscription extended')
    } catch {}
  }
  return (
    <Page
      title="Subscriptions & Renewals"
      subtitle="Track due dates, prepare reminders and manage renewal payments."
      actions={
        can('settings', 'edit') && (
          <Button variant="secondary" onClick={() => go('settings', { tab: 'Renewals' })}>
            Renewal settings
          </Button>
        )
      }
    >
      <Stats
        items={['Today', 'Within 7 days', 'Within 30 days', 'Expired'].map((s) => ({
          label: s,
          value: num(companies.filter((c) => match(c, s)).length),
          icon: CalendarDays,
          onClick: () => filter(s),
        }))}
      />
      <Card className="stack">
        <div className="toolbar">
          <Tabs
            items={['List', 'Calendar']}
            value={tab}
            onChange={(v) => {
              select(v)
              set(1)
              pick('')
            }}
          />
          <div className="row wrap">
            <Search
              placeholder="Search company or ID"
              value={q}
              onChange={(v) => {
                search(v)
                set(1)
              }}
            />
            <select value={status} aria-label="Renewal filter" onChange={(e) => filter(e.target.value)}>
              {renewalFilters.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
        {route.subset && (
          <div className="between notice">
            Filtered from dashboard
            <button className="link" onClick={() => go('subscriptions')}>
              Clear filter
            </button>
          </div>
        )}
        {tab === 'Calendar' && (
          <RenewalCalendar
            list={list}
            onSelect={(d) => {
              pick(d)
              set(1)
            }}
          />
        )}
        {focus && (
          <div className="between notice">
            Due {date(focus)}
            <button className="link" onClick={() => pick('')}>
              Clear date
            </button>
          </div>
        )}
        {(tab !== 'Calendar' || focus) && (
          <>
            {rows.length ? (
              <div className="table-wrap renewals-table">
                <table>
                  <thead>
                    <tr>
                      {['Company', 'Plan', 'Amount', 'Expiry', 'Access', 'Actions'].map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(pg * 10 - 10, pg * 10).map((c) => (
                      <tr key={c.id}>
                        <td>
                          <button
                            className="link"
                            onClick={() => go('companies', { id: c.id, tab: 'Subscription' })}
                          >
                            {c.name}
                          </button>
                          <div className="muted small">{c.id}</div>
                        </td>
                        <td>
                          {c.package}
                          <p className="small muted">{c.frequency}</p>
                        </td>
                        <td>{money(c.price)}</td>
                        <td className={daysTo(c.expiry) < 0 ? 'error' : ''}>{date(c.expiry)}</td>
                        <td>
                          <Badge status={c.status} />
                        </td>
                        <td>
                          <div className="row">
                            {can('companies', 'edit') && !data.user.companyId && !data.user.partnerId && (
                              <>
                                <IconBtn
                                  icon={Mail}
                                  label="Prepare reminder"
                                  onClick={() => open('reminder', { companyId: c.id })}
                                />
                                <IconBtn
                                  icon={CalendarPlus}
                                  label="Extend validity"
                                  onClick={() => {
                                    edit(c)
                                    until(shiftDay(30, c.expiry > today() ? c.expiry : today()))
                                  }}
                                />
                              </>
                            )}
                            {unpaid.has(c.id) ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => open('payment', { id: unpaid.get(c.id).id })}
                              >
                                View bill
                              </Button>
                            ) : (
                              !data.user.companyId &&
                              can('payments', 'create') && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  icon={Link2}
                                  onClick={() => open('paymentLink', { companyId: c.id })}
                                >
                                  Renew
                                </Button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty title="No subscriptions match this filter" />
            )}
            <Pager size={10} total={rows.length} page={pg} onChange={set} />
          </>
        )}
      </Card>
      {extend && (
        <Modal
          title="Extend validity"
          subtitle={extend.name}
          onClose={() => edit(null)}
          footer={
            <Button disabled={!valid || valid <= extend.expiry || valid < today()} onClick={save}>
              Confirm extension
            </Button>
          }
        >
          <div className="stack">
            <p>Current expiry · {date(extend.expiry)}</p>
            <Field label="New expiry date">
              <input
                type="date"
                min={shiftDay(1, extend.expiry)}
                value={valid}
                onChange={(e) => until(e.target.value)}
              />
            </Field>
            <p className="muted small">Existing invoices and access restrictions remain unchanged.</p>
          </div>
        </Modal>
      )}
    </Page>
  )
}
