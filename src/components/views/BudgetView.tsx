import { useEffect, useMemo, useState } from 'react'
import { Check, PiggyBank } from 'lucide-react'
import { CurrencyCode, Language, MonthPlan } from '../../types'
import {
  CURRENCIES,
  formatMoney,
  isZeroDecimalCurrency,
  parseAmountInput,
  sanitizeAmountInput,
} from '../../lib/kakeibo'
import { formatMonthLabel } from '../../lib/date'
import { TRANSLATIONS } from '../../lib/i18n'

interface BudgetViewProps {
  month: string
  plan: MonthPlan
  spent: number
  allowance: number
  remaining: number
  daily: number
  savingsRate: number
  currency: CurrencyCode
  lang: Language
  privacyMode: boolean
  onUpdatePlan: (patch: Partial<MonthPlan>) => void
}

type NumericPlanField = 'income' | 'fixed' | 'savingsGoal'

interface BudgetNumberInputProps {
  id: string
  ariaLabel: string
  value: number
  placeholder: string
  currency: CurrencyCode
  currencySymbol: string
  onChangeValue: (val: number) => void
}

function BudgetNumberInput({
  id,
  ariaLabel,
  value,
  placeholder,
  currency,
  currencySymbol,
  onChangeValue,
}: BudgetNumberInputProps) {
  const isZeroDec = isZeroDecimalCurrency(currency)
  const [draft, setDraft] = useState(() => (value > 0 ? String(value) : ''))
  const [isFocused, setIsFocused] = useState(false)

  useEffect(() => {
    if (!isFocused) {
      setDraft(value > 0 ? String(value) : '')
    }
  }, [value, isFocused])

  return (
    <div className="input-prefix">
      <span className="currency-symbol">{currencySymbol}</span>
      <input
        id={id}
        aria-label={ariaLabel}
        type="text"
        inputMode={isZeroDec ? 'numeric' : 'decimal'}
        autoComplete="off"
        value={draft}
        onFocus={() => setIsFocused(true)}
        onBlur={() => {
          setIsFocused(false)
          const parsed = parseAmountInput(draft, currency)
          setDraft(parsed > 0 ? String(parsed) : '')
        }}
        onChange={(e) => {
          const sanitized = sanitizeAmountInput(e.target.value, currency)
          setDraft(sanitized)
          onChangeValue(parseAmountInput(sanitized, currency))
        }}
        placeholder={placeholder}
      />
    </div>
  )
}

