import { useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocale } from '../../hooks/useLocale'
import { legalHref } from '../../lib/proMode'
import {
  AutomationSendError,
  automationFields,
  emptyAutomation,
  isAutomationFormConfigured,
  sendAutomationRequest,
  validateAutomation,
  validateAutomationField,
  type AutomationErrors,
  type AutomationField,
  type AutomationSendErrorCode,
  type AutomationValues,
} from '../../lib/automationRequest'
import { AlertIcon, CheckIcon, InfoIcon } from '../ui/Icons'
import { buttonClass } from '../ui/buttonStyles'

type Status = 'idle' | 'sending' | 'success' | AutomationSendErrorCode

const inputBase =
  'w-full rounded-xl border bg-bg px-4 text-[1rem] text-ink transition-colors duration-150 ' +
  'hover:border-ink focus:border-blue focus-visible:outline-2 focus-visible:outline-offset-2'

const inputProps: Record<Exclude<AutomationField, 'task'>, { type: string; autoComplete: string; inputMode?: 'email' | 'tel' }> = {
  name: { type: 'text', autoComplete: 'name' },
  company: { type: 'text', autoComplete: 'organization' },
  trade: { type: 'text', autoComplete: 'organization-title' },
  email: { type: 'email', autoComplete: 'email', inputMode: 'email' },
  phone: { type: 'tel', autoComplete: 'tel', inputMode: 'tel' },
}

/** Demande de contact de la page Automatisation. « Envoyé » n'apparaît qu'après confirmation de Web3Forms. */
export function AutomationForm() {
  const { t } = useTranslation()
  const locale = useLocale()
  const formId = useId()
  const [values, setValues] = useState<AutomationValues>(emptyAutomation)
  const [errors, setErrors] = useState<AutomationErrors>({})
  const [status, setStatus] = useState<Status>('idle')
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const refs = useRef<Partial<Record<AutomationField, HTMLInputElement | HTMLTextAreaElement | null>>>({})

  const update = (field: keyof AutomationValues, value: string) => {
    const next = { ...values, [field]: value }
    setValues(next)
    if (status !== 'sending') setStatus('idle')
    // Une erreur déjà affichée disparaît dès que le champ devient valide.
    if (field !== 'website' && errors[field]) setErrors((prev) => ({ ...prev, [field]: validateAutomationField(field, next) }))
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status === 'sending') return
    const found = validateAutomation(values)
    setErrors(found)
    const firstInvalid = automationFields.find((field) => found[field])
    if (firstInvalid) {
      setStatus('idle')
      refs.current[firstInvalid]?.focus()
      return
    }
    setStatus('sending')
    try {
      await sendAutomationRequest(values, locale, Date.now() - startedAt)
      setStatus('success')
      setValues(emptyAutomation)
      setStartedAt(Date.now())
    } catch (error) {
      setStatus(error instanceof AutomationSendError ? error.code : 'server')
    }
  }

  const field = (name: AutomationField, className = '') => {
    const error = errors[name]
    const id = `${formId}-${name}`
    const common = {
      id,
      name,
      value: values[name],
      required: name !== 'phone',
      'aria-invalid': error ? true : undefined,
      'aria-describedby': error ? `${id}-error` : undefined,
    }
    const border = error ? 'border-danger' : 'border-line-strong'
    return (
      <div className={className}>
        <label htmlFor={id} className="mb-2 block text-[0.95rem] font-medium text-ink">
          {t(`automation.form.fields.${name}`)}
          {name === 'phone' && <span className="font-normal text-muted"> {t('automation.form.optional')}</span>}
        </label>
        {name === 'task' ? (
          <textarea
            {...common}
            rows={5}
            ref={(el) => void (refs.current[name] = el)}
            onChange={(e) => update(name, e.target.value)}
            className={`${inputBase} ${border} min-h-32 resize-y py-3`}
          />
        ) : (
          <input
            {...common}
            {...inputProps[name]}
            ref={(el) => void (refs.current[name] = el)}
            onChange={(e) => update(name, e.target.value)}
            className={`${inputBase} ${border} h-12`}
          />
        )}
        {error && (
          <p id={`${id}-error`} className="mt-2 flex items-start gap-1.5 text-sm text-danger">
            <AlertIcon className="mt-0.5 size-4 shrink-0" />
            {t(`automation.form.errors.${error.code}`, 'max' in error ? { max: error.max } : {})}
          </p>
        )}
      </div>
    )
  }

  const failed = status !== 'idle' && status !== 'sending' && status !== 'success'

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
      {!isAutomationFormConfigured && (
        <p className="flex items-start gap-2.5 rounded-xl bg-blue-tint px-4 py-3 text-[0.95rem] text-ink-soft sm:col-span-2">
          <InfoIcon className="mt-0.5 size-[18px] shrink-0 text-blue" />
          {t('automation.form.notice')}
        </p>
      )}
      {field('name')}
      {field('company')}
      {field('trade')}
      {field('email')}
      {field('phone', 'sm:col-span-2')}
      {field('task', 'sm:col-span-2')}

      {/* Champ piège anti-robots : invisible et ignoré par les lecteurs d'écran. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${formId}-website`}>Website</label>
        <input
          id={`${formId}-website`}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(e) => update('website', e.target.value)}
        />
      </div>

      <div className="sm:col-span-2">
        {/* Juste au-dessus du bouton, là où se trouve le regard. Les deux zones restent montées pour les lecteurs d'écran. */}
        <div role="status" aria-live="polite">
          {status === 'success' && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-blue bg-blue-tint px-4 py-3.5">
              <CheckIcon className="mt-0.5 size-5 shrink-0 text-blue" />
              <div>
                <p className="font-semibold text-ink">{t('automation.form.successTitle')}</p>
                <p className="mt-0.5 text-[0.95rem]">{t('automation.form.successText')}</p>
              </div>
            </div>
          )}
        </div>
        <div role="alert">
          {failed && (
            <div className="mb-5 flex items-start gap-3 rounded-xl bg-danger-tint px-4 py-3.5 text-danger">
              <AlertIcon className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-semibold">{t('automation.form.errorTitle')}</p>
                <p className="mt-0.5 text-[0.95rem]">{t(`automation.form.sendErrors.${status}`)}</p>
              </div>
            </div>
          )}
        </div>
        <button
          type="submit"
          aria-disabled={status === 'sending'}
          className={buttonClass('primary', 'w-full aria-disabled:opacity-70 sm:w-auto')}
        >
          {t(status === 'sending' ? 'automation.form.sending' : 'automation.form.submit')}
        </button>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
          {t('automation.form.privacy')}{' '}
          <a href={`${legalHref}#donnees`} className="underline underline-offset-4 hover:text-ink">
            {t('legal.more')}
          </a>
        </p>
      </div>
    </form>
  )
}
