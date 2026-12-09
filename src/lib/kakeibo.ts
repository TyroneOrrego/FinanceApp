import {
  CurrencyCode,
  CurrencyConfig,
  Expense,
  ExpenseKind,
  Journal,
  Language,
  MonthMetrics,
  MonthPlan,
  Pillar,
  PillarInfo,
} from '../types'
import { getMonthKey } from './date'

export const STORAGE_KEY = 'kakeibo-journal-v2'
export const SETTINGS_KEY = 'kakeibo-settings-v2'

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  COP: { code: 'COP', symbol: '$', label: 'COP ($)' },
  USD: { code: 'USD', symbol: '$', label: 'USD ($)' },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  JPY: { code: 'JPY', symbol: '¥', label: 'JPY (¥)' },
  CAD: { code: 'CAD', symbol: '$', label: 'CAD ($)' },
  AUD: { code: 'AUD', symbol: '$', label: 'AUD ($)' },
  MXN: { code: 'MXN', symbol: '$', label: 'MXN ($)' },
  BRL: { code: 'BRL', symbol: 'R$', label: 'BRL (R$)' },
}

export const PILLARS: PillarInfo[] = [
  {
    name: 'Survival',
    japanese: 'Seikatsu (生活)',
    kanji: '生',
    color: '#4f6c49',
    bgColor: '#edf2eb',
    borderColor: '#c6dac1',
  },
  {
    name: 'Optional',
    japanese: 'Goraku (娯楽)',
    kanji: '遊',
    color: '#bd6a4c',
    bgColor: '#faeee9',
    borderColor: '#e8c4b6',
  },
  {
    name: 'Culture',
    japanese: 'Kyoyo (教養)',
    kanji: '文',
    color: '#6e5f86',
    bgColor: '#f2eff7',
    borderColor: '#c9bfd8',
  },
  {
    name: 'Extra',
    japanese: 'Tokubetsu (特別)',
    kanji: '突',
    color: '#b28935',
    bgColor: '#faf3e5',
    borderColor: '#dfd0a6',
  },
]

export const PILLAR_MAP: Record<Pillar, PillarInfo> = PILLARS.reduce(
  (acc, pillar) => {
    acc[pillar.name] = pillar
    return acc
  },
  {} as Record<Pillar, PillarInfo>
)

const VALID_PILLARS = new Set<Pillar>(['Survival', 'Optional', 'Culture', 'Extra'])
const VALID_KINDS = new Set<ExpenseKind>(['Need', 'Want'])
const ZERO_DECIMAL_CURRENCIES = new Set<CurrencyCode>(['COP', 'JPY'])

export function isZeroDecimalCurrency(currency: CurrencyCode): boolean {
  return ZERO_DECIMAL_CURRENCIES.has(currency)
}

/**
 * Sanitizes a user-typed amount string according to the active currency.
 * Zero-decimal currencies (COP, JPY) allow digits only; others allow one optional decimal point.
 */
export function sanitizeAmountInput(raw: string, currency: CurrencyCode): string {
  if (isZeroDecimalCurrency(currency)) {
    return raw.replace(/[^0-9]/g, '')
  }
  const cleaned = raw.replace(/[^0-9.]/g, '')
  const firstDot = cleaned.indexOf('.')
  if (firstDot === -1) return cleaned
  return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '')
}

/**
 * Parses a sanitized amount string into a valid non-negative number.
 */
export function parseAmountInput(raw: string, currency: CurrencyCode): number {
  const sanitized = sanitizeAmountInput(raw, currency)
  const parsed = Number.parseFloat(sanitized)
  if (!Number.isFinite(parsed) || parsed < 0) return 0
  return isZeroDecimalCurrency(currency) ? Math.round(parsed) : parsed
}

export const blankPlan = (): MonthPlan => ({
  income: 0,
  fixed: 0,
  savingsGoal: 0,
  intention: '',
  expenses: [],
  reflection: {
    wentWell: '',
    overspent: '',
    nextGoal: '',
    mindfulnessScore: 4,
  },
})

export function calculateMonthMetrics(plan: MonthPlan): MonthMetrics {
  const spent = plan.expenses.reduce((sum, item) => sum + item.amount, 0)
  const allowance = Math.max(0, plan.income - plan.fixed - plan.savingsGoal)
  const remaining = allowance - spent
  const savedActual = plan.income > 0 ? plan.income - plan.fixed - spent : 0
  const savingsRate = plan.income > 0 ? Math.round((savedActual / plan.income) * 100) : 0

  return { spent, allowance, remaining, savedActual, savingsRate }
}

