import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  ClipboardCheck,
  CloudCheck,
  CreditCard,
  Download,
  FileCheck2,
  FileText,
  Info,
  LayoutGrid,
  Link2,
  List,
  MapPin,
  Pencil,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserRound,
  Users,
  X,
  ArrowUpRight,
  CircleAlert,
  Mail,
  Phone,
  Send,
  ReceiptText,
} from 'lucide-react'
import './company.css'

const statuses = ['Active', 'Inactive', 'Suspended', 'Locked', 'Pending', 'Trial']
const industries = [
  'Agriculture',
  'Automotive',
  'Construction',
  'Education',
  'Finance',
  'Healthcare',
  'Hospitality',
  'IT & Software',
  'Logistics',
  'Manufacturing',
  'Pharmaceuticals',
  'Professional Services',
  'Retail',
  'Textiles',
  'Other',
]
const types = [
  'Proprietorship',
  'Partnership',
  'Private Limited',
  'Public Limited',
  'LLP',
  'Trust',
  'Society',
  'Factory',
  'Educational Institution',
  'Hospital',
  'Others',
]
const sources = ['Direct', 'White-Label Partner', 'Referral', 'Sales Executive']
const periods = ['Monthly', 'Quarterly', 'Half-yearly', 'Yearly']
const docTypes = [
  'GST Registration',
  'MSME / Udyam',
  'PF Registration',
  'ESIC Registration',
  'Professional Tax',
  'Factory Licence',
  'Pollution Certificate',
  'Renewal Certificate',
  'Fire Safety Certificate',
  'Shops and Establishments',
  'Other Certificates',
]
const setupSteps = [
  ['Company details', 'Business and registration'],
  ['Contact & address', 'People and locations'],
  ['Compliance', 'Registrations and licences'],
  ['Package', 'Plan and billing cycle'],
  ['Payment & discount', 'Review charges and offer'],
  ['Verification', 'Confirm payment proof'],
  ['Account activation', 'Issue login access'],
  ['Company setup', 'Complete HR settings'],
]
const profileTabs = [
  'Overview',
  'Company details',
  'Employees',
  'HR configuration',
  'Statutory settings',
  'Documents',
  'Compliance',
  'Holidays',
  'Subscription',
  'Payments',
  'Referrals',
  'Activity logs',
]
const pins = {
  638001: ['Erode', 'Erode', 'Tamil Nadu'],
  638011: ['Erode', 'Erode', 'Tamil Nadu'],
  638002: ['Erode', 'Erode', 'Tamil Nadu'],
  638004: ['Erode', 'Erode', 'Tamil Nadu'],
  641001: ['Coimbatore', 'Coimbatore', 'Tamil Nadu'],
  641004: ['Coimbatore', 'Coimbatore', 'Tamil Nadu'],
  600001: ['Chennai', 'Chennai', 'Tamil Nadu'],
  600017: ['Chennai', 'Chennai', 'Tamil Nadu'],
  641601: ['Tiruppur', 'Tiruppur', 'Tamil Nadu'],
  636001: ['Salem', 'Salem', 'Tamil Nadu'],
  625001: ['Madurai', 'Madurai', 'Tamil Nadu'],
  620001: ['Tiruchirappalli', 'Tiruchirappalli', 'Tamil Nadu'],
  560001: ['Bengaluru', 'Bengaluru Urban', 'Karnataka'],
  500001: ['Hyderabad', 'Hyderabad', 'Telangana'],
  400001: ['Mumbai', 'Mumbai City', 'Maharashtra'],
  411001: ['Pune', 'Pune', 'Maharashtra'],
  110001: ['New Delhi', 'New Delhi', 'Delhi'],
  700001: ['Kolkata', 'Kolkata', 'West Bengal'],
  682001: ['Kochi', 'Ernakulam', 'Kerala'],
  695001: ['Thiruvananthapuram', 'Thiruvananthapuram', 'Kerala'],
  380001: ['Ahmedabad', 'Ahmedabad', 'Gujarat'],
  302001: ['Jaipur', 'Jaipur', 'Rajasthan'],
}
const factoryFields = [
  ['registration', 'Factory registration number'],
  ['licence', 'Factory licence number'],
  ['address', 'Factory address'],
  ['occupier', 'Occupier details'],
  ['manager', 'Factory manager'],
  ['activity', 'Manufacturing activity'],
  ['capacity', 'Approved employee capacity', 'number'],
  ['power', 'Connected power'],
  ['authority', 'Licence issuing authority'],
  ['validity', 'Licence valid until', 'date'],
  ['renewals', 'Renewal history'],
  ['safety', 'Safety certificates'],
  ['pollution', 'Pollution control approvals'],
  ['inspection', 'Inspection records'],
]
const localDate = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10)
const daysUntil = (date) =>
  date ? Math.round((Date.parse(date.slice(0, 10)) - Date.parse(localDate())) / 86400000) : Infinity
