import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { SimpleLayout } from '../components/layout/SimpleLayout'
import { legalInfo } from '../config/site'

/** Numéro de l'équipe commerciale : GitHub n'offre pas d'assistance par téléphone. */
const host = { name: 'GitHub, Inc. (GitHub Pages)', address: '88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA', phone: '+1 877 448 4820' }
const link = 'text-blue underline underline-offset-4'

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-t border-line py-8 sm:py-10">
      <h2 id={`${id}-title`} className="text-[1.45rem] leading-tight">
        {title}
      </h2>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  )
}

function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="space-y-3">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-x-6 sm:grid-cols-[13rem_minmax(0,1fr)]">
          <dt className="text-muted">{label}</dt>
          <dd className="break-words text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Mentions légales et protection des données, pour tout le site. Les informations manquantes ne s'affichent pas. */
export default function LegalPage() {
  const { t } = useTranslation()
  const { name, email, address, phone, siret } = legalInfo

  useEffect(() => {
    document.title = `${t('legal.title')} | ${name}`
  }, [t, name])

  useEffect(() => {
    const target = window.location.hash === '#donnees' ? document.getElementById('donnees') : null
    if (target) target.scrollIntoView({ behavior: 'instant' })
    else window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [])

  const mail = (
    <a href={`mailto:${email}`} className={link}>
      {email}
    </a>
  )
  const publisher: [string, ReactNode][] = [[t('legal.fields.name'), siret ? `${name}, ${t('legal.soleTrader')}` : name]]
  if (siret) publisher.push(['SIRET', siret])
  if (address) publisher.push([t('legal.fields.address'), address])
  if (phone) publisher.push([t('legal.fields.phone'), phone])
  publisher.push([t('legal.fields.email'), mail], [t('legal.fields.director'), name])

  return (
    <SimpleLayout>
      <div className="mx-auto max-w-[72rem] px-4 pb-16 pt-8 sm:px-6 sm:pt-14 lg:px-8">
        <h1 className="text-[clamp(2.1rem,5vw,3.4rem)] leading-[1.06]">{t('legal.title')}</h1>
        <div className="mt-8 max-w-[46rem] sm:mt-10">
          <Block id="editeur" title={t('legal.publisher')}>
            <Rows rows={publisher} />
          </Block>
          <Block id="hebergeur" title={t('legal.host')}>
            <Rows
              rows={[
                [t('legal.fields.name'), host.name],
                [t('legal.fields.address'), host.address],
                [t('legal.fields.phone'), host.phone],
              ]}
            />
          </Block>
          <Block id="donnees" title={t('legal.data.title')}>
            <p>{t('legal.data.controller', { name })}</p>
            <Rows
              rows={(['what', 'why', 'basis', 'who', 'where', 'long'] as const).map((k) => [t(`legal.data.${k}.label`), t(`legal.data.${k}.text`)])}
            />
            <p>
              {t('legal.data.rights')} {mail}. {t('legal.data.complaint')}{' '}
              <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer" className={link}>
                cnil.fr
              </a>
              .
            </p>
          </Block>
          <Block id="cookies" title={t('legal.cookies.title')}>
            <p>{t('legal.cookies.local')}</p>
            <p>{t('legal.cookies.third')}</p>
          </Block>
          <Block id="contenus" title={t('legal.content.title')}>
            <p>{t('legal.content.text', { name })}</p>
          </Block>
        </div>
      </div>
    </SimpleLayout>
  )
}
