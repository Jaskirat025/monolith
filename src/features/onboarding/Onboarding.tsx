import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { MonolithLogo } from '../../components/ui/MonolithLogo'
import { LanguagePicker } from '../../components/ui/LanguagePicker'
import { useApp } from '../../store'
import { THEMES } from '../../utils/themes'

export function Onboarding() {
  const { theme, setTheme, completeOnboarding, t } = useApp()
  const [name, setName] = useState('')

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    completeOnboarding(name)
  }

  return (
    <main className="onboarding">
      <motion.div
        className="onboarding-inner"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        <header className="onboarding-hero">
          <MonolithLogo size={56} />
          <div className="onboarding-word">MONOLITH</div>
          <span className="onboarding-rule" aria-hidden="true" />
          <h1 className="onboarding-title">{t('onboarding.title')}</h1>
          <p className="onboarding-copy">{t('onboarding.copy')}</p>
        </header>

        <form className="onboarding-card" onSubmit={submit}>
          <div className="onboarding-language">
            <span className="field-label">{t('onboarding.languageLabel')}</span>
            <LanguagePicker />
          </div>

          <label className="field">
            <span className="field-label">{t('onboarding.nameLabel')}</span>
            <input
              className="text-input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t('common.yourName')}
              maxLength={24}
              autoComplete="given-name"
              enterKeyHint="done"
            />
          </label>

          <div className="onboarding-theme">
            <span className="field-label">{t('onboarding.appearance')}</span>
            <div className="theme-grid">
              {THEMES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`theme-card${theme === option.id ? ' is-active' : ''}`}
                  onClick={() => setTheme(option.id)}
                  aria-pressed={theme === option.id}
                >
                  <span className="theme-swatch" style={{ background: option.swatch }}>
                    <i style={{ background: '#D8B46A' }} />
                  </span>
                  <span className="theme-name">{t(option.nameKey)}</span>
                  <span className="theme-detail">{t(option.detailKey)}</span>
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn--primary onboarding-submit">
            {t('onboarding.begin')} <ArrowRight size={15} strokeWidth={1.8} />
          </button>
        </form>

        <p className="onboarding-foot">{t('onboarding.foot')}</p>
      </motion.div>
    </main>
  )
}
