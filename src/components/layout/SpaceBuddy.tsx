import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { pixelBurst, prefersReducedMotion } from '../../motion/effects'

/** Message d'introduction de chaque page (quand aucune partie précise n'est à l'écran). */
function routeKey(pathname: string) {
  if (pathname === '/') return 'home.hero'
  const [first, second] = pathname.split('/').filter(Boolean)
  if (first === 'projects') return second ? 'route.project' : 'route.projects'
  const known = ['shop', 'activities', 'about', 'contact', 'cart', 'checkout']
  return known.includes(first) ? `route.${first}` : 'route.notFound'
}

const STORAGE = 'krimossimo-buddy'
const STORAGE_POS = 'krimossimo-buddy-pos'
const store = {
  get(key: string) {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string | null) {
    try {
      if (value === null) localStorage.removeItem(key)
      else localStorage.setItem(key, value)
    } catch {
      /* stockage indisponible : le choix vaut pour cette visite */
    }
  },
}

type Pos = { x: number; y: number }
function readPos(): Pos | null {
  try {
    const p = JSON.parse(store.get(STORAGE_POS) ?? 'null') as Pos | null
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null
  } catch {
    return null
  }
}

type Drop = { key: string; name?: string; at: number }

/** Où Kosmo vient-il d'être posé ? On regarde ce qu'il y a sous lui. */
function placeAt(x: number, y: number, root: HTMLElement | null): Omit<Drop, 'at'> {
  const vw = window.innerWidth
  const vh = window.innerHeight
  if (x < 50 || x > vw - 50 || y > vh - 50) return { key: 'drop.edge' }
  const under = document.elementsFromPoint(x, y).filter((el) => !root?.contains(el) && !el.closest('.k-ambient'))
  const el = under[0]
  if (!el) return { key: 'drop.space' }
  if (el.closest('header')) return { key: 'drop.header' }
  if (el.closest('footer')) return { key: 'drop.footer' }
  if (el.closest('.marquee')) return { key: 'drop.marquee' }
  if (el.closest('form')) return { key: 'drop.form' }
  if (el.closest('button, a, [role="button"], select, input')) return { key: 'drop.button' }
  if (el.closest('img, figure, article, li, .card-lift')) return { key: 'drop.card' }
  if (el.closest('p, h1, h2, h3')) return { key: 'drop.text' }
  // Tout près de la galaxie du fond (même calcul que GalaxyBackground).
  const sky = document.querySelector('.galaxy-top')?.getBoundingClientRect()
  if (sky && sky.bottom > 0) {
    const gx = sky.left + sky.width * (vw < 768 ? 0.62 : 0.7)
    const gy = sky.top + sky.height * 0.34
    if (Math.hypot(x - gx, (y - gy) / 0.6) < Math.min(vw, sky.height) * 0.3) return { key: 'drop.galaxy' }
  }
  const name = el.closest('[data-say]')?.querySelector('h1, h2')?.textContent?.trim()
  if (name) return { key: 'drop.section', name }
  return { key: 'drop.space' }
}

/**
 * Kosmo, petit astronaute-robot qui accompagne la visite :
 * - ses yeux suivent la souris ;
 * - sur grand écran, il descend le long de la page au fil du défilement (penché, réacteur allumé) ;
 * - il commente chaque partie marquée [data-say] dans une bulle, jusqu'en bas de page ;
 * - on peut l'attraper et le poser ailleurs : il réagit à l'endroit choisi ;
 * - on peut le ranger, et le rappeler.
 */
