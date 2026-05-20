import { useState, useEffect, useCallback } from 'react'
import { CLIENTS, INTERNAL_CATEGORIES, ABSENCE_TYPES, DAYS } from './data/constants'
import { getMonday, addDays, formatDate, getWeekDates, getWeekNumber, isCurrentWeek, weekKey } from './utils/dateUtils'
import './App.css'

let _id = 0
const genId = () => `e${++_id}`

const emptyHours = () => [0, 0, 0, 0, 0]

function makeInitialEntries() {
  return {
    client: [
      { id: genId(), client: 'Acme Corporation', project: 'Website Redesign', hours: [4, 8, 8, 6, 0] },
      { id: genId(), client: 'Beta Technologies', project: 'Mobile Application', hours: [4, 0, 0, 2, 8] },
    ],
    internal: [
      { id: genId(), category: 'Team Meetings', hours: [0, 0, 0, 0, 0] },
    ],
    absence: [],
  }
}

function parseHours(v) {
  const n = parseFloat(v)
  return isNaN(n) || n < 0 ? 0 : Math.min(n, 24)
}

function rowTotal(hours) {
  return hours.reduce((s, h) => s + parseHours(h), 0)
}

function fmtH(n) {
  return Number.isInteger(n) ? `${n}h` : `${n}h`
}

// ─── HourInput ───────────────────────────────────────────────────────────────
function HourInput({ value, onChange, disabled }) {
  const [local, setLocal] = useState(value === 0 ? '' : String(value))

  useEffect(() => {
    setLocal(value === 0 ? '' : String(value))
  }, [value])

  function handleChange(e) {
    const v = e.target.value
    if (v === '' || /^\d*\.?\d*$/.test(v)) setLocal(v)
  }

  function handleBlur() {
    const n = local === '' ? 0 : parseFloat(local)
    const clamped = isNaN(n) ? 0 : Math.min(Math.max(n, 0), 24)
    onChange(clamped)
    setLocal(clamped === 0 ? '' : String(clamped))
  }

  return (
    <input
      type="text"
      inputMode="decimal"
      className="hour-input"
      value={local}
      onChange={handleChange}
      onBlur={handleBlur}
      disabled={disabled}
      placeholder="—"
    />
  )
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(onDismiss, 3500)
    return () => clearTimeout(t)
  }, [toast, onDismiss])

  if (!toast) return null
  return (
    <div className={`toast toast--${toast.type}`}>
      <span className="toast__icon">{toast.type === 'success' ? '✓' : '⚠'}</span>
      <span>{toast.message}</span>
    </div>
  )
}