interface SampleExpenseTemplate {
  id: string
  day: number
  copAmount: number
  usdAmount: number
  esDesc: string
  enDesc: string
  pillar: Pillar
  kind: ExpenseKind
}

const SAMPLE_EXPENSES: SampleExpenseTemplate[] = [
  {
    id: 's1',
    day: 2,
    copAmount: 165000,
    usdAmount: 68.4,
    esDesc: 'Mercado semanal de frutas y verduras',
    enDesc: 'Weekly organic groceries',
    pillar: 'Survival',
    kind: 'Need',
  },
  {
    id: 's2',
    day: 4,
    copAmount: 45000,
    usdAmount: 34.5,
    esDesc: 'Almuerzo y café con amigos',
    enDesc: 'Lunch & matcha with friends',
    pillar: 'Optional',
    kind: 'Want',
  },
  {
    id: 's3',
    day: 7,
    copAmount: 35000,
    usdAmount: 24.0,
    esDesc: 'Libro de poesía y desarrollo personal',
    enDesc: 'Poetry and mindfulness book',
    pillar: 'Culture',
    kind: 'Need',
  },
  {
    id: 's4',
    day: 9,
    copAmount: 55000,
    usdAmount: 45.0,
    esDesc: 'Farmacia y vitaminas esenciales',
    enDesc: 'Pharmacy essentials & vitamins',
    pillar: 'Survival',
    kind: 'Need',
  },
  {
    id: 's5',
    day: 12,
    copAmount: 28000,
    usdAmount: 19.5,
    esDesc: 'Entrada a cine independiente',
    enDesc: 'Independent cinema ticket',
    pillar: 'Optional',
    kind: 'Want',
  },
  {
    id: 's6',
    day: 15,
    copAmount: 140000,
    usdAmount: 90.0,
    esDesc: 'Tarjeta de transporte mensual',
    enDesc: 'Monthly commuter transit pass',
    pillar: 'Survival',
    kind: 'Need',
  },
  {
    id: 's7',
    day: 18,
    copAmount: 60000,
    usdAmount: 42.0,
    esDesc: 'Taza de cerámica artesanal para regalo',
    enDesc: 'Handmade ceramic mug gift',
    pillar: 'Extra',
    kind: 'Want',
  },
  {
    id: 's8',
    day: 21,
    copAmount: 18000,
    usdAmount: 15.0,
    esDesc: 'Café especial y pausa reflexiva',
    enDesc: 'Specialty coffee & mindful pause',
    pillar: 'Optional',
    kind: 'Want',
  },
]

export const sampleJournal = (currency: CurrencyCode = 'COP', lang: Language = 'es'): Journal => {
  const key = getMonthKey()
  const isCop = currency === 'COP'
  const isEs = lang === 'es'
  const dateStr = (day: number) => `${key}-${String(day).padStart(2, '0')}`

  return {
    [key]: {
      income: isCop ? 4250000 : 4250,
      fixed: isCop ? 1800000 : 1480,
      savingsGoal: isCop ? 700000 : 700,
      intention: isEs
        ? 'Gastar con calma y consciencia, priorizando comidas en casa y crecimiento interior.'
        : 'Spend with quiet care, prioritizing home-cooked meals and personal growth.',
      expenses: SAMPLE_EXPENSES.map((item) => ({
        id: item.id,
        amount: isCop ? item.copAmount : item.usdAmount,
        date: dateStr(item.day),
        description: isEs ? item.esDesc : item.enDesc,
        pillar: item.pillar,
        kind: item.kind,
        isSample: true,
      })),
      reflection: {
        wentWell: isEs
          ? 'Cocinamos casi todos los almuerzos en casa y disfrutamos caminatas tranquilas.'
          : 'Cooked almost all weekday lunches at home and enjoyed peaceful walks.',
        overspent: isEs
          ? 'Un par de domicilios apresurados en días con mucho trabajo.'
          : 'A couple of spontaneous takeout orders during rushed afternoons.',
        nextGoal: isEs
          ? 'Preparar café en termo para la oficina y evitar comprar por impulso.'
          : 'Prepare morning coffee at home and avoid impulse snacks outside.',
        mindfulnessScore: 4,
      },
    },
  }
}

function isValidExpense(item: unknown): item is Expense {
  if (!item || typeof item !== 'object') return false
  const candidate = item as Record<string, unknown>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.amount === 'number' &&
    Number.isFinite(candidate.amount) &&
    candidate.amount >= 0 &&
    typeof candidate.date === 'string' &&
    typeof candidate.description === 'string' &&
    VALID_PILLARS.has(candidate.pillar as Pillar) &&
    VALID_KINDS.has(candidate.kind as ExpenseKind)
  )
}

