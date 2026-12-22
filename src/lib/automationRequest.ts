/**
 * Formulaire de la page Automatisation : validation et envoi par Web3Forms.
 * L'objet de l'e-mail commence par « [Automatisation] » pour reconnaître ces demandes.
 */
import { EMAIL_PATTERN } from './patterns'
import { Web3FormsError, postWeb3Forms, web3formsAccessKey, type Web3FormsErrorCode } from './web3forms'

export const automationLimits = { text: 100, email: 254, phone: 30, task: 2000 } as const

export type AutomationValues = {
  name: string
  company: string
  trade: string
  email: string
  phone: string
  task: string
  /** Champ piège invisible : doit rester vide (les robots le remplissent). */
  website: string
}
export type AutomationField = Exclude<keyof AutomationValues, 'website'>
export type AutomationError = { code: 'required' | 'email' | 'phone' } | { code: 'tooLong'; max: number }
export type AutomationErrors = Partial<Record<AutomationField, AutomationError>>

export const emptyAutomation: AutomationValues = { name: '', company: '', trade: '', email: '', phone: '', task: '', website: '' }
export const automationFields: AutomationField[] = ['name', 'company', 'trade', 'email', 'phone', 'task']

/** Chiffres, espaces et signes usuels, avec au moins 6 chiffres. */
const isPhone = (value: string) => /^[+\d\s().-]+$/.test(value) && value.replace(/\D/g, '').length >= 6

export function validateAutomationField(field: AutomationField, values: AutomationValues): AutomationError | undefined {
  const value = values[field].trim()
  if (!value) return field === 'phone' ? undefined : { code: 'required' }
  const max = field === 'email' || field === 'phone' || field === 'task' ? automationLimits[field] : automationLimits.text
  if (value.length > max) return { code: 'tooLong', max }
  if (field === 'email' && !EMAIL_PATTERN.test(value)) return { code: 'email' }
  if (field === 'phone' && !isPhone(value)) return { code: 'phone' }
  return undefined
}

export function validateAutomation(values: AutomationValues): AutomationErrors {
  const errors: AutomationErrors = {}
  for (const field of automationFields) {
    const error = validateAutomationField(field, values)
    if (error) errors[field] = error
  }
  return errors
}

export const isAutomationFormConfigured = web3formsAccessKey.length > 0

/** Délai minimal sur le formulaire avant envoi (anti-robots). */
const MIN_FILL_MS = 3000

export type AutomationSendErrorCode = Web3FormsErrorCode | 'not-configured' | 'too-fast' | 'invalid'

export class AutomationSendError extends Error {
  constructor(readonly code: AutomationSendErrorCode) {
    super(`Automation request could not be sent: ${code}.`)
    this.name = 'AutomationSendError'
  }
}

/** Résout uniquement si Web3Forms confirme l'envoi ; sinon lève une AutomationSendError. */
export async function sendAutomationRequest(
  values: AutomationValues,
  locale: 'fr' | 'en',
  elapsedMs: number,
  { accessKey = web3formsAccessKey, fetch: doFetch }: { accessKey?: string; fetch?: typeof fetch } = {},
): Promise<void> {
  if (!accessKey) throw new AutomationSendError('not-configured')
  if (values.website) throw new AutomationSendError('invalid')
  if (elapsedMs < MIN_FILL_MS) throw new AutomationSendError('too-fast')

  const email = values.email.trim()
  const company = values.company.trim()
  const trade = values.trade.trim()
  try {
    await postWeb3Forms(
      {
        subject: `[Automatisation] ${company} (${trade})`,
        from_name: 'Page Automatisation',
        name: values.name.trim(),
        email,
        replyto: email,
        entreprise: company,
        metier: trade,
        telephone: values.phone.trim() || 'Non renseigné',
        langue: locale === 'en' ? 'Anglais' : 'Français',
        message: values.task.trim(),
      },
      { accessKey, ...(doFetch ? { fetch: doFetch } : {}) },
    )
  } catch (error) {
    throw new AutomationSendError(error instanceof Web3FormsError ? error.code : 'server')
  }
}