const normalise = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
const matches = (input, ...values) => !input || values.some((v) => normalise(v).includes(normalise(input)))
const todayOrFuture = () => localDate()
const initials = (name) =>
  (name || '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
const fieldsWithValue = (obj) => Object.entries(obj).filter(([, v]) => v || v === 0)
const toggleValue = (list, val) => (list.includes(val) ? list.filter((v) => v !== val) : [...list, val])

function Inputs({ values, set, spec }) {
  return spec.map(([key, label, kind = 'text', attrs = {}]) => {
    const { wide, upper, ...props } = attrs
    const common = {
      ...props,
      name: key,
      value: values[key] ?? '',
      onChange: (e) => set({ [key]: upper ? e.target.value.toUpperCase() : e.target.value }),
    }
    return (
      <label key={key} className={'co-field' + (wide ? ' co-wide' : '')}>
        <span>
          {label}
          {attrs.required && <b className="co-star"> *</b>}
        </span>
        {Array.isArray(kind) ? (
          <select {...common}>
            <option value="">Select…</option>
            {kind.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : kind === 'textarea' ? (
          <textarea rows={3} {...common} />
        ) : (
          <input type={kind} {...(kind === 'number' ? { min: 0 } : {})} {...common} />
        )}
      </label>
    )
  })
}

function Segments({ items, value, onSelect, label }) {
  const current = useRef(null)
  const track = useRef(null)
  const [arrows, setArrows] = useState([false, false])
  function update() {
    const t = track.current
    if (t) setArrows([t.scrollLeft > 1, t.scrollLeft + t.clientWidth < t.scrollWidth - 1])
  }
  useEffect(() => {
    const t = track.current,
      el = current.current
    if (el && t) {
      if (el.offsetLeft < t.scrollLeft) t.scrollLeft = el.offsetLeft - 18
      else if (el.offsetLeft + el.offsetWidth > t.clientWidth + t.scrollLeft)
        t.scrollLeft = el.offsetLeft + el.offsetWidth - t.clientWidth + 18
    }
    update()
    const obs = new ResizeObserver(update)
    if (t) obs.observe(t)
    return () => obs.disconnect()
  }, [value])
  return (
    <div className="co-tabs" role="group" aria-label={label}>
      {arrows[0] && (
        <button
          type="button"
          className="co-scroll"
          aria-label="Scroll left"
          onClick={() => track.current.scrollBy({ left: -240, behavior: 'smooth' })}
        >
          <ChevronLeft size={16} />
        </button>
      )}
      <div ref={track} onScroll={update}>
        {items.map((item) => {
          const [text, count] = Array.isArray(item) ? item : [item]
          return (
            <button
              ref={value === text ? current : null}
              aria-pressed={value === text}
              type="button"
              key={text}
              onClick={() => onSelect(text)}
            >
              {text}
              {count != null && <span>{count}</span>}
            </button>
          )
        })}
      </div>
      {arrows[1] && (
        <button
          type="button"
          className="co-scroll"
          aria-label="Scroll right"
          onClick={() => track.current.scrollBy({ left: 240, behavior: 'smooth' })}
        >
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  )
}

function DefinitionList({ details }) {
  return (
    <dl className="co-grid co-defs">
      {fieldsWithValue(details).map(([label, v]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function RecordSearch({ value, onChange, placeholder }) {
  return (
    <label className="co-search">
      <Search size={16} />
      <input
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
function Toggle({ checked, onChange, children, required }) {
  return (
    <label className="co-toggle">
      <input
        required={required}
        type="checkbox"
        checked={!!checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {children}
    </label>
  )
}

function Pager({ total, page, setPage, size = 12 }) {
  const pages = Math.ceil(total / size)
  if (!total) return null
  return (
    <div className="co-pager">
      <span>
        {page * size + 1}–{Math.min(total, (page + 1) * size)} of {total.toLocaleString('en-IN')}
      </span>
      {pages > 1 && (
        <div>
          <button type="button" disabled={!page} aria-label="Previous page" onClick={() => setPage(page - 1)}>
            <ChevronLeft size={16} />
          </button>
          <span>
            {page + 1} / {pages}
          </span>
          <button
            type="button"
            disabled={page >= pages - 1}
            aria-label="Next page"
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
import {
  useApp,
  money,
  num,
  date,
  priceFor,
  exportRows,
  Page,
  Card,
  Button,
  IconBtn,
  Badge,
  Modal,
  Empty,
  FileInput,
  Stats,
  Avatar,
  Confirm,
} from './ui'

const mobileAttrs = {
  pattern: '[0-9]{10}',
  title: 'Enter a 10-digit mobile number',
  inputMode: 'numeric',
  maxLength: 10,
}
const pinAttrs = {
  pattern: '[1-9][0-9]{5}',
  title: 'Enter a 6-digit PIN code',
  inputMode: 'numeric',
  maxLength: 6,
}
const empAttrs = { required: true, min: 1, max: 10000000 }
const percentAttrs = { min: 0, max: 100, step: 0.01 }
const required = { required: true }

function CompanyFields({ c, set, simple = false, editing = false, customer = false }) {
  const { data } = useApp()
  const source = c.source || (c.partnerId ? 'White-Label Partner' : 'Direct')
  const partner = data.partners.find((p) => p.id === c.partnerId)
  const [partnerQuery, setPartnerQuery] = useState(partner?.name || c.partnerId || '')
  const corporate = [
    ['name', 'Company name as per PAN', 'text', required],
    ['tradeName', 'Trade name'],
    ['email', 'Official email address', 'email', required],
    ['mobile', 'Company mobile number', 'tel', mobileAttrs],
    ['employees', 'Number of employees', 'number', { ...empAttrs, disabled: customer }],
  ]
  return (
    <>
      <div className="co-grid">
        <Inputs
          values={c}
          set={set}
          spec={
            simple
              ? [corporate[0], ['contact', 'Contact person', 'text', required], ...corporate.slice(2)]
              : [
                  ...corporate,
                  ['type', 'Company type', types],
                  ['industry', 'Industry', industries],
                  ['branches', 'Number of branches', 'number'],
                  [
                    'pan',
                    'Company PAN',
                    'text',
                    {
                      pattern: '[A-Z]{5}[0-9]{4}[A-Z]',
                      title: 'Enter a PAN in the format ABCDE1234F',
                      upper: true,
                      maxLength: 10,
                    },
                  ],
                  ['establishment', 'Date of establishment', 'date', { max: localDate() }],
                  ['website', 'Website', 'url', { placeholder: 'https://' }],
                ]
          }
        />
        {!(customer || data.user?.partnerId) && (
          <>
            <label className="co-field">
              Registration source
              <select
                value={source}
                onChange={(e) => {
                  setPartnerQuery('')
                  set({
                    source: e.target.value,
                    partnerId: '',
                    referredBy: editing ? c.referredBy : '',
                    executive: '',
                  })
                }}
              >
                {sources.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            {source === sources[1] && (
              <label className="co-field">
                White-label partner *
                <input
                  value={partnerQuery}
                  list="co-partners"
                  required
                  placeholder="Search by name or ID"
                  onChange={(e) => {
                    const value = e.target.value
                    setPartnerQuery(value)
                    const p = data.partners.find((p) =>
                      [p.id, p.name, p.name + ' · ' + p.id].map(normalise).includes(normalise(value)),
                    )
                    set({ partnerId: p?.id || '' })
                  }}
                />
                <datalist id="co-partners">
                  {data.partners
                    .filter((p) => p.status === 'Active' || p.id === c.partnerId)
                    .map((p) => (
                      <option key={p.id}>
                        {p.name} · {p.id}
                      </option>
                    ))}
                </datalist>
                <span className="muted small">{partner?.id || 'Select an active partner'}</span>
              </label>
            )}
            {source === sources[2] && (
              <Inputs
                values={c}
                set={set}
                spec={[
                  ['referredBy', 'Referral code', 'text', { required: true, upper: true, disabled: editing }],
                ]}
              />
            )}
            {source === sources[3] && (
              <Inputs values={c} set={set} spec={[['executive', 'Sales executive', 'text', required]]} />
            )}
          </>
        )}
      </div>
      {!simple && (
        <div className="co-grid">
          <FileInput label="Company logo" value={c.logo} onChange={(logo) => set({ logo })} />
          <FileInput label="PAN document" value={c.panFile} onChange={(panFile) => set({ panFile })} />
        </div>
      )}
    </>
  )
}

function ContactFields({ c, set }) {
  const { data } = useApp()
  function location(patch) {
    const p = patch.pin
    if (p?.length === 6) {
      const found = data.companies.find((o) => o.pin === p && o.city && o.state)
      const suggestion = pins[p] || (found && [found.city, found.district, found.state])
      if (suggestion) [patch.city, patch.district, patch.state] = suggestion
    }
    if (patch.sameAddress || (c.sameAddress && patch.address != null))
      patch.operatingAddress = patch.address ?? c.address
    set(patch)
  }
  return (
    <>
      <div className="co-grid">
        <Inputs
          values={c}
          set={set}
          spec={[
            ['contact', 'Authorised person', 'text', required],
            ['designation', 'Designation'],
            ['contactMobile', 'Mobile number', 'tel', mobileAttrs],
            ['whatsapp', 'WhatsApp number', 'tel', mobileAttrs],
            ['contactEmail', 'Contact email', 'email'],
            ['altContact', 'Alternative contact', 'tel', mobileAttrs],
          ]}
        />
      </div>
      <h3 className="co-heading">
        <MapPin size={17} />
        Business address
      </h3>
      <div className="co-grid">
        <Inputs
          values={c}
          set={location}
          spec={[
            ['address', 'Registered office address', 'text', { ...required, wide: true }],
            ['pin', 'PIN code', 'text', { ...pinAttrs, required: true }],
            ['city', 'City', 'text', required],
            ['district', 'District', 'text', required],
            ['state', 'State', 'text', required],
            ['country', 'Country', 'text', required],
          ]}
        />
        <div className="co-wide">
          <Toggle checked={c.sameAddress} onChange={(sameAddress) => location({ sameAddress })}>
            Operational address is the same
          </Toggle>
        </div>
        {!c.sameAddress && (
          <Inputs
            values={c}
            set={set}
            spec={[['operatingAddress', 'Operational address', 'text', { wide: true }]]}
          />
        )}
      </div>
    </>
  )
}

function ProfessionalTax({ doc, set }) {
  const slabs = doc.slabs || [],
    payments = doc.history || []
  return (
    <div className="stack">
      <div className="co-grid">
        <Inputs
          values={doc}
          set={set}
          spec={[
            ['authority', 'Municipality or authority'],
            ['frequency', 'Payment frequency', periods],
            ['method', 'Payment method', ['Cash', 'UPI', 'Bank transfer', 'Other']],
            ['due', 'Payment due date', 'date'],
          ]}
        />
      </div>
      <div className="toolbar">
        <strong>Salary slabs</strong>
        <Button variant="secondary" size="sm" icon={Plus} onClick={() => set({ slabs: [...slabs, {}] })}>
          Add slab
        </Button>
      </div>
      {slabs.map((slab, i) => (
        <div className="co-entry" key={i}>
          <Inputs
            values={slab}
            set={(patch) => set({ slabs: slabs.map((s, j) => (i === j ? { ...s, ...patch } : s)) })}
            spec={[
              ['min', 'From (₹)', 'number'],
              ['max', 'Through (₹)', 'number'],
              ['deduction', 'Deduction (₹)', 'number'],
            ]}
          />
          <IconBtn
            label="Remove slab"
            icon={Trash2}
            onClick={() => set({ slabs: slabs.filter((_, j) => j !== i) })}
          />
        </div>
      ))}
      <div className="toolbar">
        <strong>Tax payment history</strong>
        <Button variant="secondary" size="sm" icon={Plus} onClick={() => set({ history: [...payments, {}] })}>
          Add payment
        </Button>
      </div>
      {payments.map((item, i) => {
        const update = (patch) => set({ history: payments.map((s, j) => (i === j ? { ...s, ...patch } : s)) })
        return (
          <div className="co-grid" key={i}>
            <Inputs
              values={item}
              set={update}
              spec={[
                ['date', 'Payment date', 'date', { max: localDate() }],
                ['amount', 'Amount paid (₹)', 'number'],
              ]}
            />
            <FileInput label="Challan" value={item.challan} onChange={(challan) => update({ challan })} />
            <FileInput label="Receipt" value={item.receipt} onChange={(receipt) => update({ receipt })} />
            <Button
              variant="ghost"
              size="sm"
              icon={Trash2}
              onClick={() => set({ history: payments.filter((_, j) => j !== i) })}
            >
              Remove payment
            </Button>
          </div>
        )
      })}
    </div>
  )
}

function DocumentFields({ doc, set, review = false }) {
  const options = ['Applicable', 'Not Applicable', 'Applied / Pending', 'Available', 'Expired']
  const reminders = doc.reminders || [90, 60, 30, 15, 7]
  return (
    <div className="stack">
      <div className="co-grid">
        <Inputs values={doc} set={set} spec={[['applicability', 'Applicability', options]]} />
        {doc.name === 'Other Certificates' && (
          <Inputs
            values={doc}
            set={set}
            spec={[
              ['customName', 'Certificate name', 'text', { required: review || !!(doc.file || doc.number) }],
            ]}
          />
        )}
        {doc.applicability !== 'Not Applicable' && (
          <Inputs
            values={doc}
            set={set}
            spec={[
              [
                'number',
                {
                  'PF Registration': 'Establishment code',
                  'GST Registration': 'GSTIN',
                  'ESIC Registration': 'Employer code',
                }[doc.name] || 'Registration or licence number',
                'text',
                { upper: true },
              ],
              ['issue', 'Issue date', 'date', { max: localDate() }],
              ['expiry', 'Expiry date', 'date', { min: doc.issue }],
              ['renewal', 'Renewal date', 'date'],
            ]}
          />
        )}
      </div>
      {doc.applicability !== 'Not Applicable' && (
        <>
          {doc.name === 'Professional Tax' && <ProfessionalTax doc={doc} set={set} />}
          {doc.name === 'Renewal Certificate' && (
            <Inputs values={doc} set={set} spec={[['certificateType', 'Certificate type']]} />
          )}
          <FileInput label="Certificate" value={doc.file} onChange={(file) => set({ file })} />
          <div>
            <div className="co-label">Remind before expiry</div>
            <div className="row wrap">
              {[90, 60, 30, 15, 7].map((n) => (
                <Toggle
                  key={n}
                  checked={reminders.includes(n)}
                  onChange={() => set({ reminders: toggleValue(reminders, n) })}
                >
                  {n} days
                </Toggle>
              ))}
            </div>
          </div>
        </>
      )}
      {doc.status === 'Rejected' && (
        <p className="error">Rejected · {doc.reason || 'Please supply a new document.'}</p>
      )}
      {review && !!doc.versions?.length && (
        <details>
          <summary>Version history ({doc.versions.length})</summary>
          {doc.versions.map((v, i) => (
            <p key={i}>
              <a className="link" href={v.file?.url || v.url} target="_blank" rel="noreferrer">
                {v.file?.name || v.name || 'Previous upload'}
              </a>{' '}
              · {date(v.createdAt || v.date)}
            </p>
          ))}
        </details>
      )}
    </div>
  )
}

function DocumentSteps({ c, set, docs, setDocs }) {
  const { data } = useApp()
  const isFactory = c.type === 'Factory'
  const rules = (data.settings.checklist || []).filter((r) =>
    ['type', 'industry', 'state'].every((k) => !r[k] || normalise(r[k]) === normalise(c[k])),
  )
  const names = [...new Set([...rules.map((r) => r.name), ...docTypes])]
  return (
    <>
      {isFactory && (
        <details className="co-expander" open>
          <summary>
            <Building2 size={17} />
            Factory compliance
            <ChevronDown size={16} />
          </summary>
          <div className="co-grid">
            <Inputs
              values={c.factory || {}}
              set={(p) => set({ factory: { ...c.factory, ...p } })}
              spec={factoryFields}
            />
            <FileInput
              label="Additional statutory documents"
              value={c.factory?.file}
              onChange={(file) => set({ factory: { ...c.factory, file } })}
            />
          </div>
        </details>
      )}
      <p className="muted">
        Expand the registrations that apply. You can also add documents after registration.
      </p>
      <div className="co-expander-list">
        {names.map((name) => {
          const doc = docs.find((d) => d.name === name) || { name, applicability: 'Applicable' }
          const rule = rules.find((r) => r.name === name)
          return (
            <details className="co-expander" key={name}>
              <summary>
                <FileText size={17} />
                {name}
                {doc.file ? (
                  <CheckCircle2 size={16} color="var(--green)" />
                ) : rule ? (
                  <small>Recommended</small>
                ) : null}
                <ChevronDown size={16} />
              </summary>
              <div className="stack">
                {rule?.regulation && <p className="notice">{rule.regulation}</p>}
                <DocumentFields
                  doc={doc}
                  set={(patch) => setDocs([...docs.filter((d) => d.name !== name), { ...doc, ...patch }])}
                />
                {docs.some((d) => d.name === name) && (
                  <div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDocs(docs.filter((d) => d.name !== name))}
                    >
                      Clear entry
                    </Button>
                  </div>
                )}
              </div>
            </details>
          )
        })}
      </div>
    </>
  )
}

function PlanSelector({ c, set }) {
  const { data } = useApp()
  const pricing = data.settings.pricing
  const quote = priceFor(+c.employees, pricing, c.frequency)
  return (
    <>
      <div className="co-plans">
        {[pricing.name || 'Basic', 'Moderate', 'Premium'].map((name, i) => (
          <div className="co-plan" key={i}>
            <div className="between">
              <strong>{name}</strong>
              {!i && <CheckCircle2 size={18} />}
            </div>
            <small>{i ? 'Coming soon' : num(c.employees) + ' employees'}</small>
            {!i && (
              <div>
                <b>{money(quote)}</b> <small> / cycle</small>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="co-grid">
        <Inputs
          values={c}
          set={set}
          spec={[
            ['frequency', 'Billing frequency', periods, required],
            ['customPrice', 'Custom price per cycle (₹)', 'number', { placeholder: String(quote) }],
          ]}
        />
      </div>
      <div className="notice">
        Renewals use payment reminders and manual verification. Automatic debit is coming soon.
      </div>
    </>
  )
}

function Quote({ quote, set, price }) {
  const { data } = useApp()
  const discount =
    Math.round(
      (quote.appliesTo === 'Subscription'
        ? price
        : quote.appliesTo === 'Both'
          ? price + Number(quote.onboarding)
          : Number(quote.onboarding)) * Number(quote.percent),
    ) / 100
  const beforeTax = Number(quote.onboarding) + Number(price) - discount
  const tax = Math.round(beforeTax * Number(quote.tax)) / 100
  const offers = data.offers.filter((o) => o.status === 'Active')
  return (
    <>
      <div className="co-grid">
        {!!offers.length && (
          <label className="co-field co-wide">
            Use saved offer
            <select
              value={quote.offerId || ''}
              onChange={(e) => {
                const o = offers.find((o) => o.id === e.target.value) || data.settings.discount
                set({ percent: o.percent, hours: o.hours, appliesTo: o.appliesTo, offerId: o.id || '' })
              }}
            >
              <option value="">Default early payment offer</option>
              {offers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <Inputs
          values={quote}
          set={(p) =>
            set({ ...p, ...(['appliesTo', 'percent', 'hours'].some((k) => k in p) ? { offerId: '' } : {}) })
          }
          spec={[
            ['onboarding', 'Onboarding fee (₹)', 'number', required],
            ['tax', 'Applicable tax (%)', 'number', { ...percentAttrs, ...required }],
            ['percent', 'Early payment discount (%)', 'number', { ...percentAttrs, ...required }],
            ['appliesTo', 'Apply discount to', ['Onboarding', 'Subscription', 'Both'], required],
            ['hours', 'Offer valid for (hours)', 'number', { min: 1, ...required }],
            ['days', 'Link valid for (days)', 'number', { min: 1, ...required }],
          ]}
        />
      </div>
      <div className="co-bill">
        <div>
          <span>Onboarding</span>
          {money(+quote.onboarding)}
        </div>
        <div>
          <span>Subscription</span>
          {money(+price)}
        </div>
        <div>
          <span>Early payment discount</span>
          <span style={{ color: 'var(--green)' }}>− {money(discount)}</span>
        </div>
        <div>
          <span>Tax</span>
          {money(tax)}
        </div>
        <div>
          <strong>Total payable</strong>
          <strong>{money(beforeTax + tax)}</strong>
        </div>
      </div>
      <div className="notice">
        The account stays pending until an administrator verifies the payment against bank records.
      </div>
    </>
  )
}

function Wizard({ draft, customer = false }) {
  const { data, act, go, open, toast, can } = useApp()
  const { pricing, discount } = data.settings
  const initial = draft?.data
  const [c, update] = useState(
    () =>
      initial?.company ||
      (customer
        ? { country: 'India', sameAddress: true, ...data.companies.find((o) => o.id === data.link.companyId) }
        : null) || {
        source: data.user?.partnerId ? sources[1] : 'Direct',
        partnerId: data.user?.partnerId || '',
        country: 'India',
        sameAddress: true,
        frequency: pricing.frequency || 'Monthly',
        branches: 1,
      },
  )
  const [step, setStep] = useState(initial?.step || 0)
  const [method, choose] = useState(initial?.method || 'Manual')
  const [documents, setDocuments] = useState(initial?.documents || [])
  const [quote, changeQuote] = useState(initial?.quote || { ...discount, tax: pricing.tax || 0 })
  const [saving, setSaving] = useState(false)
  const [draftState, changeState] = useState(initial ? 'Saved' : '')
  const [draftId] = useState(() => draft?.id || crypto.randomUUID())
  const form = useRef()
  const timer = useRef()
  const lastSave = useRef(Promise.resolve())
  const idSaved = useRef(!!draft)
  const simple = method === 'Link'
  const allowBill = can('payments', 'create') || data.user?.role === 'Super Admin'
  const steps = customer || !allowBill ? [0, 1, 2] : simple ? [0, 3, 4] : [0, 1, 2, 3, 4]
  const last = steps.at(-1) === step
  const price =
    c.customPrice == null || c.customPrice === ''
      ? priceFor(+c.employees || 1, pricing, c.frequency)
      : Number(c.customPrice)
  const onboarding =
    quote.onboarding ?? (+c.employees >= 50 ? pricing.largeOnboarding : pricing.onboarding) ?? 0
  const saveDraft = (refresh = false) => {
    const record = { kind: 'Company', id: draftId, data: { company: c, step, method, documents, quote } }
    changeState('Saving…')
    lastSave.current = lastSave.current
      .catch(() => {})
      .then(() => act('save', { entity: 'drafts', record }, refresh))
      .then(() => {
        changeState('Saved')
        idSaved.current = true
      })
    return lastSave.current
  }
  useEffect(() => {
    if (customer || saving || (!c.name && !c.email && !idSaved.current)) return
    changeState('Unsaved changes')
    timer.current = setTimeout(() => saveDraft().catch(() => changeState('Save failed')), 650)
    return () => clearTimeout(timer.current)
  }, [step, method, c, documents, quote])
  const set = (patch) => update((o) => ({ ...o, ...patch }))
  const move = (step) => {
    setStep(step)
    form.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  async function later() {
    clearTimeout(timer.current)
    setSaving(true)
    try {
      await saveDraft(true)
      toast('Company draft saved')
      go('companies')
    } catch {
      setSaving(false)
      changeState('Save failed')
    }
  }
  async function submit(e) {
    e.preventDefault()
    if (saving) return
    if (!c.name.trim()) return toast('Enter the registered company name', 'error')
    if (!customer && c.source === sources[1] && !c.partnerId)
      return toast('Select an active partner from the list', 'error')
    if (!last) {
      move(steps[steps.indexOf(step) + 1])
      return
    }
    setSaving(true)
    clearTimeout(timer.current)
    try {
      if (customer) {
        const safeKeys = [
          'id',
          'name',
          'tradeName',
          'pan',
          'mobile',
          'email',
          'contact',
          'address',
          'operatingAddress',
          'sameAddress',
          'pin',
          'district',
          'state',
          'city',
          'country',
          'designation',
          'whatsapp',
          'altContact',
          'contactEmail',
          'contactMobile',
          'industry',
          'type',
          'establishment',
          'branches',
          'website',
          'factory',
          'panFile',
          'logo',
        ]
        await act(
          'save',
          { entity: 'companies', record: Object.fromEntries(safeKeys.map((k) => [k, c[k]])), documents },
          false,
        )
        await act('updateLink', { id: data.link.id, operation: 'complete' })
        return
      }
      const record = {
        ...c,
        name: c.name.trim(),
        email: c.email.trim(),
        employees: +c.employees,
        price,
        package: pricing.name || 'Basic',
      }
      const link = allowBill
        ? {
            ...quote,
            onboarding: +onboarding,
            percent: +quote.percent,
            hours: +quote.hours,
            tax: +quote.tax,
            days: +quote.days,
            kind: simple ? 'Registration' : 'Payment',
            subscription: price,
          }
        : undefined
      await lastSave.current.catch(() => {})
      const created = await act('save', {
        entity: 'companies',
        record,
        documents: simple ? [] : documents,
        link,
      })
      if (idSaved.current) await act('deleteDraft', { id: draftId }).catch(() => {})
      go('companies', { id: created.record.id, share: created.link?.id })
      toast('Company registered · ' + created.record.id)
    } catch {
      setSaving(false)
    }
  }
  const content = (
    <form className="co-wizard" onSubmit={submit} ref={form}>
      <aside className="co-steps">
        {[...steps, ...(customer || !allowBill ? [] : [5, 6, 7])].map((n, i) => (
          <button
            type="button"
            key={n}
            className={n === step ? 'current' : n < step ? 'done' : ''}
            aria-current={n === step ? 'step' : undefined}
            disabled={n >= step}
            onClick={() => move(n)}
          >
            <span>{n < step ? <Check size={15} /> : i + 1}</span>
            <div>
              <strong>{setupSteps[n][0]}</strong>
              <small>{setupSteps[n][1]}</small>
            </div>
          </button>
        ))}
      </aside>
      <Card className="co-step">
        <div className="stack">
          <div className="co-step-name">
            <small>
              Step {steps.indexOf(step) + 1} of {steps.length + (customer || !allowBill ? 0 : 3)}
            </small>
            <h2>{setupSteps[step][0]}</h2>
          </div>
          {step === 0 && (
            <>
              {!customer && allowBill && (
                <div className="co-method">
                  <button type="button" aria-pressed={!simple} onClick={() => choose('Manual')}>
                    <Pencil size={17} />
                    Register manually
                  </button>
                  <button type="button" aria-pressed={simple} onClick={() => choose('Link')}>
                    <Link2 size={17} />
                    Send registration link
                  </button>
                </div>
              )}
              {simple && (
                <div className="notice">
                  Enter the billing details, then share a secure link so the company can complete its
                  registration.
                </div>
              )}
              <CompanyFields c={c} set={set} simple={simple} customer={customer} />
            </>
          )}
          {step === 1 && <ContactFields c={c} set={set} />}
          {step === 2 && <DocumentSteps c={c} set={set} docs={documents} setDocs={setDocuments} />}
          {step === 3 && <PlanSelector c={c} set={set} />}
          {step === 4 && (
            <Quote
              quote={{ ...quote, onboarding }}
              set={(p) => changeQuote({ ...quote, ...p })}
              price={price}
            />
          )}
          <div className="toolbar co-steps-footer">
            <div>
              {step > 0 && (
                <Button
                  icon={ChevronLeft}
                  variant="secondary"
                  onClick={() => move(steps[steps.indexOf(step) - 1])}
                  disabled={saving}
                >
                  Previous
                </Button>
              )}
            </div>
            <Button type="submit" disabled={saving}>
              {saving
                ? 'Saving…'
                : !last
                  ? 'Next'
                  : customer
                    ? 'Continue to payment'
                    : !allowBill
                      ? 'Create company'
                      : simple
                        ? 'Generate registration link'
                        : 'Create company & payment link'}
              {!last && <ArrowRight size={16} />}
            </Button>
          </div>
        </div>
      </Card>
    </form>
  )
  return customer ? (
    <div className="co-public">
      <h1>Register {c.name}</h1>
      {content}
    </div>
  ) : (
    <Page
      title="Add company"
      subtitle="The company ID is assigned on registration."
      actions={
        <>
          {draftState && (
            <span className="row muted small" role="status">
              <CloudCheck size={16} />
              {draftState}
            </span>
          )}
          <Button variant="secondary" disabled={saving} onClick={later}>
            Save & continue later
          </Button>
          <IconBtn
            icon={X}
            label="Close registration"
            onClick={() => (c.name || c.email || idSaved.current ? later() : go('companies'))}
          />
        </>
      }
    >
      {content}
    </Page>
  )
}
export function PublicRegistration() {
  return <Wizard customer />
}

function companyFinancials(company, payments) {
  const list = payments.filter((p) => p.companyId === company.id)
  const paid = list.filter((p) => p.status === 'Verified')
  const unpaid = list.filter((p) => !['Verified', 'Unbilled', 'Waived'].includes(p.status))
  const balance = unpaid.reduce((s, p) => s + Number(p.expected || 0), 0)
  return {
    list,
    paid,
    unpaid,
    balance,
    status: !list.length
      ? 'Unbilled'
      : unpaid.some((p) => p.status === 'Pending')
        ? 'Pending'
        : unpaid.length
          ? 'Unpaid'
          : paid.length
            ? 'Paid'
            : list.some((p) => p.status === 'Waived')
              ? 'Waived'
              : 'Unbilled',
  }
}

function CompanyName({ c, small = false }) {
  return (
    <div className="row co-name">
      <Avatar src={c.logo?.url} name={c.name} size={small ? 33 : 42} />
      <div>
        <strong>{c.name}</strong>
        <small>{[c.id, c.city].filter(Boolean).join(' · ')}</small>
      </div>
    </div>
  )
}

function getExport(c, payment) {
  return {
    'Company ID': c.id,
    Company: c.name,
    'Trade name': c.tradeName,
    Employees: c.employees,
    Partner: c.partnerId || 'Direct',
    Package: c.package,
    Payment: payment.status,
    Outstanding: payment.balance,
    Expiry: c.expiry,
    Status: c.status,
    Contact: c.contact,
    Email: c.email,
    Mobile: c.mobile,
    City: c.city,
    District: c.district,
    State: c.state,
    PIN: c.pin,
  }
}

function Directory() {
  const { data, act, can, route, go } = useApp()
  const [subset, setSubset] = useState(() => {
    if (route.ids) return new Set(route.ids.split(','))
    if (route.subset === 'dashboard') {
      try {
        return new Set(JSON.parse(sessionStorage.getItem('dashboard-ids') || '[]'))
      } catch {
        return new Set()
      }
    }
    return null
  })
  const [query, search] = useState(route.q || '')
  const [status, setStatus] = useState(route.status || 'All')
  const [partnerId, setPartnerId] = useState(route.partnerId || '')
  const [unpaid, setUnpaid] = useState(route.unpaid === '1')
  const [pin, setPin] = useState(route.pin || '')
  const [region, setRegion] = useState(route.district || route.city || route.state || '')
  const [page, setPage] = useState(0)
  const [view, setView] = useState(window.innerWidth < 700 ? 'Cards' : 'Table')
  const [sort, setSort] = useState({})
  const [filters, setFilters] = useState(!!(partnerId || unpaid || pin || region))
  const [discard, setDiscard] = useState(null)
  const drafts = data.drafts.filter((d) => d.kind === 'Company')
  const payments = new Map()
  data.payments.forEach((p) => {
    if (!payments.has(p.companyId)) payments.set(p.companyId, [])
    payments.get(p.companyId).push(p)
  })
  const filtered = data.companies.filter(
    (c) =>
      (!subset || subset.has(c.id)) &&
      matches(
        query,
        c.name,
        c.id,
        c.tradeName,
        c.email,
        c.contact,
        c.pin,
        c.mobile,
        c.city,
        c.district,
        c.state,
        c.partnerId,
      ) &&
      matches(pin, c.pin) &&
      matches(region, c.state, c.district, c.city) &&
      (!partnerId || (partnerId === 'Direct' ? !c.partnerId : c.partnerId === partnerId)) &&
      (!unpaid || companyFinancials(c, payments.get(c.id) || []).unpaid.length),
  )
  const visible = filtered.filter((c) => status === 'All' || status === c.status)
  const order = (field) => setSort({ field, dir: sort.field === field ? -sort.dir : 1 })
  if (sort.field)
    visible.sort(
      (a, b) =>
        String(a[sort.field] ?? '').localeCompare(String(b[sort.field] ?? ''), 'en', { numeric: true }) *
        sort.dir,
    )
  const items = visible.slice(page * 12, page * 12 + 12)
  useEffect(() => setPage(0), [status, partnerId, query, unpaid, pin, region, sort])
  const clear = () => {
    setSubset(null)
    search('')
    setStatus('All')
    setPartnerId('')
    setUnpaid(false)
    setPin('')
    setRegion('')
  }
  const detail = (c) => go('companies', { id: c.id })
  const financials = (c) => companyFinancials(c, payments.get(c.id) || [])
  return (
    <Page
      title="Companies"
      subtitle={num(data.companies.length) + ' registered companies'}
      actions={
        <>
          {can('companies', 'export') && (
            <Button
              variant="secondary"
              disabled={!visible.length}
              icon={Download}
              onClick={() =>
                exportRows(
                  'Companies',
                  visible.map((c) => getExport(c, financials(c))),
                )
              }
            >
              Export
            </Button>
          )}
          {can('companies', 'create') && (
            <Button icon={Plus} onClick={() => go('companies', { add: '1' })}>
              Add company
            </Button>
          )}
        </>
      }
    >
      {drafts.length > 0 && (
        <Card title="Continue registration">
          {drafts.map((d) => (
            <div className="toolbar co-draft" key={d.id}>
              <div>
                <strong>{d.data.company?.name || 'Untitled company'}</strong>
                <div className="muted small">{setupSteps[d.data.step]?.[0]}</div>
              </div>
              <div className="row">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => go('companies', { add: '1', draft: d.id })}
                >
                  Resume <ArrowRight size={14} />
                </Button>
                <IconBtn icon={Trash2} label="Delete draft" onClick={() => setDiscard(d)} />
              </div>
            </div>
          ))}
        </Card>
      )}
      {discard && (
        <Confirm
          danger
          title="Delete this draft?"
          message="The saved registration details will be permanently discarded."
          onClose={() => setDiscard(null)}
          onConfirm={async () => {
            await act('deleteDraft', { id: discard.id })
            setDiscard(null)
          }}
        />
      )}
      {subset && (
        <div className="notice toolbar">
          <span>Filtered to dashboard results</span>
          <Button variant="secondary" size="sm" onClick={() => go('companies')}>
            Show all companies
          </Button>
        </div>
      )}
      <Card className="co-directory">
        <Segments
          label="Company status"
          items={['All', ...statuses].map((s) => [
            s,
            num(s === 'All' ? filtered.length : filtered.filter((c) => c.status === s).length),
          ])}
          value={status}
          onSelect={setStatus}
        />
        <div className="co-filters">
          <RecordSearch value={query} onChange={search} placeholder="Search companies, IDs or PINs" />
          <div className="row">
            <Button
              icon={SlidersHorizontal}
              variant="secondary"
              aria-expanded={filters}
              onClick={() => setFilters(!filters)}
            >
              Filters
              {[partnerId, region, unpaid, pin].filter(Boolean).length
                ? ' (' + [partnerId, region, unpaid, pin].filter(Boolean).length + ')'
                : ''}
            </Button>
            <div className="co-view">
              {['Table', 'Cards'].map((v, i) => (
                <IconBtn
                  key={v}
                  label={v + ' view'}
                  icon={i ? LayoutGrid : List}
                  aria-pressed={v === view}
                  onClick={() => setView(v)}
                />
              ))}
            </div>
          </div>
        </div>
        {filters && (
          <div className="co-filters co-filter-panel">
            <label className="co-field">
              Partner
              <select value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
                <option value="">All sources</option>
                <option>Direct</option>
                {data.partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.id}
                  </option>
                ))}
              </select>
            </label>
            <label className="co-field">
              State, district or city
              <input placeholder="Any location" value={region} onChange={(e) => setRegion(e.target.value)} />
            </label>
            <label className="co-field">
              PIN code
              <input
                inputMode="numeric"
                maxLength={6}
                placeholder="All PINs"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
              />
            </label>
            <Toggle checked={unpaid} onChange={setUnpaid}>
              Unpaid only
            </Toggle>
            <Button variant="ghost" onClick={clear}>
              Clear filters
            </Button>
          </div>
        )}
        {!items.length ? (
          <Empty
            title="No companies found"
            text="Try another company name or filter."
            action={
              <Button variant="secondary" onClick={clear}>
                Clear filters
              </Button>
            }
          />
        ) : view === 'Cards' ? (
          <div className="co-cards">
            {items.map((c) => (
              <button className="co-tile" key={c.id} onClick={() => detail(c)}>
                <div className="between">
                  <CompanyName c={c} small />
                  <ArrowUpRight size={17} />
                </div>
                <DefinitionList
                  details={{
                    Employees: num(c.employees),
                    Partner: c.partnerId || 'Direct',
                    Package: c.package,
                    Expiry: date(c.expiry),
                  }}
                />
                <div className="between">
                  <Badge status={c.status} />
                  <span className="small muted">{financials(c).status}</span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {[
                    ['Company', 'name'],
                    ['Employees', 'employees'],
                    ['Partner', 'partnerId'],
                    ['Package'],
                    ['Payment'],
                    ['Expiry', 'expiry'],
                    ['Status'],
                    [''],
                  ].map(([label, field]) => (
                    <th
                      key={label}
                      aria-sort={
                        field && sort.field === field
                          ? sort.dir === 1
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      {field ? (
                        <button className="co-th" onClick={() => order(field)}>
                          {label}
                          <ArrowUpDown size={12} />
                        </button>
                      ) : (
                        label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="clickable" onClick={() => detail(c)}>
                    <td>
                      <button type="button" className="co-bare">
                        <CompanyName c={c} small />
                      </button>
                    </td>
                    <td>{num(c.employees)}</td>
                    <td>{c.partnerId || 'Direct'}</td>
                    <td>{c.package}</td>
                    <td>
                      <span className={'co-dot ' + financials(c).status}>{financials(c).status}</span>
                    </td>
                    <td>{date(c.expiry)}</td>
                    <td>
                      <Badge status={c.status} />
                    </td>
                    <td>
                      <ChevronRight size={15} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} setPage={setPage} total={visible.length} />
      </Card>
    </Page>
  )
}

function CompanyAction({ kind, c, onClose }) {
  const { act, toast } = useApp()
  const [patch, change] = useState({})
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const statuses = ['Active', 'Inactive', 'Suspended', 'Locked']
  const set = (p) => change((o) => ({ ...o, ...p }))
  const restricted = ['Locked', 'Suspended'].includes(patch.status)
  async function submit(e) {
    e.preventDefault()
    if (restricted && !reason.trim()) return toast('Enter a reason for this restriction', 'error')
    if (!Object.keys(patch).length) return onClose()
    if (patch.source === sources[1] && !patch.partnerId)
      return toast('Select an active white-label partner', 'error')
    setBusy(true)
    try {
      const record = { id: c.id, ...patch }
      if ('employees' in patch) record.employees = +patch.employees
      await act('save', { entity: 'companies', record, reason })
      toast('Company updated')
      onClose()
    } catch {
      setBusy(false)
    }
  }
  return (
    <Modal
      title={kind}
      subtitle={c.name}
      width={kind === 'Account status' ? 480 : 700}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            form="co-action"
            type="submit"
            variant={restricted ? 'danger' : 'primary'}
            loading={busy}
            disabled={!Object.keys(patch).length}
          >
            {kind === 'Account status' ? 'Confirm change' : 'Save changes'}
          </Button>
        </>
      }
    >
      <form id="co-action" className="stack" onSubmit={submit}>
        {kind === 'Edit company' && (
          <>
            <CompanyFields c={{ ...c, ...patch }} set={set} editing />
            <h3>Contact & address</h3>
            <ContactFields c={{ country: 'India', ...c, ...patch }} set={set} />
          </>
        )}
        {kind === 'Account status' && (
          <>
            <div className="row">
              Current status <Badge status={c.status} />
            </div>
            <Inputs
              values={patch}
              set={set}
              spec={[['status', 'Change status to', statuses.filter((s) => s !== c.status), required]]}
            />
            {patch.status && (
              <div className="notice">
                {patch.status === 'Active'
                  ? 'This will restore company access.'
                  : 'Access to the company account will be restricted.'}{' '}
                This action will be recorded in the activity log.
              </div>
            )}
            <label className="co-field">
              Reason{restricted ? ' *' : ' (optional)'}
              <textarea
                rows={3}
                value={reason}
                required={restricted}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
          </>
        )}
        {kind === 'Extend subscription' && (
          <>
            <div className="notice">Current expiry · {date(c.expiry)}</div>
            <Inputs
              values={patch}
              set={set}
              spec={[
                [
                  'expiry',
                  'New expiry date',
                  'date',
                  {
                    required: true,
                    min: new Date(
                      Date.parse(daysUntil(c.expiry) > 0 && c.expiry ? c.expiry : localDate()) + 86400000,
                    )
                      .toISOString()
                      .slice(0, 10),
                  },
                ],
              ]}
            />
            <label className="co-field">
              Reason *
              <textarea rows={2} required value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
          </>
        )}
      </form>
    </Modal>
  )
}

function SetupForm({ tab, c, save, canEdit }) {
  const [s, change] = useState(c.setup || {})
  const set = (patch) => change((o) => ({ ...o, ...patch }))
  const list = s.holidays || []
  const employeeDocs = [
    'PAN',
    'Aadhaar',
    'Bank details',
    'Proof of address',
    'Qualifications',
    'Previous employment',
  ]
  const update = (e) => {
    e.preventDefault()
    save({ setup: { ...s, [tab]: true } })
  }
  return (
    <form className="stack" onSubmit={update}>
      <fieldset className="co-set stack" disabled={!canEdit}>
        {tab === 'Employees' && (
          <>
            <div className="notice">
              {num(c.employees)} registered employees. Select the documents each employee must submit.
            </div>
            <div className="co-grid">
              {employeeDocs.map((name) => (
                <Toggle
                  key={name}
                  checked={(s.mandatory || []).includes(name)}
                  onChange={() => set({ mandatory: toggleValue(s.mandatory || [], name) })}
                >
                  {name}
                </Toggle>
              ))}
            </div>
            <div className="co-grid">
              <Inputs
                values={s}
                set={set}
                spec={[
                  ['otherDocuments', 'Other required documents'],
                  ['complete', 'Employees with complete documents', 'number', { max: c.employees }],
                ]}
              />
            </div>
            <div className="muted">
              {Math.round(((s.complete || 0) / Math.max(c.employees, 1)) * 100)}% of employee documents
              complete
            </div>
          </>
        )}
        {tab === 'HR configuration' && (
          <div className="co-grid">
            <Inputs
              values={s}
              set={set}
              spec={[
                ['attendance', 'Attendance mode', ['Manual', 'Biometric', 'Mobile', 'Web'], required],
                ['workWeek', 'Work week', ['Monday to Friday', 'Monday to Saturday', 'Rotating shifts']],
                ['leave', 'Annual leave (days)', 'number'],
                ['payCycle', 'Payroll cycle', periods, required],
                ['payDay', 'Monthly payroll day', 'number', { min: 1, max: 31 }],
                ['deduction', 'Other deductions (%)', 'number', percentAttrs],
                ['rules', 'Payroll and deduction rules', 'textarea', { wide: true }],
              ]}
            />
          </div>
        )}
        {tab === 'Statutory settings' && (
          <div className="co-grid">
            <Inputs
              values={s}
              set={set}
              spec={[
                ['pf', 'PF establishment code'],
                ['esic', 'ESIC employer code'],
                ['pfEmployer', 'Employer PF (%)', 'number', percentAttrs],
                ['pfEmployee', 'Employee PF (%)', 'number', percentAttrs],
                ['esicEmployer', 'Employer ESIC (%)', 'number', percentAttrs],
                ['esicEmployee', 'Employee ESIC (%)', 'number', percentAttrs],
                ['tax', 'Professional tax authority'],
                ['pt', 'Professional tax deduction (₹)', 'number'],
              ]}
            />
          </div>
        )}
        {tab === 'Holidays' && (
          <>
            <FileInput
              value={s.calendar}
              label="Upload annual holiday list"
              onChange={(calendar) => set({ calendar })}
            />
            {list.map((d, i) => (
              <div key={i} className="co-entry">
                <Inputs
                  values={d}
                  set={(p) => set({ holidays: list.map((v, j) => (i === j ? { ...v, ...p } : v)) })}
                  spec={[
                    ['name', 'Holiday', 'text', required],
                    ['date', 'Date', 'date', required],
                  ]}
                />
                <IconBtn
                  label="Remove holiday"
                  icon={Trash2}
                  onClick={() => set({ holidays: list.filter((_, j) => i !== j) })}
                />
              </div>
            ))}
            <div>
              <Button variant="secondary" icon={Plus} onClick={() => set({ holidays: [...list, {}] })}>
                Add holiday
              </Button>
            </div>
          </>
        )}
      </fieldset>
      {canEdit && (
        <div>
          <Button type="submit">Save settings</Button>
        </div>
      )}
    </form>
  )
}

function ChangePackage({ c, save }) {
  const { data } = useApp()
  const [plan, update] = useState({ ...c, customPrice: '' })
  const [confirm, setConfirm] = useState(false)
  const price =
    plan.customPrice === '' ? priceFor(c.employees, data.settings.pricing, plan.frequency) : +plan.customPrice
  return (
    <>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          setConfirm(true)
        }}
      >
        <PlanSelector c={plan} set={(patch) => update({ ...plan, ...patch })} />
        <div>
          <Button type="submit">Review change</Button>
        </div>
      </form>
      {confirm && (
        <Confirm
          title="Confirm subscription change"
          message={
            'The next bill will use ' +
            money(price) +
            ' per ' +
            plan.frequency.toLowerCase() +
            ' cycle. Existing bills will keep their original amounts.'
          }
          onClose={() => setConfirm(false)}
          onConfirm={async () => {
            await save({
              frequency: plan.frequency,
              package: data.settings.pricing.name,
              customPrice: plan.customPrice,
              price,
            })
            setConfirm(false)
          }}
        />
      )}
    </>
  )
}

function SetupProgress({ c, documents, verified, select }) {
  const s = c.setup || {}
  const milestones = [
    ['Company registration', !!c.name && !!c.contact && !!c.pin, 'Company details'],
    ['Payment verification', verified, 'Payments'],
    ['PF & ESIC configuration', s['Statutory settings'], 'Statutory settings'],
    ['Employee documents', s.Employees, 'Employees'],
    ['Holiday calendar', s.calendar || s.holidays?.length, 'Holidays'],
    ...(c.type === 'Factory'
      ? [
          [
            'Factory compliance',
            documents.some(
              (d) => d.name === 'Factory Licence' && d.status === 'Verified' && daysUntil(d.expiry) > 0,
            ),
            'Compliance',
          ],
        ]
      : []),
    ['Payroll configuration', s['HR configuration'], 'HR configuration'],
  ]
  const percent = Math.round((milestones.filter(([, v]) => v).length / milestones.length) * 100)
  return (
    <div className="stack">
      <div className="between">
        <h3>Company setup</h3>
        <strong>{percent}% complete</strong>
      </div>
      <div className="co-progress">
        <div style={{ width: percent + '%' }} />
      </div>
      <div>
        {milestones.map(([key, done, target]) => (
          <button className="co-list-link" key={key} onClick={() => select(target)}>
            <span className="row">
              {done ? (
                <CheckCircle2 size={17} color="var(--green)" />
              ) : (
                <CircleDashed size={17} color="var(--muted)" />
              )}
              {key}
            </span>
            <ChevronRight size={15} />
          </button>
        ))}
      </div>
    </div>
  )
}

function Profile({ c }) {
  const { data, go, can, open, route, act, toast } = useApp()
  useEffect(() => {
    if (route.share) {
      open('paymentLink', { companyId: c.id, id: route.share })
      history.replaceState(null, '', '#companies?id=' + encodeURIComponent(c.id))
    }
  }, [])
  const [modal, setModal] = useState('')
  const [editing, setEditing] = useState(false)
  const permissions = { Payments: 'payments', Compliance: 'compliance', Documents: 'compliance' }
  const tabs = profileTabs.filter((t) => !permissions[t] || can(permissions[t], 'view'))
  const tab = tabs.find((t) => normalise(t) === normalise(route.tab)) || 'Overview'
  const select = (tab) => {
    if (!tabs.includes(tab)) return toast('This module is restricted', 'error')
    go('companies', { id: c.id, tab })
    setEditing(false)
  }
  const payments = companyFinancials(c, data.payments)
  const links = data.links.filter((l) => l.companyId === c.id)
  const documents = data.documents.filter((d) => d.companyId === c.id)
  const referrals = data.referrals.filter((r) => r.companyId === c.id)
  const logs = data.logs.filter((l) => l.companyId === c.id)
  const partner = data.partners.find((p) => p.id === c.partnerId)
  const editable = can('companies', 'edit')
  const canBill = can('payments', 'create') && !data.user?.companyId
  const routeAction = (a) => () => {
    if (a === 'paymentLink' || a === 'reminder') open(a, { companyId: c.id })
    else if (a === 'reset') open('reset', { id: c.id, name: c.name })
    else setModal(a)
  }
  async function save(patch) {
    try {
      await act('save', { entity: 'companies', record: { id: c.id, ...patch } })
      toast('Company settings saved')
      setEditing(false)
    } catch {}
  }
  const primaryPayment = payments.unpaid[0]
  const details = {
    'Company ID': c.id,
    'Registered on': date(c.createdAt),
    'Trade name': c.tradeName,
    'Company type': c.type,
    Industry: c.industry,
    'Registration source': partner?.name || c.partnerId || c.source || 'Direct',
  }
  const contact = {
    Contact: c.contact,
    Designation: c.designation,
    Email: c.contactEmail || c.email,
    Mobile: c.contactMobile || c.mobile,
    WhatsApp: c.whatsapp,
    'Other contact': c.altContact,
    Address: c.address,
    'City / PIN': [c.city, c.pin].filter(Boolean).join(' · '),
    District: c.district,
    State: c.state,
  }
  return (
    <Page
      title="Company profile"
      actions={
        <>
          {!data.user?.companyId && (
            <Button variant="secondary" icon={ArrowLeft} onClick={() => go('companies')}>
              All companies
            </Button>
          )}
          {editable && !data.user?.companyId && (
            <Button variant="secondary" icon={Pencil} onClick={routeAction('Edit company')}>
              Edit details
            </Button>
          )}
          {canBill && (
            <Button icon={Link2} onClick={routeAction('paymentLink')}>
              Payment link
            </Button>
          )}
        </>
      }
    >
      <Card className="co-profile">
        <div className="toolbar">
          <div className="row wrap">
            <CompanyName c={c} />
            <Badge status={c.status} />
          </div>
          <div className="row wrap">
            {can('companies', 'suspend') && (
              <Button variant="secondary" size="sm" onClick={routeAction('Account status')}>
                Change status
              </Button>
            )}
            {can('companies', 'reset') && (
              <Button
                variant="secondary"
                size="sm"
                disabled={!['Active', 'Trial'].includes(c.status)}
                onClick={routeAction('reset')}
              >
                Reset password
              </Button>
            )}
            {canBill && (
              <Button variant="secondary" size="sm" icon={Send} onClick={routeAction('reminder')}>
                Send reminder
              </Button>
            )}
            {can('companies', 'export') && (
              <IconBtn
                icon={Download}
                label="Export company"
                onClick={() => exportRows(c.id, [getExport(c, payments)])}
              />
            )}
          </div>
        </div>
        <Segments label="Company profile" items={tabs} value={tab} onSelect={select} />
      </Card>
      {tab === 'Overview' && (
        <>
          <Stats
            items={[
              {
                label: 'Employees',
                value: num(c.employees),
                icon: Users,
                onClick: () => select('Employees'),
              },
              { label: 'Plan', value: c.package, icon: CreditCard, onClick: () => select('Subscription') },
              {
                label: 'Expiry',
                value: date(c.expiry),
                icon: CalendarDays,
                onClick: () => select('Subscription'),
              },
              ...(can('payments', 'view')
                ? [
                    {
                      label: 'Outstanding',
                      value: money(payments.balance),
                      icon: ReceiptText,
                      onClick: () => select('Payments'),
                    },
                  ]
                : []),
            ]}
          />
          {primaryPayment && c.status === 'Pending' && (
            <div className="notice toolbar">
              <span>
                {primaryPayment.status === 'Pending'
                  ? 'Payment proof is awaiting verification.'
                  : 'Payment is required before activation.'}
              </span>
              <Button size="sm" onClick={() => open('payment', { id: primaryPayment.id })}>
                {primaryPayment.status === 'Pending' ? 'Review payment' : 'View payment'}
              </Button>
            </div>
          )}
          <div className="co-grid">
            <Card>
              <SetupProgress
                c={c}
                documents={documents}
                verified={payments.paid.length > 0}
                select={select}
              />
            </Card>
            <Card
              title="Company details"
              actions={
                <Button variant="ghost" size="sm" onClick={() => select('Company details')}>
                  View all <ArrowRight size={14} />
                </Button>
              }
            >
              <DefinitionList
                details={{
                  ...details,
                  Contact: c.contact,
                  Mobile: c.mobile,
                  Email: c.email,
                  Location: c.state,
                }}
              />
            </Card>
          </div>
        </>
      )}
      {tab === 'Company details' && (
        <div className="co-grid">
          <Card title="Registration">
            <DefinitionList
              details={{
                ...details,
                PAN: c.pan,
                Branches: c.branches,
                'Established on': c.establishment && date(c.establishment),
                Website: c.website,
                'Official email': c.email,
                'Company mobile': c.mobile,
              }}
            />
            {c.panFile?.url && (
              <a className="link" href={c.panFile.url} download={c.panFile.name}>
                Download PAN
              </a>
            )}
          </Card>
          <Card title="Contact & address">
            <DefinitionList
              details={{ ...contact, 'Operational address': c.operatingAddress, Country: c.country }}
            />
          </Card>
        </div>
      )}
      {['Employees', 'HR configuration', 'Statutory settings', 'Holidays'].includes(tab) && (
        <Card title={tab}>
          <SetupForm key={tab} c={c} tab={tab} save={save} canEdit={editable} />
        </Card>
      )}
      {['Documents', 'Compliance'].includes(tab) && (
        <>
          {tab === 'Compliance' && c.type === 'Factory' && <FactoryPanel company={c} save={save} />}
          <Compliance key={tab} company={c} isDocs={tab === 'Documents'} />
        </>
      )}
      {tab === 'Subscription' && (
        <Card
          title="Current subscription"
          actions={
            editable &&
            !data.user?.companyId && (
              <div className="row wrap">
                {can('companies', 'price') && (
                  <Button size="sm" variant="secondary" onClick={() => setEditing(!editing)}>
                    {editing ? 'Cancel' : 'Change package'}
                  </Button>
                )}
                <Button size="sm" onClick={routeAction('Extend subscription')}>
                  Extend subscription
                </Button>
              </div>
            )
          }
        >
          <DefinitionList
            details={{
              Package: c.package,
              'Agreed price': money(c.price),
              'Billing cycle': c.frequency,
              'Next expiry': date(c.expiry),
            }}
          />
          {editing && <ChangePackage c={c} save={save} />}
        </Card>
      )}
      {tab === 'Payments' && (
        <>
          {links.length > 0 && canBill && (
            <Card title="Registration & payment links">
              {links.map((l) => (
                <button
                  key={l.id}
                  className="co-list-link"
                  onClick={() => open('paymentLink', { id: l.id, companyId: c.id })}
                >
                  <span>
                    {l.kind} · Expires {date(l.expiresAt)}
                  </span>
                  <span className="row">
                    <Badge status={l.status} />
                    <ChevronRight size={15} />
                  </span>
                </button>
              ))}
            </Card>
          )}
          <Card title="Payment history">
            {payments.list.length ? (
              payments.list.map((p) => (
                <button key={p.id} className="co-list-link" onClick={() => open('payment', { id: p.id })}>
                  <span>
                    {p.id} · {p.type}
                    <small className="muted"> {date(p.date || p.createdAt)}</small>
                  </span>
                  <span className="row wrap">
                    <strong>{money(p.expected)}</strong>
                    <Badge status={p.status} />
                    <ChevronRight size={15} />
                  </span>
                </button>
              ))
            ) : (
              <Empty title="No payment records" />
            )}
          </Card>
        </>
      )}
      {tab === 'Referrals' && (
        <Card title="Referral activity">
          <DefinitionList
            details={{
              'Referral code': c.referralCode,
              'Referred by': c.referredBy || '—',
              'Companies referred': num(referrals.length),
              'Confirmed rewards': num(
                referrals.filter((r) => ['Earned', 'Redeemed'].includes(r.status)).length,
              ),
            }}
          />
          {referrals.map((r) => (
            <div key={r.id} className="co-list-link">
              <span>{data.companies.find((v) => v.id === r.referredId)?.name || r.referredId}</span>
              <span className="row">
                {r.percent}% <Badge status={r.status} />
              </span>
            </div>
          ))}
        </Card>
      )}
      {tab === 'Activity logs' && (
        <Card title="Company activity">
          {logs.length ? (
            logs.map((l) => (
              <div key={l.id} className="co-list-link">
                <div>
                  <strong>{l.title}</strong>
                  <p className="muted small">{l.message}</p>
                </div>
                <span className="muted small">
                  {l.actor} · {date(l.createdAt)}
                </span>
              </div>
            ))
          ) : (
            <Empty title="No recent activity" />
          )}
        </Card>
      )}
      {modal && <CompanyAction kind={modal} c={c} onClose={() => setModal('')} />}
    </Page>
  )
}

function FactoryPanel({ company, save }) {
  const { can } = useApp()
  const [f, update] = useState(company.factory || {})
  return (
    <Card title="Factory compliance">
      <details className="co-expander">
        <summary>
          <Building2 size={16} />
          Factory registration & inspections
          <ChevronDown size={16} />
        </summary>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            save({ factory: f })
          }}
        >
          <fieldset className="co-grid co-set" disabled={!can('companies', 'edit')}>
            <Inputs values={f} set={(p) => update({ ...f, ...p })} spec={factoryFields} />
            <FileInput
              label="Additional statutory documents"
              value={f.file}
              onChange={(file) => update({ ...f, file })}
            />
          </fieldset>
          {can('companies', 'edit') && (
            <div>
              <Button type="submit">Save factory details</Button>
            </div>
          )}
        </form>
      </details>
    </Card>
  )
}

export function Companies() {
  const { data, route, go, can } = useApp()
  const companyId = data.user?.companyId || route.id
  const c = data.companies.find((c) => c.id === companyId)
  if (route.add === '1' && can('companies', 'create'))
    return <Wizard key={route.draft || 'new'} draft={data.drafts.find((d) => d.id === route.draft)} />
  if (companyId)
    return c ? (
      <Profile key={companyId} c={c} />
    ) : (
      <Empty
        title="Company unavailable"
        action={<Button onClick={() => go('companies')}>All companies</Button>}
      />
    )
  return <Directory key={JSON.stringify(route)} />
}

function Checklist({ close }) {
  const { data, act, toast } = useApp()
  const [rules, change] = useState(data.settings.checklist || [])
  const [busy, setBusy] = useState(false)
  function add() {
    change([...rules, { name: '', state: '', type: '', industry: '', regulation: '' }])
  }
  async function save(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await act('settings', { patch: { checklist: rules } })
      toast('Compliance checklist updated')
      close()
    } catch {
      setBusy(false)
    }
  }
  return (
    <Modal
      title="Compliance checklist"
      width={700}
      onClose={close}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="co-checklist" loading={busy}>
            Save checklist
          </Button>
        </>
      }
    >
      <form className="stack" id="co-checklist" onSubmit={save}>
        <p className="notice">
          Recommend registrations during onboarding. Leave a filter blank to include all companies.
        </p>
        {rules.map((rule, i) => (
          <div key={i} className="co-expander">
            <div className="stack">
              <div className="between">
                <strong>Requirement {i + 1}</strong>
                <IconBtn
                  label="Remove requirement"
                  icon={Trash2}
                  onClick={() => change(rules.filter((_, j) => i !== j))}
                />
              </div>
              <div className="co-grid">
                <Inputs
                  values={rule}
                  set={(p) => change(rules.map((r, j) => (j === i ? { ...r, ...p } : r)))}
                  spec={[
                    ['name', 'Document name', 'text', required],
                    ['state', 'State'],
                    ['type', 'Company type', types],
                    ['industry', 'Industry', industries],
                    ['regulation', 'Regulation or instructions', 'textarea', { wide: true }],
                  ]}
                />
              </div>
            </div>
          </div>
        ))}
        <div>
          <Button icon={Plus} variant="secondary" onClick={add}>
            Add requirement
          </Button>
        </div>
      </form>
    </Modal>
  )
}
function DocumentModal({ initial, company, close }) {
  const { data, act, can, toast } = useApp()
  const [doc, change] = useState({ applicability: 'Applicable', companyId: company?.id, ...initial })
  const [query, select] = useState(data.companies.find((c) => c.id === doc.companyId)?.name || '')
  const [decision, choose] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const editable = can('compliance', doc.id ? 'edit' : 'create')
  const canReview = can('compliance', 'approve') && doc.id
  const set = (patch) => change((x) => ({ ...x, ...patch }))
  async function save(e) {
    e?.preventDefault()
    const record = { ...doc, status: decision || 'Pending', reason: decision === 'Rejected' ? reason : '' }
    if (!record.companyId) return toast('Select a company from the search results', 'error')
    if (record.status === 'Rejected' && !reason.trim()) return toast('Enter the rejection reason', 'error')
    if (record.status === 'Verified' && !doc.file)
      return toast('Upload the certificate before verification', 'error')
    setBusy(true)
    try {
      await act('save', { entity: 'documents', record, reason: record.reason })
      toast(decision ? 'Verification recorded' : 'Document saved')
      close()
    } catch {
      setBusy(false)
    }
  }
  const names = [
    ...new Set([
      ...docTypes,
      ...(data.settings.checklist || []).map((r) => r.name),
      ...(doc.name ? [doc.name] : []),
    ]),
  ]
  return (
    <Modal
      title={doc.id ? doc.customName || doc.name : 'Add document'}
      width={650}
      onClose={close}
      footer={
        <>
          {canReview && (
            <Button variant="danger" disabled={busy} onClick={() => choose('Rejected')}>
              Reject
            </Button>
          )}
          {canReview && (
            <Button variant="secondary" disabled={busy || !doc.file} onClick={() => choose('Verified')}>
              Verify document
            </Button>
          )}
          {editable && (
            <Button form="co-doc" type="submit" loading={busy}>
              Save document
            </Button>
          )}
        </>
      }
    >
      <form className="stack" id="co-doc" onSubmit={save}>
        {company || doc.id ? (
          <div className="between">
            <strong>{query || doc.companyId}</strong>
            {doc.status && <Badge status={doc.status} />}
          </div>
        ) : (
          <label className="co-field">
            Company *
            <input
              required
              list="co-options"
              value={query}
              placeholder="Company name or ID"
              onChange={(e) => {
                const v = e.target.value
                select(v)
                const c = data.companies.find((c) =>
                  [c.id, c.name, c.name + ' · ' + c.id].map(normalise).includes(normalise(v)),
                )
                set({ companyId: c?.id || '' })
              }}
            />
            <datalist id="co-options">
              {data.companies
                .filter((c) => matches(query, c.name, c.id))
                .slice(0, 40)
                .map((c) => (
                  <option key={c.id}>
                    {c.name} · {c.id}
                  </option>
                ))}
            </datalist>
            {doc.companyId && <small>{doc.companyId}</small>}
          </label>
        )}
        {!doc.id && <Inputs values={doc} set={set} spec={[['name', 'Document type', names, required]]} />}
        <fieldset className="co-set" disabled={!editable}>
          <DocumentFields review doc={doc} set={set} />
        </fieldset>
        {doc.file && !editable && (
          <a href={doc.file.url} target="_blank" rel="noreferrer">
            View certificate
          </a>
        )}
      </form>
      {decision && (
        <Confirm
          title={decision === 'Verified' ? 'Verify this document?' : 'Reject this document?'}
          danger={decision === 'Rejected'}
          message={'Review the certificate and registration details for ' + query + ' before confirming.'}
          onClose={() => choose('')}
          onConfirm={save}
        >
          {decision === 'Rejected' && (
            <label className="co-field">
              Rejection reason *
              <textarea required value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
          )}
        </Confirm>
      )}
    </Modal>
  )
}

export function Compliance({ company, isDocs = false }) {
  const { data, route, can, open } = useApp()
  const [filter, setFilter] = useState(route.status || (route.expiring === '1' ? 'Expiring soon' : 'All'))
  const [query, search] = useState(route.q || '')
  const [page, setPage] = useState(0)
  const [doc, select] = useState(null)
  const [checklist, edit] = useState(false)
  const companies = new Map(data.companies.map((c) => [c.id, c]))
  const [subset, setSubset] = useState(() => {
    if (route.expiring === '1' && !company && sessionStorage.getItem('doc-ids')) {
      try {
        return new Set(JSON.parse(sessionStorage.getItem('doc-ids')))
      } catch {}
    }
    return null
  })
  const all = data.documents.filter(
    (d) => (!company || d.companyId === company.id) && (!subset || subset.has(d.id)),
  )
  const memberships = {
    All: () => true,
    Pending: (d) => d.status === 'Pending',
    Verified: (d) => d.status === 'Verified',
    'Expiring soon': (d) => daysUntil(d.expiry) <= 30 && daysUntil(d.expiry) >= 0,
    Expired: (d) => d.applicability === 'Expired' || daysUntil(d.expiry) < 0,
    Rejected: (d) => d.status === 'Rejected',
  }
  const list = all
    .filter((d) => {
      const c = companies.get(d.companyId)
      return (
        (memberships[filter] || memberships.All)(d) &&
        matches(query, c?.name, d.companyId, d.name, d.number, d.customName)
      )
    })
    .sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry))
  const items = list.slice(page * 12, page * 12 + 12)
  useEffect(() => setPage(0), [query, filter])
  const actions = (
    <>
      {!company && can('settings', 'edit') && (
        <Button variant="secondary" icon={Settings2} onClick={() => edit(true)}>
          Checklist
        </Button>
      )}
      {can('compliance', 'export') && (
        <Button
          variant="secondary"
          icon={Download}
          disabled={!list.length}
          onClick={() =>
            exportRows(
              'Compliance',
              list.map((d) => ({
                Company: companies.get(d.companyId)?.name,
                Document: d.customName || d.name,
                Number: d.number,
                Expiry: d.expiry,
                Status: d.status,
              })),
            )
          }
        >
          Export
        </Button>
      )}
      {can('compliance', 'create') && (
        <Button icon={Plus} onClick={() => select({})}>
          Add document
        </Button>
      )}
    </>
  )
  const panel = (
    <Card className="co-directory">
      <div className="co-filters">
        <RecordSearch placeholder="Search certificates, companies or IDs" value={query} onChange={search} />
        {company && <div className="row wrap">{actions}</div>}
      </div>
      <Segments
        label="Document status"
        value={filter}
        onSelect={setFilter}
        items={Object.keys(memberships).map((k) => [k, num(all.filter(memberships[k]).length)])}
      />
      {list.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Document</th>
                {!company && <th>Company</th>}
                <th>Expiry</th>
                <th>Verification</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => {
                const c = companies.get(d.companyId)
                const delta = daysUntil(d.expiry)
                return (
                  <tr key={d.id} className="clickable" onClick={() => select(d)}>
                    <td>
                      <button className="co-bare">
                        <strong>{d.customName || d.name}</strong>
                        <div className="muted small">{d.number || d.id}</div>
                      </button>
                    </td>
                    {!company && <td>{c ? <CompanyName c={c} small /> : d.companyId}</td>}
                    <td>
                      <span className={delta < 0 ? 'red' : delta <= 30 ? 'amber' : ''}>{date(d.expiry)}</span>
                      {delta <= 30 && (
                        <div className="muted small">
                          {delta < 0 ? 'Expired' : delta === 0 ? 'Today' : delta + ' days left'}
                        </div>
                      )}
                    </td>
                    <td>
                      <Badge status={d.status} />
                    </td>
                    <td>
                      <div className="row">
                        <Button size="sm" variant="secondary" onClick={() => select(d)}>
                          View
                        </Button>
                        {!isDocs && c && can('compliance', 'edit') && !data.user.companyId && (
                          <IconBtn
                            icon={Send}
                            label="Send expiry reminder"
                            onClick={(e) => {
                              e.stopPropagation()
                              open('reminder', {
                                companyId: d.companyId,
                                message:
                                  'Please review and renew your ' +
                                  (d.customName || d.name) +
                                  (d.expiry ? ' with expiry date ' + date(d.expiry) : '') +
                                  '.',
                              })
                            }}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title="No documents found"
          text={
            query || filter !== 'All'
              ? 'Choose another filter or search term.'
              : 'New registrations and certificates will appear here.'
          }
        />
      )}
      <Pager total={list.length} page={page} setPage={setPage} />
      {doc && <DocumentModal company={company} initial={doc} close={() => select(null)} />}
      {checklist && <Checklist close={() => edit(false)} />}
    </Card>
  )
  return company ? (
    panel
  ) : (
    <Page
      title="Compliance centre"
      subtitle="Review statutory documents and keep track of renewals."
      actions={actions}
    >
      {subset && (
        <div className="notice toolbar">
          <span>Filtered to dashboard results</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSubset(null)
              setFilter('All')
            }}
          >
            Show all documents
          </Button>
        </div>
      )}
      <Stats
        items={[
          ['All', 'Documents', FileText],
          ['Pending', 'Awaiting verification', ClipboardCheck],
          ['Expiring soon', 'Expiring in 30 days', CalendarDays],
          ['Expired', 'Expired', CircleAlert],
        ].map(([k, label, icon]) => ({
          label,
          icon,
          value: num(all.filter(memberships[k]).length),
          onClick: () => setFilter(k),
        }))}
      />
      {panel}
    </Page>
  )
}