// ─── AddEntryModal ────────────────────────────────────────────────────────────
function AddEntryModal({ type, onAdd, onClose }) {
  const [client, setClient] = useState(CLIENTS[0].id)
  const [project, setProject] = useState(CLIENTS[0].projects[0])
  const [category, setCategory] = useState(INTERNAL_CATEGORIES[0])
  const [absenceType, setAbsenceType] = useState(ABSENCE_TYPES[0])

  const clientData = CLIENTS.find(c => c.id === client)

  function handleClientChange(e) {
    const c = CLIENTS.find(x => x.id === e.target.value)
    setClient(c.id)
    setProject(c.projects[0])
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (type === 'client') {
      onAdd({ id: genId(), client: clientData.name, project, hours: emptyHours() })
    } else if (type === 'internal') {
      onAdd({ id: genId(), category, hours: emptyHours() })
    } else {
      onAdd({ id: genId(), absenceType, hours: emptyHours() })
    }
    onClose()
  }

  const titles = { client: 'Add Client Work', internal: 'Add Internal Work', absence: 'Add Absence' }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal__header">
          <h2 className="modal__title">{titles[type]}</h2>
          <button className="modal__close" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <form className="modal__body" onSubmit={handleSubmit}>
          {type === 'client' && (
            <>
              <div className="form-group">
                <label className="form-label">Client</label>
                <select className="form-select" value={client} onChange={handleClientChange}>
                  {CLIENTS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Project</label>
                <select className="form-select" value={project} onChange={e => setProject(e.target.value)}>
                  {clientData.projects.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </>
          )}
          {type === 'internal' && (
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-select" value={category} onChange={e => setCategory(e.target.value)}>
                {INTERNAL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          )}
          {type === 'absence' && (
            <div className="form-group">
              <label className="form-label">Absence Type</label>
              <select className="form-select" value={absenceType} onChange={e => setAbsenceType(e.target.value)}>
                {ABSENCE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          )}
          <div className="modal__footer">
            <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className={`btn btn--${type}`}>Add Row</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── TimesheetSection ─────────────────────────────────────────────────────────
function TimesheetSection({ type, entries, onHoursChange, onDelete, onAdd, disabled, weekDates }) {
  const labels = { client: 'Client Work', internal: 'Internal Work', absence: 'Absences' }
  const addLabels = { client: '+ Add Client Work', internal: '+ Add Internal Work', absence: '+ Add Absence' }

  function getRowLabel(entry) {
    if (type === 'client') return { primary: entry.client, secondary: entry.project }
    if (type === 'internal') return { primary: entry.category, secondary: null }
    return { primary: entry.absenceType, secondary: null }
  }

  return (
    <div className={`ts-section ts-section--${type}`}>
      <div className="ts-section__header">
        <span className={`ts-section__badge ts-section__badge--${type}`}>{labels[type]}</span>
      </div>
      {entries.map(entry => {
        const { primary, secondary } = getRowLabel(entry)
        const total = rowTotal(entry.hours)
        return (
          <div key={entry.id} className="ts-row">
            <div className="ts-row__label">
              <span className="ts-row__primary">{primary}</span>
              {secondary && <span className="ts-row__secondary">{secondary}</span>}
            </div>
            {entry.hours.map((h, i) => (
              <div key={i} className="ts-cell">
                <HourInput
                  value={h}
                  onChange={val => onHoursChange(type, entry.id, i, val)}
                  disabled={disabled}
                />
              </div>
            ))}
            <div className={`ts-cell ts-cell--total ${total > 0 ? 'ts-cell--total-active' : ''}`}>
              {total > 0 ? fmtH(total) : '—'}
            </div>
            <div className="ts-cell ts-cell--action">
              {!disabled && (
                <button
                  className="ts-row__delete"
                  onClick={() => onDelete(type, entry.id)}
                  title="Remove row"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )
      })}
      {entries.length === 0 && (
        <div className="ts-empty">No entries yet — click below to add one.</div>
      )}
      {!disabled && (
        <button className={`ts-add-btn ts-add-btn--${type}`} onClick={() => onAdd(type)}>
          {addLabels[type]}
        </button>
      )}
    </div>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()))
  const [allWeeks, setAllWeeks] = useState(() => ({ [weekKey(getMonday(new Date()))]: makeInitialEntries() }))
  const [status, setStatus] = useState({}) // weekKey -> 'draft' | 'submitted'
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState(null)

  const wKey = weekKey(weekStart)
  const entries = allWeeks[wKey] || { client: [], internal: [], absence: [] }
  const weekStatus = status[wKey] || 'draft'
  const isSubmitted = weekStatus === 'submitted'
  const weekDates = getWeekDates(weekStart)
  const weekNum = getWeekNumber(weekStart)
  const isCurrent = isCurrentWeek(weekStart)

  function updateEntries(updater) {
    setAllWeeks(prev => ({ ...prev, [wKey]: updater(prev[wKey] || { client: [], internal: [], absence: [] }) }))
  }

  function handleHoursChange(type, id, dayIndex, val) {
    updateEntries(prev => ({
      ...prev,
      [type]: prev[type].map(e => e.id === id ? { ...e, hours: e.hours.map((h, i) => i === dayIndex ? val : h) } : e),
    }))
  }

  function handleDelete(type, id) {
    updateEntries(prev => ({ ...prev, [type]: prev[type].filter(e => e.id !== id) }))
  }

  function handleAdd(type) {
    setModal(type)
  }

  function handleAddEntry(entry) {
    updateEntries(prev => ({ ...prev, [modal]: [...prev[modal], entry] }))
  }

  function handleSave() {
    setToast({ type: 'success', message: 'Timesheet saved as draft.' })
  }

  function handleSubmit() {
    const allHours = [...entries.client, ...entries.internal, ...entries.absence]
    const total = allHours.reduce((s, e) => s + rowTotal(e.hours), 0)
    if (total === 0) {
      setToast({ type: 'warning', message: 'Cannot submit an empty timesheet.' })
      return
    }
    setStatus(prev => ({ ...prev, [wKey]: 'submitted' }))
    setToast({ type: 'success', message: 'Timesheet submitted successfully!' })
  }

  function handleRecall() {
    setStatus(prev => ({ ...prev, [wKey]: 'draft' }))
    setToast({ type: 'success', message: 'Timesheet recalled and set back to draft.' })
  }

  function prevWeek() { setWeekStart(d => addDays(d, -7)) }
  function nextWeek() { setWeekStart(d => addDays(d, 7)) }

  const allEntries = [...entries.client, ...entries.internal, ...entries.absence]
  const dailyTotals = DAYS.map((_, i) => allEntries.reduce((s, e) => s + parseHours(e.hours[i]), 0))
  const grandTotal = dailyTotals.reduce((s, h) => s + h, 0)
  const hasOverday = dailyTotals.some(h => h > 24)
  const weekShort = `${formatDate(weekDates[0], 'range')} – ${formatDate(weekDates[4], 'range')}`

  return (
    <div className="app">
      {/* ── App Header ── */}
      <header className="app-header">
        <div className="app-header__inner">
          <div className="app-header__brand">
            <div className="app-header__logo">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="3" width="7" height="7" rx="1.5" fill="currentColor" opacity="0.9"/>
                <rect x="14" y="3" width="7" height="7" rx="1.5" fill="currentColor" opacity="0.6"/>
                <rect x="3" y="14" width="7" height="7" rx="1.5" fill="currentColor" opacity="0.6"/>
                <rect x="14" y="14" width="7" height="7" rx="1.5" fill="currentColor"/>
              </svg>
            </div>
            <span className="app-header__name">TimePro</span>
          </div>
          <div className="app-header__meta">
            <span className="app-header__week-label">Week {weekNum}</span>
            <span className="app-header__week-range">{weekShort}</span>
            <span className={`status-badge status-badge--${weekStatus}`}>
              {weekStatus === 'submitted' ? 'Submitted' : 'Draft'}
            </span>
          </div>
          <div className="app-header__user">
            <div className="app-header__avatar">JD</div>
            <div>
              <div className="app-header__user-name">Jane Doe</div>
              <div className="app-header__user-role">Senior Developer</div>
            </div>
          </div>
        </div>
      </header>

      {/* ── Week Navigator ── */}
      <div className="week-nav">
        <div className="week-nav__inner">
          <button className="week-nav__btn" onClick={prevWeek}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 18l-6-6 6-6"/>
            </svg>
            Previous
          </button>
          <div className="week-nav__center">
            <span className="week-nav__title">
              {isCurrent && <span className="week-nav__current-dot" />}
              Week of {formatDate(weekStart, 'full')}
            </span>
            {isCurrent && <span className="week-nav__pill">Current Week</span>}
          </div>
          <button className="week-nav__btn" onClick={nextWeek}>
            Next
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 18l6-6-6-6"/>
            </svg>
          </button>
        </div>
      </div>

      {/* ── Main Content ── */}
      <main className="main">
        <div className="timesheet-card">

          {/* ── Column Headers ── */}
          <div className="ts-header">
            <div className="ts-header__label">Description</div>
            {weekDates.map((d, i) => (
              <div key={i} className={`ts-header__day ${isCurrentDay(d) ? 'ts-header__day--today' : ''}`}>
                <span className="ts-header__day-name">{DAYS[i]}</span>
                <span className="ts-header__day-date">{formatDate(d, 'day')}</span>
              </div>
            ))}
            <div className="ts-header__total">Total</div>
            <div className="ts-header__action" />
          </div>

          {/* ── Sections ── */}
          <TimesheetSection
            type="client"
            entries={entries.client}
            onHoursChange={handleHoursChange}
            onDelete={handleDelete}
            onAdd={handleAdd}
            disabled={isSubmitted}
            weekDates={weekDates}
          />
          <TimesheetSection
            type="internal"
            entries={entries.internal}
            onHoursChange={handleHoursChange}
            onDelete={handleDelete}
            onAdd={handleAdd}
            disabled={isSubmitted}
            weekDates={weekDates}
          />
          <TimesheetSection
            type="absence"
            entries={entries.absence}
            onHoursChange={handleHoursChange}
            onDelete={handleDelete}
            onAdd={handleAdd}
            disabled={isSubmitted}
            weekDates={weekDates}
          />

          {/* ── Totals Row ── */}
          <div className="ts-totals">
            <div className="ts-totals__label">Weekly Total</div>
            {dailyTotals.map((h, i) => (
              <div key={i} className={`ts-totals__cell ${h > 8 ? 'ts-totals__cell--over' : h > 0 ? 'ts-totals__cell--ok' : ''}`}>
                {h > 0 ? fmtH(h) : '—'}
              </div>
            ))}
            <div className={`ts-totals__grand ${grandTotal >= 40 ? 'ts-totals__grand--ok' : grandTotal > 0 ? 'ts-totals__grand--low' : ''}`}>
              {fmtH(grandTotal)}
            </div>
            <div />
          </div>

          {hasOverday && (
            <div className="ts-warning">
              ⚠ One or more days exceed 24 hours — please review your entries.
            </div>
          )}

          {/* ── Summary Stats ── */}
          <div className="ts-summary">
            <StatCard label="Client Hours" value={fmtH(totalForType(entries.client))} color="client" />
            <StatCard label="Internal Hours" value={fmtH(totalForType(entries.internal))} color="internal" />
            <StatCard label="Absence Hours" value={fmtH(totalForType(entries.absence))} color="absence" />
            <StatCard label="Total This Week" value={fmtH(grandTotal)} color={grandTotal >= 40 ? 'success' : 'neutral'} />
          </div>
        </div>

        {/* ── Action Bar ── */}
        <div className="action-bar">
          {!isSubmitted ? (
            <>
              <button className="btn btn--ghost btn--lg" onClick={handleSave}>Save Draft</button>
              <button className="btn btn--primary btn--lg" onClick={handleSubmit}>
                Submit Timesheet
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M5 12h14M12 5l7 7-7 7"/>
                </svg>
              </button>
            </>
          ) : (
            <div className="action-bar__submitted">
              <div className="action-bar__submitted-msg">
                <span className="action-bar__check">✓</span>
                Timesheet submitted — awaiting approval
              </div>
              <button className="btn btn--ghost" onClick={handleRecall}>Recall &amp; Edit</button>
            </div>
          )}
        </div>
      </main>

      {/* ── Modal ── */}
      {modal && (
        <AddEntryModal
          type={modal}
          onAdd={handleAddEntry}
          onClose={() => setModal(null)}
        />
      )}

      {/* ── Toast ── */}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}

function totalForType(entries) {
  return entries.reduce((s, e) => s + rowTotal(e.hours), 0)
}

function isCurrentDay(date) {
  const now = new Date()
  return date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
}

function StatCard({ label, value, color }) {
  return (
    <div className={`stat-card stat-card--${color}`}>
      <div className="stat-card__value">{value}</div>
      <div className="stat-card__label">{label}</div>
    </div>
  )
}