export function SpaceBuddy() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const [hidden, setHidden] = useState(() => store.get(STORAGE) === 'off')
  const [custom, setCustom] = useState<Pos | null>(readPos)
  const [section, setSection] = useState<string | null>(null)
  const [atEnd, setAtEnd] = useState(false)
  const [launching, setLaunching] = useState(false)
  // Grands déplacements animés : arrivée sur l'accueil, départ (ranger), retour (rappeler), retour à sa place.
  const [motion, setMotion] = useState<'arrive' | 'leave' | 'return' | 'home' | null>(null)
  const motionTimer = useRef(0)
  const [carried, setCarried] = useState(false)
  const [drop, setDrop] = useState<Drop | null>(null)
  const [bubbleOpen, setBubbleOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [anim, setAnim] = useState<{ name: 'hop' | 'land'; n: number } | null>(null)

  const rootRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const eyesRef = useRef<SVGGElement>(null)
  const flameRef = useRef<SVGGElement>(null)
  const hideTimer = useRef(0)
  const customRef = useRef(custom)
  const grab = useRef<{ id: number; ox: number; oy: number; sx: number; sy: number; moved: boolean } | null>(null)
  const pointer = useRef<Pos | null>(null)
  const suppressClick = useRef(false)
  const wakeRef = useRef<() => void>(() => {})

  useEffect(() => {
    customRef.current = custom
  }, [custom])

  const motionKey = { arrive: 'arrive', leave: 'bye', return: 'back', home: 'home' } as const
  const key = launching ? 'launch' : motion ? motionKey[motion] : carried ? 'carry' : drop ? drop.key : atEnd ? 'end' : (section ?? routeKey(pathname))
  const message = t(`buddy.say.${key}`, { name: drop?.name ?? '' })

  // Kosmo reste discret : sa bulle ne s'ouvre d'elle-même qu'en réaction à un geste du visiteur
  // (le déplacer, le poser, le ranger, le rappeler, « retour en haut »). Sinon, un clic sur lui l'ouvre.
  const reacting = launching || carried || drop !== null || (motion !== null && motion !== 'arrive')
  useEffect(() => {
    if (reacting) setBubbleOpen(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seulement quand le message change
  }, [message])

  // Nouveau message : le texte s'écrit lettre par lettre.
  useEffect(() => {
    window.clearTimeout(hideTimer.current)
    if (prefersReducedMotion()) {
      setTyped(message)
    } else {
      setTyped('')
      let i = 0
      const id = window.setInterval(() => {
        i += 1
        setTyped(message.slice(0, i))
        if (i >= message.length) window.clearInterval(id)
      }, 22)
      return () => window.clearInterval(id)
    }
  }, [message])

  // La bulle se referme toute seule (sauf en bas de page et pendant qu'on le porte).
  useEffect(() => {
    window.clearTimeout(hideTimer.current)
    if (bubbleOpen && key !== 'carry') hideTimer.current = window.setTimeout(() => setBubbleOpen(false), 9000)
    return () => window.clearTimeout(hideTimer.current)
  }, [bubbleOpen, key])

  // La réaction à l'endroit où il est posé dure quelques secondes.
  useEffect(() => {
    if (!drop) return
    const id = window.setTimeout(() => setDrop(null), 6500)
    return () => window.clearTimeout(id)
  }, [drop])

  // Parties de la page à commenter : tout élément [data-say] qui traverse le milieu de l'écran.
  useEffect(() => {
    setSection(null)
    if (typeof IntersectionObserver === 'undefined') return
    const visible = new Set<Element>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target)
          else visible.delete(e.target)
        }
        const els = [...visible].filter((el) => el.isConnected)
        const lastEl = els.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)).pop()
        setSection(lastEl?.getAttribute('data-say') ?? null)
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    const scan = () => {
      io.disconnect()
      visible.clear()
      document.querySelectorAll('main [data-say]').forEach((el) => io.observe(el))
    }
    scan()
    // Le contenu chargé plus tard (projets, vidéos) ajoute des parties : on rescanne.
    let timer = 0
    const mo = new MutationObserver(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(scan, 300)
    })
    const main = document.getElementById('main')
    if (main) mo.observe(main, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
      window.clearTimeout(timer)
    }
  }, [pathname])

  // Boucle d'animation : position (descente avec la page, ou là où on l'a posé, ou sous le doigt),
  // inclinaison, flamme, côté de la bulle.
  // Performance : la boucle s'endort dès que Kosmo est immobile et se réveille au moindre
  // défilement, redimensionnement ou geste (aucun calcul quand rien ne bouge).
  useEffect(() => {
    if (hidden) return
    let raf = 0
    let running = false
    let still = 0
    let x = -1
    let y = -1
    let lastScroll = window.scrollY
    let vel = 0
    let vx = 0
    let eyesY = 0
    const coarse = !window.matchMedia('(pointer: fine)').matches
    const tick = () => {
      const el = rootRef.current
      const body = bodyRef.current
      const doc = document.documentElement
      const vw = window.innerWidth
      const vh = window.innerHeight
      const max = doc.scrollHeight - vh
      setAtEnd(max > 400 && window.scrollY >= max - 160)
      const v = window.scrollY - lastScroll
      lastScroll = window.scrollY
      vel += (v - vel) * 0.2
      if (el && body) {
        const size = vw >= 1024 ? 78 : 58
        const h = size * 1.24
        let tx: number
        let ty: number
        const held = grab.current?.moved ? pointer.current : null
        if (held) {
          tx = held.x
          ty = held.y
        } else if (customRef.current) {
          tx = customRef.current.x * vw
          ty = customRef.current.y * vh
        } else if (vw >= 1024) {
          tx = 20
          ty = vh * (0.16 + (max > 0 ? window.scrollY / max : 0) * 0.56)
        } else {
          tx = 10
          ty = vh - h - 14
        }
        tx = Math.max(4, Math.min(vw - size - 4, tx))
        ty = Math.max(4, Math.min(vh - h - 4, ty))
        const k = held ? 0.45 : el.classList.contains('m-home') ? 0.05 : 0.1
        const px = x
        x = x < 0 ? tx : x + (tx - x) * k
        y = y < 0 ? ty : y + (ty - y) * k
        vx += (x - px - vx) * 0.25
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`

        // Bulle : du côté où il y a de la place.
        const side = x + size / 2 < vw / 2 ? 'right' : 'left'
        const vert = y + h / 2 < vh / 2 ? 'top' : 'bottom'
        if (el.dataset.side !== side) el.dataset.side = side
        if (el.dataset.v !== vert) el.dataset.v = vert
        const bw = Math.min(256, vw - 32)
        const left = Math.max(8, Math.min(vw - 8 - bw, side === 'right' ? x : x + size - bw))
        el.style.setProperty('--bub-x', `${(left - x).toFixed(1)}px`)
        el.style.setProperty('--tail-x', `${(x + size / 2 - left - 6).toFixed(1)}px`)
        // Menu mobile ouvert : Kosmo s'efface.
        const menu = document.getElementById('mobile-menu')
        const menuOpen = !!menu && !menu.hidden
        if ((el.dataset.menu === '1') !== menuOpen) el.dataset.menu = menuOpen ? '1' : '0'

        const tilt = held ? Math.max(-28, Math.min(28, -vx * 1.6)) : Math.max(-16, Math.min(16, vel * 0.5))
        body.style.setProperty('--buddy-tilt', `${tilt.toFixed(1)}deg`)
        flameRef.current?.style.setProperty('--flame', (1 + Math.min(Math.abs(vel) / 18, 1.3)).toFixed(2))
        // Au doigt (pas de souris), les yeux regardent dans le sens du défilement.
        if (coarse && eyesRef.current && !held) {
          eyesY += (Math.max(-3, Math.min(3, vel * 0.3)) - eyesY) * 0.2
          eyesRef.current.style.transform = `translate(0px, ${eyesY.toFixed(2)}px)`
        }
        // Immobile (arrivé, pas de défilement, pas tenu) pendant une demi-seconde : on s'endort.
        const settled = !held && Math.abs(tx - x) < 0.3 && Math.abs(ty - y) < 0.3 && Math.abs(vel) < 0.05 && Math.abs(vx) < 0.05 && Math.abs(eyesY) < 0.05
        still = settled ? still + 1 : 0
      }
      if (still > 30) {
        running = false
        return
      }
      raf = requestAnimationFrame(tick)
    }
    const wake = () => {
      still = 0
      if (running) return
      running = true
      raf = requestAnimationFrame(tick)
    }
    wakeRef.current = wake
    wake()
    const events = ['scroll', 'resize', 'pointermove', 'pointerdown', 'pointerup', 'click', 'keydown'] as const
    for (const name of events) window.addEventListener(name, wake, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      running = false
      wakeRef.current = () => {}
      for (const name of events) window.removeEventListener(name, wake)
    }
  }, [hidden])

  // Changement d'état (posé, grand déplacement, décollage, porté) : la boucle repart.
  useEffect(() => {
    wakeRef.current()
  }, [custom, motion, launching, carried])

  // Les yeux suivent la souris.
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const eyes = eyesRef.current
      if (!eyes || e.pointerType === 'touch') return
      const r = eyes.ownerSVGElement?.getBoundingClientRect()
      if (!r) return
      const cx = r.left + r.width / 2
      const cy = r.top + r.height * 0.38
      const dx = e.clientX - cx
      const dy = e.clientY - cy
      const d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / 160)
      eyes.style.transform = `translate(${((dx / d) * 4.5 * k).toFixed(2)}px, ${((dy / d) * 3.5 * k).toFixed(2)}px)`
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [hidden])

  // « Retour en haut » : Kosmo décolle (réacteur à fond, traînée de pixels, salto) puis revient se poser.
  useEffect(() => {
    let timer = 0
    let trail = 0
    const onLaunch = () => {
      setLaunching(true)
      window.clearTimeout(timer)
      window.clearInterval(trail)
      let n = 0
      trail = window.setInterval(() => {
        const r = bodyRef.current?.getBoundingClientRect()
        if (r) pixelBurst(r.left + r.width / 2, r.bottom - 4, 6, 26)
        if (++n >= 9) window.clearInterval(trail)
      }, 110)
      timer = window.setTimeout(() => {
        setLaunching(false)
        setAnim((a) => ({ name: 'land', n: (a?.n ?? 0) + 1 }))
      }, 1700)
    }
    window.addEventListener('krimossimo:launch', onLaunch)
    return () => {
      window.removeEventListener('krimossimo:launch', onLaunch)
      window.clearTimeout(timer)
      window.clearInterval(trail)
    }
  }, [])

  /** Joue un grand déplacement, puis l'atterrissage (et une action à la fin, si besoin). */
  const play = useCallback((m: 'arrive' | 'leave' | 'return' | 'home', duration: number, then?: () => void) => {
    window.clearTimeout(motionTimer.current)
    setMotion(m)
    motionTimer.current = window.setTimeout(() => {
      setMotion(null)
      if (then) then()
      else setAnim((a) => ({ name: 'land', n: (a?.n ?? 0) + 1 }))
    }, prefersReducedMotion() ? 0 : duration)
  }, [])
  useEffect(() => () => window.clearTimeout(motionTimer.current), [])

  // Arrivée sur l'accueil : Kosmo surgit du fond de la galaxie et se pose.
  useEffect(() => {
    if (pathname === '/' && !hidden && !prefersReducedMotion()) play('arrive', 1450)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seulement quand on arrive sur la page
  }, [pathname])

  const setStored = useCallback((off: boolean) => {
    setHidden(off)
    store.set(STORAGE, off ? 'off' : 'on')
  }, [])

  /** Ranger : il fait au revoir de la main et s'envole hors de l'écran. */
  const putAway = () => {
    setBubbleOpen(true)
    play('leave', 1150, () => setStored(true))
  }
  /** Rappeler : il revient en vol depuis le bord gauche. */
  const callBack = () => {
    setStored(false)
    play('return', 1250)
  }
  /** Remettre à sa place : il y retourne en vol, en faisant une pirouette. */
  const resetPlace = () => {
    setCustom(null)
    setDrop(null)
    store.set(STORAGE_POS, null)
    play('home', 1300)
  }

  /* ---------- Attraper et déplacer Kosmo (souris ou doigt) ---------- */
  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || !rootRef.current) return
    const r = rootRef.current.getBoundingClientRect()
    grab.current = { id: e.pointerId, ox: e.clientX - r.left, oy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const g = grab.current
    if (!g || g.id !== e.pointerId) return
    if (!g.moved) {
      if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 6) return
      g.moved = true
      setCarried(true)
      setDrop(null)
    }
    pointer.current = { x: e.clientX - g.ox, y: e.clientY - g.oy }
  }
  const endGrab = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const g = grab.current
    if (!g || g.id !== e.pointerId) return
    grab.current = null
    if (!g.moved) return
    suppressClick.current = true
    setCarried(false)
    const vw = window.innerWidth
    const vh = window.innerHeight
    const size = vw >= 1024 ? 78 : 58
    const h = size * 1.24
    const x = Math.max(4, Math.min(vw - size - 4, e.clientX - g.ox))
    const y = Math.max(4, Math.min(vh - h - 4, e.clientY - g.oy))
    const pos = { x: x / vw, y: y / vh }
    setCustom(pos)
    store.set(STORAGE_POS, JSON.stringify(pos))
    // Ce qu'il y a sous lui (au niveau de son corps) décide de sa petite phrase.
    setDrop({ ...placeAt(x + size / 2, y + h * 0.45, rootRef.current), at: Date.now() })
    setAnim((a) => ({ name: 'land', n: (a?.n ?? 0) + 1 }))
    pixelBurst(x + size / 2, y + h * 0.9)
  }

  const onBuddyClick = () => {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    const r = bodyRef.current?.getBoundingClientRect()
    if (r) pixelBurst(r.left + r.width / 2, r.top + r.height / 2)
    setAnim((a) => ({ name: 'hop', n: (a?.n ?? 0) + 1 }))
    setBubbleOpen((open) => !open)
  }

  if (hidden) {
    return (
      <button
        type="button"
        onClick={callBack}
        className="buddy-tab fixed bottom-4 left-0 z-30 inline-flex h-11 items-center gap-2 rounded-r-full border border-l-0 border-line bg-raised pl-2 pr-3.5 font-nav text-[0.85rem] font-medium text-ink shadow-lift transition-colors hover:border-blue"
      >
        <BuddyFace />
        {t('buddy.show')}
      </button>
    )
  }

  return (
    <div ref={rootRef} className={`buddy ${launching ? 'is-launching' : ''} ${carried ? 'is-carried' : ''} ${motion ? `m-${motion}` : ''}`}>
      <div className="buddy-float">
        <div ref={bodyRef} key={anim?.n ?? 0} className={`buddy-body ${anim ? `buddy-${anim.name}` : ''}`}>
          <button
            type="button"
            onClick={onBuddyClick}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endGrab}
            onPointerCancel={endGrab}
            aria-label={t('buddy.talk')}
            className="buddy-grab block rounded-full"
          >
            <BuddySvg eyesRef={eyesRef} flameRef={flameRef} />
          </button>
        </div>
      </div>

      <div className={`buddy-bubble ${bubbleOpen ? 'is-open' : ''}`} aria-hidden={!bubbleOpen}>
        <p className="min-h-[2.6em] pr-5 text-[0.92rem] leading-snug text-ink">
          <span className="sr-only">{message}</span>
          <span aria-hidden="true">
            {typed}
            {typed.length < message.length && <span className="buddy-caret" />}
          </span>
        </p>
        {key === 'end' && (
          <span aria-hidden="true" className="buddy-point mt-1.5 inline-flex items-center gap-1 font-nav text-[0.8rem] font-semibold text-blue">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 7l10 10M17 9v8H9" />
            </svg>
          </span>
        )}
        <div className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-1.5">
          <span className="font-nav text-[0.75rem] font-semibold text-blue">Kosmo</span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={resetPlace}
              disabled={!custom}
              tabIndex={bubbleOpen ? 0 : -1}
              aria-label={t('buddy.reset')}
              title={t('buddy.reset')}
              className="inline-flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:text-ink disabled:pointer-events-none disabled:opacity-35"
            >
              {/* Viseur : retour à l'emplacement d'origine. */}
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="7" />
                <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
                <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
              </svg>
            </button>
            <button
              type="button"
              onClick={putAway}
              tabIndex={bubbleOpen ? 0 : -1}
              aria-label={t('buddy.hide')}
              title={t('buddy.hide')}
              className="inline-flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:text-ink"
            >
              {/* Œil barré : ranger Kosmo. */}
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
                <circle cx="12" cy="12" r="2.8" />
                <path d="M4 4l16 16" />
              </svg>
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setBubbleOpen(false)}
          tabIndex={bubbleOpen ? 0 : -1}
          aria-label={t('buddy.close')}
          className="absolute right-1.5 top-1.5 inline-flex size-7 items-center justify-center rounded-lg text-muted transition-colors hover:text-ink"
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  )
}

/** Tête seule de Kosmo, pour le bouton « Rappeler ». */
function BuddyFace() {
  return (
    <svg viewBox="18 12 64 64" width="26" height="26" aria-hidden="true">
      <circle cx="50" cy="44" r="29" fill="#f3f5ff" stroke="#b9c4f5" strokeWidth="2.5" />
      <ellipse cx="50" cy="46" rx="21" ry="16.5" fill="#0b1238" />
      <rect x="40" y="41" width="6" height="10" rx="3" fill="#8be9ff" />
      <rect x="54" y="41" width="6" height="10" rx="3" fill="#8be9ff" />
    </svg>
  )
}

/**
 * Dessin original : casque rond et visière sombre, yeux lumineux, antenne à pixel,
 * petit corps de combinaison avec voyant, réacteur dorsal qui crache une flamme bleue.
 */
function BuddySvg({ eyesRef, flameRef }: { eyesRef: RefObject<SVGGElement | null>; flameRef: RefObject<SVGGElement | null> }) {
  return (
    <svg viewBox="0 0 100 124" className="buddy-svg" aria-hidden="true">
      <defs>
        <linearGradient id="buddy-flame" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bfe9ff" />
          <stop offset="0.45" stopColor="#4f8bff" />
          <stop offset="1" stopColor="#7b4dff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="buddy-visor" cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#1c2a6b" />
          <stop offset="1" stopColor="#070b26" />
        </radialGradient>
      </defs>

      {/* Flamme du réacteur (plus grande quand on défile vite). */}
      <g ref={flameRef} className="buddy-flame">
        <path d="M36 100 Q40 122 44 100 Z" fill="url(#buddy-flame)" />
        <path d="M56 100 Q60 122 64 100 Z" fill="url(#buddy-flame)" />
      </g>

      {/* Réacteur dorsal */}
      <rect x="30" y="72" width="16" height="30" rx="5" fill="#c3ccf6" />
      <rect x="54" y="72" width="16" height="30" rx="5" fill="#c3ccf6" />

      {/* Bras */}
      <rect className="buddy-arm-l" x="15" y="74" width="14" height="9" rx="4.5" fill="#e8ecff" stroke="#b9c4f5" strokeWidth="2" />
      <rect className="buddy-arm-r" x="71" y="74" width="14" height="9" rx="4.5" fill="#e8ecff" stroke="#b9c4f5" strokeWidth="2" />

      {/* Corps */}
      <rect x="27" y="64" width="46" height="36" rx="13" fill="#f3f5ff" stroke="#b9c4f5" strokeWidth="2.5" />
      <rect x="44" y="76" width="12" height="9" rx="2.5" fill="#1748d0" />
      <rect className="buddy-led" x="47" y="78.5" width="6" height="4" rx="1" fill="#8be9ff" />

      {/* Antenne */}
      <path d="M50 15 V5" stroke="#b9c4f5" strokeWidth="2.5" strokeLinecap="round" />
      <rect className="buddy-led" x="46" y="0" width="8" height="8" rx="1.5" fill="#4f8bff" />

      {/* Casque et visière */}
      <circle cx="50" cy="44" r="30" fill="#f3f5ff" stroke="#b9c4f5" strokeWidth="2.5" />
      <ellipse cx="50" cy="46" rx="22" ry="17" fill="url(#buddy-visor)" />
      <path d="M34 39 Q38 32 46 31" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" fill="none" />

      {/* Yeux (suivent la souris) */}
      <g ref={eyesRef} className="buddy-eyes">
        <g className="buddy-blink">
          <rect x="40" y="40" width="6.5" height="11" rx="3.25" fill="#8be9ff" />
          <rect x="53.5" y="40" width="6.5" height="11" rx="3.25" fill="#8be9ff" />
        </g>
      </g>
      <path className="buddy-mouth" d="M45 55 Q50 58.5 55 55" stroke="#8be9ff" strokeWidth="2" strokeLinecap="round" fill="none" />
      <ellipse className="buddy-mouth-o" cx="50" cy="56" rx="2.6" ry="3" fill="#8be9ff" />
    </svg>
  )
}
