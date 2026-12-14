import { useId, useState } from 'react'
import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { contactSubjects, currencies, offerAvailabilities, subscriptionPeriods } from '../../types/content'
import { EditorActions, EditorFeedbackNotice, EditorStatus, FormSection, PublicationAndDate, SlugField } from '../components/EditorParts'
import { AdminHeading, BilingualField, ConfirmDialog, Field, inputClass, textareaClass } from '../components/ui'
import { ImageField } from '../components/ImageField'
import { assetUrl } from '../../hooks/useLocale'
import { useFieldError } from '../editorHooks'
import { emptyOfferForm, limits, offerFormFromDoc, offerInput, priceModes, screenshotList, slugify, validateOfferForm, type OfferForm } from '../forms'
import { RequireAdmin } from '../RequireAdmin'
import { downloadHref, safeDownload, safeImageSrc } from '../../content/validation'
import { DownloadIcon } from '../../components/ui/Icons'
import { useContentEditor } from '../useContentEditor'

const LIST = '/admin/shop'
const editPath = (id: string) => `${LIST}/${id}`
const build = (form: OfferForm, imageSrc: string) => offerInput(form, imageSrc)

function OfferEditor({ id }: { id: string | null }) {
  const { t } = useTranslation()
  const uid = useId()
  const editor = useContentEditor({
    collection: 'offers',
    id,
    empty: emptyOfferForm,
    fromDoc: offerFormFromDoc,
    validate: validateOfferForm,
    build,
    folder: 'offers',
    listPath: LIST,
    editPath,
  })
  const { form, setForm, image, setImage, errors, busy, isNew } = editor
  const shots = screenshotList(form.screenshots)
  const fieldError = useFieldError(errors)
  const [slugTouched, setSlugTouched] = useState(false)
  const [confirming, setConfirming] = useState(false)
  useDocumentTitle(isNew ? t('admin.shop.newTitle') : t('admin.shop.editTitle'))

  const heading = <AdminHeading title={isNew ? t('admin.shop.newTitle') : t('admin.shop.editTitle')} back={{ to: LIST, label: t('admin.shop.title') }} />
  if (editor.status !== 'ready') {
    return (
      <>
        {heading}
        <EditorStatus status={editor.status} loadError={editor.loadError} onRetry={editor.reload} listPath={LIST} />
      </>
    )
  }

  return (
    <>
      {heading}
      <form
        noValidate
        aria-busy={busy}
        className="mt-8 space-y-6"
        onSubmit={(e) => {
          e.preventDefault()
          void editor.submit()
        }}
      >
        <EditorFeedbackNotice feedback={editor.feedback} />

        <FormSection title={t('admin.shop.sections.main')}>
          <BilingualField
            id={`${uid}-title`}
            label={t('admin.shop.fields.title')}
            value={form.title}
            maxLength={limits.title}
            onChange={(title) => setForm((f) => ({ ...f, title, id: isNew && !slugTouched ? slugify(title.fr) : f.id }))}
            errors={{ fr: fieldError('title.fr'), en: fieldError('title.en') }}
          />
          <SlugField
            value={form.id}
            isNew={isNew}
            error={fieldError('id')}
            onChange={(value) => {
              setSlugTouched(true)
              setForm((f) => ({ ...f, id: value }))
            }}
          />
          <BilingualField
            id={`${uid}-description`}
            label={t('admin.shop.fields.description')}
            multiline
            value={form.description}
            maxLength={limits.description}
            onChange={(description) => setForm((f) => ({ ...f, description }))}
            errors={{ fr: fieldError('description.fr'), en: fieldError('description.en') }}
          />
          <PublicationAndDate
            publication={form.publication}
            onPublication={(publication) => setForm((f) => ({ ...f, publication }))}
            date={form.createdAt}
            onDate={(createdAt) => setForm((f) => ({ ...f, createdAt }))}
            dateError={fieldError('createdAt')}
          />
        </FormSection>

        <FormSection title={t('admin.shop.sections.images')}>
          <ImageField
            folder="offers"
            label={t('admin.shop.fields.image')}
            draft={image}
            onChange={setImage}
            alt={form.image.alt}
            onAltChange={(alt) => setForm((f) => ({ ...f, image: { ...f.image, alt } }))}
            altErrors={{ fr: fieldError('alt.fr'), en: fieldError('alt.en') }}
            error={fieldError('image')}
          />
          <Field id={`${uid}-screenshots`} label={t('admin.shop.fields.screenshots')} hint={t('admin.shop.fields.screenshotsHint')} error={fieldError('screenshots')}>
            <textarea
              id={`${uid}-screenshots`}
              name="screenshots"
              rows={4}
              placeholder={'bubble-1.webp\nbubble-2.webp'}
              value={form.screenshots}
              onChange={(e) => setForm((f) => ({ ...f, screenshots: e.target.value }))}
              aria-invalid={fieldError('screenshots') ? true : undefined}
              aria-describedby={`${uid}-screenshots-hint`}
              className={`${textareaClass} font-mono text-[0.9rem]`}
            />
          </Field>
          {/* Aperçu des captures : une adresse incorrecte est signalée tout de suite. */}
          {shots.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {shots.map((src, i) => {
                const safe = safeImageSrc(src)
                return (
                  <li key={`${src}-${i}`} className="overflow-hidden rounded-xl border border-line-strong bg-bg">
                    {safe ? (
                      <img src={assetUrl(safe)} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />
                    ) : (
                      <p className="flex aspect-[16/10] items-center justify-center p-3 text-center text-sm text-danger">{t('admin.shop.fields.screenshotInvalid')}</p>
                    )}
                    <p className="truncate px-3 py-2 font-mono text-[0.8rem] text-muted">{src}</p>
                  </li>
                )
              })}
            </ul>
          )}
        </FormSection>

        <FormSection title={t('admin.shop.sections.price')}>
          {/* Formule de vente : prix unique, ou gratuit / premium (abonnement), l'un ou les deux. */}
          <fieldset>
            <legend className="mb-3 text-[0.95rem] font-semibold text-ink">{t('admin.shop.fields.saleMode')}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(['one_time', 'plans'] as const).map((mode) => (
                <label
                  key={mode}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 ${form.saleMode === mode ? 'border-blue bg-blue-tint' : 'border-line-strong'}`}
                >
                  <input
                    type="radio"
                    name="saleMode"
                    value={mode}
                    checked={form.saleMode === mode}
                    onChange={() => setForm((f) => ({ ...f, saleMode: mode }))}
                    className="mt-1 accent-[var(--k-blue)]"
                  />
                  <span>
                    <span className="block font-medium text-ink">{t(`admin.shop.saleModes.${mode}.label`)}</span>
                    <span className="block text-sm text-muted">{t(`admin.shop.saleModes.${mode}.hint`)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {form.saleMode === 'plans' ? (
            <>
              <fieldset aria-describedby={fieldError('plans') ? `${uid}-plans-error` : undefined}>
                <legend className="mb-3 text-[0.95rem] font-semibold text-ink">{t('admin.shop.fields.plans')}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 ${form.planFree ? 'border-blue bg-blue-tint' : 'border-line-strong'}`}
                  >
                    <input
                      type="checkbox"
                      name="planFree"
                      checked={form.planFree}
                      onChange={(e) => setForm((f) => ({ ...f, planFree: e.target.checked }))}
                      className="mt-1 accent-[var(--k-blue)]"
                    />
                    <span>
                      <span className="block font-medium text-ink">{t('admin.shop.plans.free.label')}</span>
                      <span className="block text-sm text-muted">{t('admin.shop.plans.free.hint')}</span>
                    </span>
                  </label>
                  <label
                    className={`premium-choice flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 ${form.planPremium ? 'is-on' : 'border-line-strong'}`}
                  >
                    <input
                      type="checkbox"
                      name="planPremium"
                      checked={form.planPremium}
                      onChange={(e) => setForm((f) => ({ ...f, planPremium: e.target.checked }))}
                      className="mt-1 accent-[#4a46e0]"
                    />
                    <span>
                      <span className="block font-medium text-ink">{t('admin.shop.plans.premium.label')}</span>
                      <span className="block text-sm text-muted">{t('admin.shop.plans.premium.hint')}</span>
                    </span>
                  </label>
                </div>
                {fieldError('plans') && (
                  <p id={`${uid}-plans-error`} className="mt-2 text-sm text-danger">
                    {fieldError('plans')}
                  </p>
                )}
              </fieldset>

              {form.planFree && (
                <Field id={`${uid}-free-url`} label={t('admin.shop.fields.freeUrl')} hint={t('admin.shop.fields.freeUrlHint')} error={fieldError('freeUrl')}>
                  <input
                    id={`${uid}-free-url`}
                    name="freeUrl"
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    value={form.freeUrl}
                    onChange={(e) => setForm((f) => ({ ...f, freeUrl: e.target.value }))}
                    aria-invalid={fieldError('freeUrl') ? true : undefined}
                    className={inputClass}
                  />
                </Field>
              )}

              {form.planPremium && (
                <>
                  <div className="grid gap-5 sm:grid-cols-[1fr_11rem_9rem]">
                    <Field
                      id={`${uid}-premium-price`}
                      label={t('admin.shop.fields.premiumPrice')}
                      hint={t('admin.shop.fields.premiumPriceHint')}
                      error={fieldError('premiumPrice')}
                    >
                      <input
                        id={`${uid}-premium-price`}
                        name="premiumPrice"
                        inputMode="decimal"
                        value={form.premiumPrice}
                        onChange={(e) => setForm((f) => ({ ...f, premiumPrice: e.target.value }))}
                        aria-invalid={fieldError('premiumPrice') ? true : undefined}
                        className={inputClass}
                      />
                    </Field>
                    <Field id={`${uid}-premium-period`} label={t('admin.shop.fields.premiumPeriod')}>
                      <select
                        id={`${uid}-premium-period`}
                        name="premiumPeriod"
                        value={form.premiumPeriod}
                        onChange={(e) => setForm((f) => ({ ...f, premiumPeriod: e.target.value as typeof f.premiumPeriod }))}
                        className={inputClass}
                      >
                        {subscriptionPeriods.map((p) => (
                          <option key={p} value={p}>
                            {t(`admin.shop.periods.${p}`)}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field id={`${uid}-premium-currency`} label={t('admin.shop.fields.currency')}>
                      <select
                        id={`${uid}-premium-currency`}
                        name="currency"
                        value={form.currency}
                        onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value as typeof f.currency }))}
                        className={inputClass}
                      >
                        {currencies.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <BilingualField
                    id={`${uid}-perks`}
                    label={t('admin.shop.fields.premiumPerks')}
                    hint={t('admin.shop.fields.premiumPerksHint')}
                    required={false}
                    multiline
                    value={form.premiumPerks}
                    maxLength={limits.perks}
                    onChange={(premiumPerks) => setForm((f) => ({ ...f, premiumPerks }))}
                    errors={{ fr: fieldError('premiumPerks.fr'), en: fieldError('premiumPerks.en') }}
                  />
                </>
              )}
            </>
          ) : (
            <>
            <fieldset>
              <legend className="mb-3 text-[0.95rem] font-semibold text-ink">{t('admin.shop.fields.priceMode')}</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {priceModes.map((mode) => (
                  <label
                    key={mode}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 ${form.priceMode === mode ? 'border-blue bg-blue-tint' : 'border-line-strong'}`}
                  >
                    <input
                      type="radio"
                      name="priceMode"
                      value={mode}
                      checked={form.priceMode === mode}
                      onChange={() => setForm((f) => ({ ...f, priceMode: mode }))}
                      className="mt-1 accent-[var(--k-blue)]"
                    />
                    <span>
                      <span className="block font-medium text-ink">{t(`admin.shop.priceModes.${mode}.label`)}</span>
                      <span className="block text-sm text-muted">{t(`admin.shop.priceModes.${mode}.hint`)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
              <Field id={`${uid}-price`} label={t('admin.shop.fields.price')} hint={t('admin.shop.fields.priceHint')} error={fieldError('price')}>
                <input
                  id={`${uid}-price`}
                  name="price"
                  inputMode="decimal"
                  value={form.price}
                  disabled={form.priceMode === 'quote'}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  aria-invalid={fieldError('price') ? true : undefined}
                  className={`${inputClass} disabled:bg-surface disabled:text-muted`}
                />
              </Field>
              <Field id={`${uid}-currency`} label={t('admin.shop.fields.currency')}>
                <select
                  id={`${uid}-currency`}
                  name="currency"
                  value={form.currency}
                  onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value as typeof f.currency }))}
                  className={inputClass}
                >
                  {currencies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field id={`${uid}-max`} label={t('admin.shop.fields.maxQuantity')} hint={t('admin.shop.fields.maxQuantityHint')} error={fieldError('maxQuantity')}>
              <input
                id={`${uid}-max`}
                name="maxQuantity"
                inputMode="numeric"
                value={form.maxQuantity}
                onChange={(e) => setForm((f) => ({ ...f, maxQuantity: e.target.value }))}
                aria-invalid={fieldError('maxQuantity') ? true : undefined}
                className={`${inputClass} sm:max-w-48`}
              />
            </Field>
            </>
          )}
        </FormSection>

        <FormSection title={t('admin.shop.sections.download')}>
          <div className="grid gap-5 sm:grid-cols-[14rem_1fr] sm:items-start">
            <Field id={`${uid}-version`} label={t('admin.shop.fields.version')} hint={t('admin.shop.fields.versionHint')} error={fieldError('version')}>
              <input
                id={`${uid}-version`}
                name="version"
                placeholder="1.0.0"
                value={form.version}
                maxLength={30}
                onChange={(e) => setForm((f) => ({ ...f, version: e.target.value }))}
                aria-invalid={fieldError('version') ? true : undefined}
                className={inputClass}
              />
            </Field>
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 sm:mt-7 ${form.isNew ? 'border-blue bg-blue-tint' : 'border-line-strong'}`}
            >
              <input
                type="checkbox"
                name="isNew"
                checked={form.isNew}
                onChange={(e) => setForm((f) => ({ ...f, isNew: e.target.checked }))}
                className="mt-1 accent-[var(--k-blue)]"
              />
              <span>
                <span className="block font-medium text-ink">{t('admin.shop.fields.isNew')}</span>
                <span className="block text-sm text-muted">{t('admin.shop.fields.isNewHint')}</span>
              </span>
            </label>
          </div>

          <label
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 ${form.downloadEnabled ? 'border-blue bg-blue-tint' : 'border-line-strong'}`}
          >
            <input
              type="checkbox"
              name="downloadEnabled"
              checked={form.downloadEnabled}
              onChange={(e) => setForm((f) => ({ ...f, downloadEnabled: e.target.checked }))}
              className="mt-1 accent-[var(--k-blue)]"
            />
            <span>
              <span className="block font-medium text-ink">{t('admin.shop.fields.downloadEnabled')}</span>
              <span className="block text-sm text-muted">{t('admin.shop.fields.downloadEnabledHint')}</span>
            </span>
          </label>

          {form.downloadEnabled && (
            <Field id={`${uid}-download`} label={t('admin.shop.fields.download')} hint={t('admin.shop.fields.downloadHint')} error={fieldError('download')}>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id={`${uid}-download`}
                  name="download"
                  placeholder="mon-logiciel-1.0.zip"
                  value={form.download}
                  onChange={(e) => setForm((f) => ({ ...f, download: e.target.value }))}
                  aria-invalid={fieldError('download') ? true : undefined}
                  className={inputClass}
                />
                {safeDownload(form.download) && (
                  <a
                    href={downloadHref(safeDownload(form.download) as string)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl border border-line-strong px-4 text-[0.95rem] font-medium text-ink transition-colors hover:border-ink"
                  >
                    <DownloadIcon className="size-[18px]" />
                    {t('admin.shop.fields.downloadTest')}
                  </a>
                )}
              </div>
            </Field>
          )}
        </FormSection>

        <FormSection title={t('admin.shop.sections.availability')}>
          <fieldset>
            <legend className="sr-only">{t('admin.shop.fields.availability')}</legend>
            <div className="grid gap-2 lg:grid-cols-3">
              {offerAvailabilities.map((a) => (
                <label
                  key={a}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 ${form.availability === a ? 'border-blue bg-blue-tint' : 'border-line-strong'}`}
                >
                  <input
                    type="radio"
                    name="availability"
                    value={a}
                    checked={form.availability === a}
                    onChange={() => setForm((f) => ({ ...f, availability: a }))}
                    className="mt-1 accent-[var(--k-blue)]"
                  />
                  <span>
                    <span className="block font-medium text-ink">{t(`admin.shop.availabilities.${a}.label`)}</span>
                    <span className="block text-sm text-muted">{t(`admin.shop.availabilities.${a}.hint`)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <BilingualField
            id={`${uid}-conditions`}
            label={t('admin.shop.fields.conditions')}
            required={false}
            multiline
            value={form.conditions}
            maxLength={limits.conditions}
            onChange={(conditions) => setForm((f) => ({ ...f, conditions }))}
            errors={{ fr: fieldError('conditions.fr'), en: fieldError('conditions.en') }}
          />
          <Field id={`${uid}-subject`} label={t('admin.shop.fields.contactSubject')} hint={t('admin.shop.fields.contactSubjectHint')}>
            <select
              id={`${uid}-subject`}
              name="contactSubject"
              value={form.contactSubject}
              onChange={(e) => setForm((f) => ({ ...f, contactSubject: e.target.value as typeof f.contactSubject }))}
              className={`${inputClass} sm:max-w-sm`}
            >
              {contactSubjects.map((s) => (
                <option key={s} value={s}>
                  {t(`contact.subjects.${s}`)}
                </option>
              ))}
            </select>
          </Field>
        </FormSection>

        <EditorActions busy={busy} listPath={LIST} onDelete={isNew ? undefined : () => setConfirming(true)} />
      </form>
      <ConfirmDialog
        open={confirming}
        title={t('admin.list.deleteTitle', { title: form.title.fr || form.id })}
        confirmLabel={t('admin.list.confirmDelete')}
        busy={busy}
        onCancel={() => setConfirming(false)}
        onConfirm={async () => {
          const done = await editor.remove()
          if (!done) setConfirming(false)
        }}
      >
        <p>{t('admin.shop.deleteText')}</p>
      </ConfirmDialog>
    </>
  )
}

export default function OfferEditorPage() {
  const { id } = useParams()
  return (
    <RequireAdmin>
      <OfferEditor key={id ?? 'new'} id={id ?? null} />
    </RequireAdmin>
  )
}
