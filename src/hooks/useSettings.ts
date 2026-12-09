import { useCallback, useEffect, useState } from 'react'
import { CurrencyCode, Language, UserSettings } from '../types'
import { CURRENCIES, SETTINGS_KEY } from '../lib/kakeibo'
import { safeStorage } from '../lib/storage'

const DEFAULT_SETTINGS: UserSettings = {
  currency: 'COP',
  lang: 'es',
  privacyMode: false,
}

function loadInitialSettings(): UserSettings {
  const stored = safeStorage.get<Partial<UserSettings> | null>(SETTINGS_KEY, null)
  if (!stored || typeof stored !== 'object') {
    return DEFAULT_SETTINGS
  }

  const currency =
    stored.currency && stored.currency in CURRENCIES
      ? stored.currency
      : DEFAULT_SETTINGS.currency
  const lang: Language = stored.lang === 'en' || stored.lang === 'es' ? stored.lang : DEFAULT_SETTINGS.lang
  const privacyMode = typeof stored.privacyMode === 'boolean' ? stored.privacyMode : DEFAULT_SETTINGS.privacyMode

  return { currency, lang, privacyMode }
}

export function useSettings() {
  const [settings, setSettings] = useState<UserSettings>(loadInitialSettings)

  useEffect(() => {
    safeStorage.set(SETTINGS_KEY, settings)
    document.documentElement.lang = settings.lang
  }, [settings])

  const setCurrency = useCallback((currency: CurrencyCode) => {
    setSettings((prev) => ({ ...prev, currency }))
  }, [])

  const setLang = useCallback((lang: Language) => {
    setSettings((prev) => ({ ...prev, lang }))
  }, [])

  const togglePrivacyMode = useCallback(() => {
    setSettings((prev) => ({ ...prev, privacyMode: !prev.privacyMode }))
  }, [])

  return {
    currency: settings.currency,
    lang: settings.lang,
    privacyMode: settings.privacyMode,
    setCurrency,
    setLang,
    togglePrivacyMode,
  }
}
