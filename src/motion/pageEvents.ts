/** Émis sur `window` dès qu'on quitte une page (au clic), avant que la suivante soit affichée. */
export const LEAVE_EVENT = 'krimossimo:leave'
export type LeaveDetail = { to: string }

export const announceLeave = (to: string) => window.dispatchEvent(new CustomEvent<LeaveDetail>(LEAVE_EVENT, { detail: { to } }))