export function BudgetView({
  month,
  plan,
  spent,
  allowance,
  remaining,
  daily,
  savingsRate,
  currency,
  lang,
  privacyMode,
  onUpdatePlan,
}: BudgetViewProps) {
  const t = TRANSLATIONS[lang]
  const tb = t.budget
  const monthLabel = formatMonthLabel(month, lang)
  const isZeroDec = isZeroDecimalCurrency(currency)
  const currencySymbol = CURRENCIES[currency]?.symbol || '$'

  // Allocation Stream breakdown (Income = Fixed + Savings + Spendable)
  const allocationBreakdown = useMemo(() => {
    if (plan.income <= 0) {
      return { fixedPct: 33, savingsPct: 33, allowancePct: 34 }
    }
    const fixedPct = Math.min(100, Math.round((plan.fixed / plan.income) * 100))
    const savingsPct = Math.min(100 - fixedPct, Math.round((plan.savingsGoal / plan.income) * 100))
    const allowancePct = Math.max(0, 100 - fixedPct - savingsPct)
    return { fixedPct, savingsPct, allowancePct }
  }, [plan.income, plan.fixed, plan.savingsGoal])

  const budgetFields: {
    field: NumericPlanField
    id: string
    ariaLabel: string
    label: string
    subnote: string
    placeholder: string
  }[] = [
    {
      field: 'income',
      id: 'income-input',
      ariaLabel: 'Monthly income',
      label: tb.incomeLabel,
      subnote: tb.incomeSubnote,
      placeholder: isZeroDec ? '4250000' : '0.00',
    },
    {
      field: 'fixed',
      id: 'fixed-input',
      ariaLabel: 'Fixed expenses',
      label: tb.fixedLabel,
      subnote: tb.fixedSubnote,
      placeholder: isZeroDec ? '1800000' : '0.00',
    },
    {
      field: 'savingsGoal',
      id: 'savings-input',
      ariaLabel: 'Savings goal',
      label: tb.savingsLabel,
      subnote: tb.savingsSubnote,
      placeholder: isZeroDec ? '700000' : '0.00',
    },
  ]

  return (
    <div className="ledger-screen">
      <div className="screen-heading">
        <span className="eyebrow">
          <span className="eyebrow-line" />
          {tb.eyebrow}
        </span>
        <h2>{tb.title}</h2>
        <p>{tb.subtitle}</p>
      </div>

      {/* Interactive calculation equation card */}
      <div className="budget-equation-card">
        <div className="equation-col">
          <span className="eq-label">{tb.eqIncome}</span>
          <strong className={`eq-val text-forest ${privacyMode ? 'privacy-blur' : ''}`}>
            +{formatMoney(plan.income, currency, false, lang)}
          </strong>
        </div>
        <span className="eq-op">−</span>
        <div className="equation-col">
          <span className="eq-label">{tb.eqFixed}</span>
          <strong className={`eq-val text-destructive ${privacyMode ? 'privacy-blur' : ''}`}>
            −{formatMoney(plan.fixed, currency, false, lang)}
          </strong>
        </div>
        <span className="eq-op">−</span>
        <div className="equation-col">
          <span className="eq-label">{tb.eqSavings}</span>
          <strong className={`eq-val text-culture ${privacyMode ? 'privacy-blur' : ''}`}>
            −{formatMoney(plan.savingsGoal, currency, false, lang)}
          </strong>
        </div>
        <span className="eq-op">=</span>
        <div className="equation-col highlight">
          <span className="eq-label">{tb.eqAllowance}</span>
          <strong className={`eq-val text-allowance ${privacyMode ? 'privacy-blur' : ''}`}>
            {formatMoney(allowance, currency, false, lang)}
          </strong>
        </div>
      </div>

      {/* 3-Bucket Income Allocation Stream */}
      <section className="panel allocation-stream-card">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">
              <span className="eyebrow-line" />
              100% {tb.eqIncome.toUpperCase()}
            </span>
            <h2>{tb.bucketTitle}</h2>
            <p>{tb.bucketSubtitle}</p>
          </div>
        </div>

        <div className="allocation-stream-bar">
          <div
            className="stream-segment segment-fixed"
            style={{ width: `${allocationBreakdown.fixedPct}%` }}
            title={`${tb.bucketFixed}: ${allocationBreakdown.fixedPct}%`}
          >
            <span>{allocationBreakdown.fixedPct}%</span>
          </div>
          <div
            className="stream-segment segment-savings"
            style={{ width: `${allocationBreakdown.savingsPct}%` }}
            title={`${tb.bucketSavings}: ${allocationBreakdown.savingsPct}%`}
          >
            <span>{allocationBreakdown.savingsPct}%</span>
          </div>
          <div
            className="stream-segment segment-allowance"
            style={{ width: `${allocationBreakdown.allowancePct}%` }}
            title={`${tb.bucketSpendable}: ${allocationBreakdown.allowancePct}%`}
          >
            <span>{allocationBreakdown.allowancePct}%</span>
          </div>
        </div>

        <div className="allocation-legend-grid">
          <div className="legend-item">
            <span className="legend-indicator bg-destructive" />
            <div>
              <strong>{tb.bucketFixed} ({allocationBreakdown.fixedPct}%)</strong>
              <small className={privacyMode ? 'privacy-blur' : ''}>
                {formatMoney(plan.fixed, currency, false, lang)}
              </small>
            </div>
          </div>
          <div className="legend-item">
            <span className="legend-indicator bg-culture" />
            <div>
              <strong>{tb.bucketSavings} ({allocationBreakdown.savingsPct}%)</strong>
              <small className={privacyMode ? 'privacy-blur' : ''}>
                {formatMoney(plan.savingsGoal, currency, false, lang)}
              </small>
            </div>
          </div>
          <div className="legend-item">
            <span className="legend-indicator bg-forest" />
            <div>
              <strong>{tb.bucketSpendable} ({allocationBreakdown.allowancePct}%)</strong>
              <small className={privacyMode ? 'privacy-blur' : ''}>
                {formatMoney(allowance, currency, false, lang)}
              </small>
            </div>
          </div>
        </div>
      </section>

      {/* Input Fields */}
      <section className="panel budget-panel">
        {budgetFields.map((cfg) => (
          <div key={cfg.field} className="budget-field-group">
            <div className="field-header">
              <label htmlFor={cfg.id} className="field-label">
                {cfg.label}
              </label>
              <span className="field-subnote">{cfg.subnote}</span>
            </div>
            <BudgetNumberInput
              id={cfg.id}
              ariaLabel={cfg.ariaLabel}
              value={plan[cfg.field]}
              placeholder={cfg.placeholder}
              currency={currency}
              currencySymbol={currencySymbol}
              onChangeValue={(val) => onUpdatePlan({ [cfg.field]: val })}
            />
          </div>
        ))}

        <div className="savings-target-rate">
          <PiggyBank size={18} />
          <span>{tb.targetRateText(savingsRate)}</span>
        </div>

        <div className="budget-field-group">
          <div className="field-header">
            <label htmlFor="intention-input" className="field-label">
              {tb.intentionLabel}
            </label>
            <span className="field-subnote">{tb.intentionSubnote}</span>
          </div>
          <div className="budget-intention-field">
            <input
              id="intention-input"
              value={plan.intention}
              onChange={(e) => onUpdatePlan({ intention: e.target.value })}
              placeholder={tb.intentionPlaceholder}
            />
          </div>
        </div>

        <p className="save-note">
          <Check size={14} /> {tb.autoSaveNotice}
        </p>
      </section>

      {/* Glance Summary Card */}
      <section className="panel glance-panel">
        <div className="panel-heading">
          <div>
            <h2>{tb.pulseTitle(monthLabel)}</h2>
            <p>{tb.pulseSubtitle}</p>
          </div>
        </div>

        <div className="glance-grid">
          <div>
            <span>{tb.glanceTotal}</span>
            <strong className={privacyMode ? 'privacy-blur' : ''}>
              {formatMoney(allowance, currency, false, lang)}
            </strong>
          </div>
          <div>
            <span>{tb.glanceSpent}</span>
            <strong className={privacyMode ? 'privacy-blur' : ''}>
              {formatMoney(spent, currency, false, lang)}
            </strong>
          </div>
          <div>
            <span>{tb.glanceBalance}</span>
            <strong
              className={`${remaining < 0 ? 'text-destructive' : 'text-forest'} ${privacyMode ? 'privacy-blur' : ''}`}
            >
              {formatMoney(remaining, currency, false, lang)}
            </strong>
          </div>
          <div>
            <span>{tb.glanceDaily}</span>
            <strong className={privacyMode ? 'privacy-blur' : ''}>
              {formatMoney(daily, currency, false, lang)}
            </strong>
          </div>
        </div>
      </section>
    </div>
  )
}
