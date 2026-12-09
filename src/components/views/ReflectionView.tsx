import { CheckCircle2, Flower2, Sparkles } from 'lucide-react'
import { CurrencyCode, Language, MonthPlan, MonthReflection } from '../../types'
import { formatMoney } from '../../lib/kakeibo'
import { TRANSLATIONS } from '../../lib/i18n'

interface ReflectionViewProps {
  plan: MonthPlan
  spent: number
  savedActual: number
  currency: CurrencyCode
  lang: Language
  privacyMode: boolean
  onUpdatePlan: (patch: Partial<MonthPlan>) => void
  onCelebrate: () => void
}

type ReflectionTextField = 'wentWell' | 'overspent' | 'nextGoal'

export function ReflectionView({
  plan,
  spent,
  savedActual,
  currency,
  lang,
  privacyMode,
  onUpdatePlan,
  onCelebrate,
}: ReflectionViewProps) {
  const t = TRANSLATIONS[lang]
  const tr = t.reflect

  const hasMetGoal = savedActual >= plan.savingsGoal && plan.savingsGoal > 0
  const isReflected = Boolean(
    plan.reflection.wentWell?.trim() ||
    plan.reflection.overspent?.trim() ||
    plan.reflection.nextGoal?.trim()
  )

  const updateReflection = (patch: Partial<MonthReflection>) => {
    onUpdatePlan({
      reflection: {
        ...plan.reflection,
        ...patch,
      },
    })
  }

  const prompts: {
    field: ReflectionTextField
    title: string
    sub: string
    placeholder: string
  }[] = [
    { field: 'wentWell', title: tr.q1Title, sub: tr.q1Sub, placeholder: tr.q1Placeholder },
    { field: 'overspent', title: tr.q2Title, sub: tr.q2Sub, placeholder: tr.q2Placeholder },
    { field: 'nextGoal', title: tr.q3Title, sub: tr.q3Sub, placeholder: tr.q3Placeholder },
  ]

  return (
    <div className="ledger-screen">
      <div className="screen-heading">
        <span className="eyebrow">
          <span className="eyebrow-line" />
          {tr.eyebrow}
        </span>
        <h2>{tr.title}</h2>
        <p>{tr.subtitle}</p>
      </div>

      {/* Savings Goal Achievement Banner */}
      <section className={`savings-achievement-card ${hasMetGoal ? 'achieved' : ''}`}>
        <div className="achievement-icon">
          {hasMetGoal ? <Sparkles size={24} /> : <Flower2 size={24} />}
        </div>
        <div className="achievement-body">
          <h3>{hasMetGoal ? tr.achievedTitle : tr.reviewTitle}</h3>
          <p>
            {tr.summaryBanner(
              plan.expenses.length,
              formatMoney(spent, currency, false, lang),
              formatMoney(savedActual, currency, false, lang),
              formatMoney(plan.savingsGoal, currency, false, lang)
            )}
          </p>
        </div>
        <button
          type="button"
          className="celebrate-btn"
          onClick={onCelebrate}
          title="Celebrate your mindful practice"
        >
          {tr.celebrateBtn}
        </button>
      </section>

      {/* Savings comparison cards */}
      <section className="panel savings-panel">
        <div>
          <span>{tr.plannedSavings}</span>
          <strong className={privacyMode ? 'privacy-blur' : ''}>
            {formatMoney(plan.savingsGoal, currency, false, lang)}
          </strong>
        </div>
        <div>
          <span>{tr.actualSaved}</span>
          <strong
            className={`${savedActual < 0 ? 'text-destructive' : 'text-forest'} ${privacyMode ? 'privacy-blur' : ''}`}
          >
            {formatMoney(savedActual, currency, false, lang)}
          </strong>
        </div>
      </section>

      {/* Blossom Mindfulness Rating Scale */}
      <section className="panel blossom-rating-card">
        <div className="blossom-header">
          <div>
            <h3>{tr.blossomScaleTitle}</h3>
            <p>{tr.blossomScaleSub}</p>
          </div>
          <span className="blossom-current-score">
            {plan.reflection.mindfulnessScore
              ? `${plan.reflection.mindfulnessScore} / 5 🌸`
              : lang === 'es' ? 'Sin calificar' : 'Unrated'}
          </span>
        </div>
        <div className="blossom-row">
          {[1, 2, 3, 4, 5].map((score) => {
            const isSelected = (plan.reflection.mindfulnessScore ?? 0) >= score
            return (
              <button
                key={score}
                type="button"
                className={`blossom-btn ${isSelected ? 'active' : ''}`}
                onClick={() =>
                  updateReflection({
                    mindfulnessScore: plan.reflection.mindfulnessScore === score ? 0 : score,
                  })
                }
                title={`${score} / 5`}
                aria-label={`Calificar serenidad ${score} de 5`}
              >
                <span className="blossom-emoji">🌸</span>
                <span className="blossom-num">{score}</span>
              </button>
            )
          })}
        </div>
      </section>

      {/* The 3 Core Kakeibo Questions */}
      <section className="panel reflect-panel">
        <div className="panel-heading">
          <div>
            <h2>{tr.questionsTitle}</h2>
            <p>{tr.questionsSubtitle}</p>
          </div>
        </div>

        <div className="reflection-prompts">
          {prompts.map((prompt) => (
            <label key={prompt.field}>
              <span>{prompt.title}</span>
              <small>{prompt.sub}</small>
              <textarea
                value={plan.reflection[prompt.field]}
                onChange={(e) => updateReflection({ [prompt.field]: e.target.value })}
                placeholder={prompt.placeholder}
                rows={3}
              />
            </label>
          ))}
        </div>

        {/* Traditional Japanese Hanko Seal (判子) */}
        {(isReflected || (plan.reflection.mindfulnessScore ?? 0) > 0) && (
          <div className="hanko-seal-container">
            <div className="hanko-seal" title={tr.hankoSealCompleted}>
              <div className="hanko-seal-inner">
                <span className="hanko-kanji">済</span>
                <span className="hanko-sub">KAKEIBO</span>
              </div>
            </div>
            <div className="hanko-copy">
              <strong>{tr.hankoSealCompleted}</strong>
              <p>{tr.hankoSealSub}</p>
            </div>
          </div>
        )}

        <div className="reflection-footer">
          <span>{tr.footerWisdom}</span>
          <button type="button" className="btn-finish-reflection" onClick={onCelebrate}>
            <CheckCircle2 size={15} /> {tr.btnFinish}
          </button>
        </div>
      </section>
    </div>
  )
}
