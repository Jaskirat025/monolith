import { LOCALES, LOCALE_NAMES } from '../../i18n'
import { useApp } from '../../store'

/** Native-language selector shared by onboarding and Settings. */
export function LanguagePicker() {
  const { locale, setLocale, t } = useApp()

  return (
    <div className="language-grid" role="group" aria-label={t('settings.language')}>
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          className={`language-option${locale === code ? ' is-active' : ''}`}
          onClick={() => setLocale(code)}
          aria-pressed={locale === code}
        >
          {LOCALE_NAMES[code]}
        </button>
      ))}
    </div>
  )
}
