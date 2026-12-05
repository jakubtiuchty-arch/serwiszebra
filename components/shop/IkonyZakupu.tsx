/**
 * Dedykowane ikony wektorowe duotone (grafit #111827 + limonkowy akcent #A8F000)
 * dla sekcji logistyki, zwrotu i gwarancji w panelu zakupu urządzenia.
 */

export function IkonaDostawy({ className = 'h-[22px] w-[22px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="5.5" width="12.5" height="11" rx="1.5" fill="#A8F000" fillOpacity="0.48" />
      <path
        d="M2.5 7.25A1.75 1.75 0 0 1 4.25 5.5h9a1.75 1.75 0 0 1 1.75 1.75V16.5H2.5V7.25Z"
        stroke="#111827"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="M15 9.5h3.3a1.5 1.5 0 0 1 1.25.67l1.7 2.55c.16.25.25.54.25.83V16.5H15v-7Z"
        stroke="#111827"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <circle cx="7" cy="17.5" r="2.1" fill="#FFFFFF" stroke="#111827" strokeWidth="1.65" />
      <circle cx="17.5" cy="17.5" r="2.1" fill="#FFFFFF" stroke="#111827" strokeWidth="1.65" />
    </svg>
  )
}

export function IkonaZwrotu({ className = 'h-[22px] w-[22px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.25 9.5h15.5v9a2 2 0 0 1-2 2H6.25a2 2 0 0 1-2-2v-9Z"
        fill="#A8F000"
        fillOpacity="0.48"
      />
      <path
        d="M4.25 9.5h15.5v9a2 2 0 0 1-2 2H6.25a2 2 0 0 1-2-2v-9Z"
        stroke="#111827"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 9.5 5.4 6a1.5 1.5 0 0 1 1.32-.8h10.56a1.5 1.5 0 0 1 1.32.8l1.9 3.5"
        stroke="#111827"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 5.2v4.3" stroke="#111827" strokeWidth="1.65" strokeLinecap="round" />
      <path
        d="M9.2 16.8h4.2a2.1 2.1 0 0 0 0-4.2H11"
        stroke="#111827"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.8 15.1 9 16.8l1.8 1.7"
        stroke="#111827"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function IkonaGwarancji({ className = 'h-[22px] w-[22px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.25 4.75 6.3v5.3c0 4.45 3.05 8.35 7.25 9.65 4.2-1.3 7.25-5.2 7.25-9.65V6.3L12 3.25Z"
        fill="#A8F000"
        fillOpacity="0.48"
        stroke="#111827"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="m8.85 12.25 2.15 2.15 4.3-4.5"
        stroke="#111827"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
