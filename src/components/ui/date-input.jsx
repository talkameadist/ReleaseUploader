import React, { useState, useRef, useEffect } from 'react';
import { ChevronRight, ChevronLeft, AlertTriangle, Ban } from 'lucide-react';
import { cn } from '@/utils';

// ── Constants ────────────────────────────────────────────────────
const HEBREW_MONTHS = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
];
// Sunday → Saturday (Israeli week order)
const DAY_LABELS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

// ── Helpers ──────────────────────────────────────────────────────
function isoToDisplay(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function displayToIso(str) {
  const match = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const dd = match[1].padStart(2, '0');
  const mm = match[2].padStart(2, '0');
  const yyyy = match[3];
  const month = parseInt(mm);
  const day = parseInt(dd);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${yyyy}-${mm}-${dd}`;
}

function dateFromIso(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setHours(0, 0, 0, 0);
  return date;
}

function isoFromParts(year, month1based, day) {
  return `${year}-${String(month1based).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

// ── Component ────────────────────────────────────────────────────
export function DateInput({
  value,
  onChange,
  minDate,              // ISO string — dates before this are disabled
  showDayWarnings = false, // enables Friday warning + Saturday block
  className,
  ...props
}) {
  const today = startOfDay(new Date());
  const minDateObj = minDate ? startOfDay(new Date(minDate)) : null;

  // Initial calendar view: prefer value, then minDate, then today
  const initialView = (() => {
    const ref = value ? dateFromIso(value) : (minDateObj ?? today);
    return { year: ref.getFullYear(), month: ref.getMonth() };
  })();

  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState(isoToDisplay(value));
  const [viewYear, setViewYear] = useState(initialView.year);
  const [viewMonth, setViewMonth] = useState(initialView.month); // 0-based
  const [inlineWarning, setInlineWarning] = useState(null); // null | 'friday' | 'saturday'

  const containerRef = useRef(null);

  // Sync display text when external value changes
  useEffect(() => {
    setInputText(isoToDisplay(value));
    if (value) {
      const d = dateFromIso(value);
      if (d) { setViewYear(d.getFullYear()); setViewMonth(d.getMonth()); }
    }
  }, [value]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  // ── Commit a picked or typed date ────────────────────────────
  function commitDate(iso) {
    const d = dateFromIso(iso);
    if (!d) return;

    // Block: too early
    if (minDateObj && d < minDateObj) return;

    // Block: Saturday
    if (showDayWarnings && d.getDay() === 6) {
      setInlineWarning('saturday');
      setInputText(isoToDisplay(iso));
      return;
    }

    // Warn: Friday (non-blocking)
    setInlineWarning(showDayWarnings && d.getDay() === 5 ? 'friday' : null);
    onChange(iso);
    setInputText(isoToDisplay(iso));
    setIsOpen(false);
  }

  // ── Input handlers ───────────────────────────────────────────
  const handleInputChange = (e) => {
    const text = e.target.value;
    setInputText(text);
    if (!text) { onChange(''); setInlineWarning(null); return; }
    const iso = displayToIso(text);
    if (iso) commitDate(iso);
  };

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  // ── Calendar grid ────────────────────────────────────────────
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells = [
    ...Array(firstDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const selectedDate = value ? dateFromIso(value) : null;

  // ── Warning messages ─────────────────────────────────────────
  const WARNINGS = {
    friday: {
      icon: <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-500" />,
      style: 'bg-amber-50 border-amber-200 text-amber-900',
      text: 'שישי — לא מומלץ לריליסים ישראליים. ביום שישי אחר הצהריים ובשבת ההאזנות יורדות משמעותית. אם הריליס מיועד לקהל בינלאומי, אפשר להמשיך.',
    },
    saturday: {
      icon: <Ban className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-500" />,
      style: 'bg-red-50 border-red-200 text-red-900',
      text: 'שבת — לא ניתן לשחרר ביום שבת. ביום שבת ההאזנות נמוכות מאוד וחלק מהפלטפורמות אינן מעדכנות תוכן. אנא בחר תאריך אחר.',
    },
  };

  const activeWarning = inlineWarning ? WARNINGS[inlineWarning] : null;

  return (
    <div ref={containerRef} className={cn('relative', className)} dir="rtl">

      {/* ── Text input ─────────────────────────────────────── */}
      <input
        type="text"
        value={inputText}
        onChange={handleInputChange}
        onFocus={() => setIsOpen(true)}
        placeholder="DD/MM/YYYY"
        autoComplete="off"
        className={cn(
          'flex h-9 w-full rounded-md border bg-white px-3 py-1 text-sm shadow-sm transition-colors',
          'placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-1',
          inlineWarning === 'saturday' && 'border-red-400 focus-visible:ring-red-400',
          inlineWarning === 'friday'   && 'border-amber-400 focus-visible:ring-amber-400',
          !inlineWarning               && 'border-neutral-200 focus-visible:ring-neutral-950',
        )}
        {...props}
      />

      {/* ── Inline warning / error ──────────────────────────── */}
      {activeWarning && (
        <div className={cn('flex items-start gap-2 mt-2 p-3 border rounded-lg text-sm leading-snug', activeWarning.style)}>
          {activeWarning.icon}
          <span>{activeWarning.text}</span>
        </div>
      )}

      {/* ── Calendar popup ──────────────────────────────────── */}
      {isOpen && (
        <div
          className="absolute top-full mt-1 right-0 z-50 bg-white border border-neutral-200 rounded-xl shadow-xl p-4 w-72"
          dir="ltr" /* grid flows Sun(left)→Sat(right) */
        >
          {/* Month navigation */}
          <div className="flex items-center justify-between mb-3">
            <button type="button" onClick={prevMonth}
              className="p-1 rounded-lg hover:bg-neutral-100 transition-colors"
              aria-label="חודש קודם">
              <ChevronLeft className="w-4 h-4 text-neutral-600" />
            </button>

            <span className="text-sm font-semibold text-neutral-900" dir="rtl">
              {HEBREW_MONTHS[viewMonth]} {viewYear}
            </span>

            <button type="button" onClick={nextMonth}
              className="p-1 rounded-lg hover:bg-neutral-100 transition-colors"
              aria-label="חודש הבא">
              <ChevronRight className="w-4 h-4 text-neutral-600" />
            </button>
          </div>

          {/* Day headers: Sun … Sat */}
          <div className="grid grid-cols-7 mb-1">
            {DAY_LABELS.map((label, i) => (
              <div key={i} className={cn(
                'text-center text-xs font-semibold py-1',
                i === 5 ? 'text-amber-500' : // Friday
                i === 6 ? 'text-red-400'     // Saturday
                        : 'text-neutral-400',
              )}>
                {label}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7 gap-y-1">
            {cells.map((day, idx) => {
              if (!day) return <div key={`e-${idx}`} />;

              const iso = isoFromParts(viewYear, viewMonth + 1, day);
              const dateObj = new Date(viewYear, viewMonth, day);
              dateObj.setHours(0, 0, 0, 0);
              const dow = dateObj.getDay();

              const isSat      = dow === 6;
              const isFri      = dow === 5;
              const isTooEarly = minDateObj && dateObj < minDateObj;
              const isDisabled = isSat || isTooEarly;
              const isSelected = selectedDate && dateObj.getTime() === selectedDate.getTime();
              const isToday    = dateObj.getTime() === today.getTime();

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => !isDisabled && commitDate(iso)}
                  title={
                    isSat      ? 'שבת — לא זמין' :
                    isTooEarly ? 'יש להזמין לפחות 21 יום מראש' :
                    undefined
                  }
                  className={cn(
                    'h-8 w-full rounded-lg text-xs font-medium transition-colors',
                    isSelected && 'bg-neutral-900 text-white',
                    isToday && !isSelected && 'ring-1 ring-neutral-900',
                    // normal day
                    !isSelected && !isDisabled && !isFri && 'text-neutral-700 hover:bg-neutral-100',
                    // Friday
                    !isSelected && isFri && !isDisabled && 'text-amber-600 hover:bg-amber-50',
                    // too early (but not Saturday — handled separately)
                    isTooEarly && !isSat && 'text-neutral-300 cursor-not-allowed',
                    // Saturday
                    isSat && 'text-red-300 cursor-not-allowed line-through',
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          {showDayWarnings && (
            <div className="mt-3 pt-3 border-t border-neutral-100 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-amber-600">
                <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
                יום שישי — לא מומלץ לישראלים
              </div>
              <div className="flex items-center gap-2 text-red-400">
                <span className="w-2 h-2 rounded-full bg-red-300 flex-shrink-0" />
                שבת — חסום להפצה
              </div>
              <div className="flex items-center gap-2 text-neutral-400">
                <span className="w-2 h-2 rounded-full bg-neutral-200 flex-shrink-0" />
                אפור — פחות מ-21 יום מהיום
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
