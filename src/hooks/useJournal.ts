import { useCallback, useEffect, useMemo, useState } from 'react'
import { CurrencyCode, Expense, Journal, Language, MonthPlan, Pillar } from '../types'
import {
  blankPlan,
  calculateMonthMetrics,
  downloadFile,
  exportJournalToCsv,
  PILLARS,
  sampleJournal,
  STORAGE_KEY,
  validateAndNormalizeJournal,
} from '../lib/kakeibo'
import { getDaysLeftInMonth, getMonthKey, shiftMonthKey } from '../lib/date'
import { safeStorage } from '../lib/storage'

export function useJournal(currency: CurrencyCode, lang: Language) {
  const [journal, setJournal] = useState<Journal>(() => {
    const stored = safeStorage.get<unknown>(STORAGE_KEY, null)
    const validated = validateAndNormalizeJournal(stored)
    return validated ?? sampleJournal(currency, lang)
  })

  const [month, setMonth] = useState<string>(() => getMonthKey())

  // Persist journal whenever it updates
  useEffect(() => {
    safeStorage.set(STORAGE_KEY, journal)
  }, [journal])

  const plan: MonthPlan = useMemo(() => journal[month] ?? blankPlan(), [journal, month])

  const updatePlan = useCallback(
    (patch: Partial<MonthPlan>) => {
      setJournal((prev) => ({
        ...prev,
        [month]: {
          ...(prev[month] ?? blankPlan()),
          ...patch,
        },
      }))
    },
    [month]
  )

  const updateExpenses = useCallback(
    (updater: (current: Expense[]) => Expense[]) => {
      setJournal((prev) => {
        const currentPlan = prev[month] ?? blankPlan()
        return {
          ...prev,
          [month]: {
            ...currentPlan,
            expenses: updater(currentPlan.expenses),
          },
        }
      })
    },
    [month]
  )

  // Core monthly calculations
  const { spent, allowance, remaining, savedActual, savingsRate } = useMemo(
    () => calculateMonthMetrics(plan),
    [plan]
  )
  const daysLeft = useMemo(() => getDaysLeftInMonth(month), [month])
  const daily = Math.max(0, remaining) / daysLeft

  // Pillar Breakdown (single pass over expenses)
  const pillarBreakdown = useMemo(() => {
    const totals = new Map<Pillar, { total: number; count: number }>()
    for (const exp of plan.expenses) {
      const entry = totals.get(exp.pillar)
      if (entry) {
        entry.total += exp.amount
        entry.count += 1
      } else {
        totals.set(exp.pillar, { total: exp.amount, count: 1 })
      }
    }

    return PILLARS.map((p) => {
      const stats = totals.get(p.name) ?? { total: 0, count: 0 }
      const percentage = spent > 0 ? Math.round((stats.total / spent) * 100) : 0
      return {
        ...p,
        total: stats.total,
        count: stats.count,
        percentage,
      }
    })
  }, [plan.expenses, spent])

  // Needs vs Wants Breakdown (single pass over expenses)
  const needsVsWants = useMemo(() => {
    const needExpenses: Expense[] = []
    const wantExpenses: Expense[] = []
    let totalNeeds = 0
    let totalWants = 0

    for (const exp of plan.expenses) {
      if (exp.kind === 'Need') {
        needExpenses.push(exp)
        totalNeeds += exp.amount
      } else {
        wantExpenses.push(exp)
        totalWants += exp.amount
      }
    }

    const needPercentage = spent > 0 ? Math.round((totalNeeds / spent) * 100) : 50
    const wantPercentage = spent > 0 ? 100 - needPercentage : 50

    return {
      needExpenses,
      wantExpenses,
      totalNeeds,
      totalWants,
      needPercentage,
      wantPercentage,
    }
  }, [plan.expenses, spent])

  // Actions
  const addExpense = useCallback(
    (data: Omit<Expense, 'id'>) => {
      const newExpense: Expense = {
        ...data,
        id: crypto.randomUUID(),
      }
      updateExpenses((expenses) => [newExpense, ...expenses])
    },
    [updateExpenses]
  )

  const editExpense = useCallback(
    (id: string, data: Omit<Expense, 'id'>) => {
      updateExpenses((expenses) =>
        expenses.map((e) => (e.id === id ? { ...e, ...data } : e))
      )
    },
    [updateExpenses]
  )

  const removeExpense = useCallback(
    (id: string) => {
      updateExpenses((expenses) => expenses.filter((e) => e.id !== id))
    },
    [updateExpenses]
  )

  const clearSamples = useCallback(() => {
    updateExpenses((expenses) =>
      expenses.filter((e) => !e.isSample && !/^s[1-8]$/.test(e.id))
    )
  }, [updateExpenses])

  const loadSamples = useCallback(() => {
    const samples = sampleJournal(currency, lang)
    setJournal((prev) => ({ ...prev, ...samples }))
  }, [currency, lang])

  const changeMonth = useCallback((delta: number) => {
    setMonth((prev) => shiftMonthKey(prev, delta))
  }, [])

  const exportJson = useCallback(() => {
    downloadFile(
      `kakeibo-diario-backup-${month}.json`,
      JSON.stringify(journal, null, 2),
      'application/json'
    )
  }, [journal, month])

  const exportCsv = useCallback(() => {
    exportJournalToCsv(journal, currency, lang)
  }, [journal, currency, lang])

  const importJournal = useCallback(async (file?: File): Promise<boolean> => {
    if (!file) return false
    try {
      const text = await file.text()
      const parsed: unknown = JSON.parse(text)
      const validated = validateAndNormalizeJournal(parsed)
      if (!validated) return false
      setJournal(validated)
      return true
    } catch {
      return false
    }
  }, [])

  return {
    journal,
    month,
    plan,
    spent,
    allowance,
    remaining,
    savedActual,
    savingsRate,
    daysLeft,
    daily,
    pillarBreakdown,
    needsVsWants,
    setMonth,
    updatePlan,
    addExpense,
    editExpense,
    removeExpense,
    clearSamples,
    loadSamples,
    changeMonth,
    exportJson,
    exportCsv,
    importJournal,
  }
}