/**
 * Validates and normalizes an untrusted JSON object into a safe Journal structure.
 * Returns null if the input is not a valid journal backup.
 */
export function validateAndNormalizeJournal(data: unknown): Journal | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return null
  }

  const entries = Object.entries(data as Record<string, unknown>)
  if (entries.length === 0) return null

  const normalized: Journal = {}
  const monthKeyPattern = /^\d{4}-(0[1-9]|1[0-2])$/

  for (const [key, value] of entries) {
    if (!monthKeyPattern.test(key) || !value || typeof value !== 'object' || Array.isArray(value)) {
      return null
    }
    const rawPlan = value as Record<string, unknown>
    const defaults = blankPlan()
    const rawReflection =
      rawPlan.reflection && typeof rawPlan.reflection === 'object'
        ? (rawPlan.reflection as Record<string, unknown>)
        : {}

    const rawExpenses = Array.isArray(rawPlan.expenses) ? rawPlan.expenses : []

    normalized[key] = {
      income: typeof rawPlan.income === 'number' && Number.isFinite(rawPlan.income) ? Math.max(0, rawPlan.income) : 0,
      fixed: typeof rawPlan.fixed === 'number' && Number.isFinite(rawPlan.fixed) ? Math.max(0, rawPlan.fixed) : 0,
      savingsGoal:
        typeof rawPlan.savingsGoal === 'number' && Number.isFinite(rawPlan.savingsGoal)
          ? Math.max(0, rawPlan.savingsGoal)
          : 0,
      intention: typeof rawPlan.intention === 'string' ? rawPlan.intention : '',
      expenses: rawExpenses.filter(isValidExpense),
      reflection: {
        wentWell: typeof rawReflection.wentWell === 'string' ? rawReflection.wentWell : defaults.reflection.wentWell,
        overspent: typeof rawReflection.overspent === 'string' ? rawReflection.overspent : defaults.reflection.overspent,
        nextGoal: typeof rawReflection.nextGoal === 'string' ? rawReflection.nextGoal : defaults.reflection.nextGoal,
        mindfulnessScore:
          typeof rawReflection.mindfulnessScore === 'number' && Number.isFinite(rawReflection.mindfulnessScore)
            ? rawReflection.mindfulnessScore
            : defaults.reflection.mindfulnessScore,
      },
    }
  }

  return normalized
}

export const formatMoney = (
  amount: number,
  currency: CurrencyCode = 'COP',
  compact: boolean = false,
  lang: Language = 'es'
): string => {
  const isZeroDecimal = isZeroDecimalCurrency(currency)
  const locale = lang === 'es' ? 'es-CO' : 'en-US'

  if (currency === 'COP') {
    const formattedNum = new Intl.NumberFormat(locale, {
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }).format(Math.round(amount))
    return `$ ${formattedNum}`
  }

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: isZeroDecimal ? 0 : compact ? 0 : 2,
    maximumFractionDigits: isZeroDecimal ? 0 : 2,
  }).format(amount)
}

export function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

export function exportJournalToCsv(
  journal: Journal,
  currency: CurrencyCode = 'COP',
  lang: Language = 'es'
): void {
  const isEs = lang === 'es'
  const isZeroDec = isZeroDecimalCurrency(currency)
  const rows = [
    [
      isEs ? 'Mes' : 'Month',
      isEs ? 'Fecha' : 'Date',
      isEs ? 'Descripción' : 'Description',
      isEs ? 'Pilar' : 'Pillar',
      'Kanji',
      isEs ? 'Necesidad o Deseo' : 'Need or Want',
      `${isEs ? 'Monto' : 'Amount'} (${currency})`,
    ],
  ]

  const sortedMonths = Object.keys(journal).sort()
  for (const m of sortedMonths) {
    const plan = journal[m]
    if (!plan) continue
    for (const exp of plan.expenses) {
      const pInfo = PILLAR_MAP[exp.pillar]
      rows.push([
        m,
        exp.date,
        exp.description,
        exp.pillar,
        pInfo?.kanji || '',
        exp.kind,
        isZeroDec ? Math.round(exp.amount).toString() : exp.amount.toFixed(2),
      ])
    }
  }

  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n')

  downloadFile('kakeibo-diario-gastos.csv', csv, 'text/csv;charset=utf-8;')
}
