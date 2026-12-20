import Link from 'next/link'

/** The main pages, always in this order. */
const MODES = [
  { href: '/', label: '501' },
  { href: '/cricket', label: 'Cricket' },
  { href: '/games', label: 'Games' },
  { href: '/worlds', label: 'Worlds' },
] as const

export type Mode = (typeof MODES)[number]['label']

/**
 * The same links, in the same order, on every main page. In the setup
 * headers the current page is the big title; in a slim bar (`compact`) all
 * of them are small and the current one is marked.
 */
export function ModeNav({ current, compact = false }: { current: Mode; compact?: boolean }) {
  if (compact) {
    return (
      <nav className="flex items-center gap-1">
        {MODES.map((m) =>
          m.label === current ? (
            <span key={m.href} aria-current="page" className="bg-ink px-2.5 py-1 font-cond text-[14px] font-bold tracking-label uppercase text-bg">
              {m.label}
            </span>
          ) : (
            <Link key={m.href} href={m.href} className="px-2.5 py-1 font-cond text-[14px] font-semibold tracking-label uppercase text-[#c9ced6] hover:text-ink active:text-ink transition-colors">
              {m.label}
            </Link>
          )
        )}
      </nav>
    )
  }

  return (
    <nav className="flex flex-wrap items-end gap-x-3 gap-y-1">
      {MODES.map((m) =>
        m.label === current ? (
          <h1 key={m.href} aria-current="page" className="font-num text-[clamp(2.5rem,8vw,4rem)] leading-[0.9] tracking-[0.01em]">
            {m.label}
          </h1>
        ) : (
          <Link
            key={m.href}
            href={m.href}
            className="font-cond text-[15px] font-semibold tracking-label uppercase text-[#c9ced6] hover:text-ink active:text-ink transition-colors pb-1.5"
          >
            {m.label}
          </Link>
        )
      )}
    </nav>
  )
}
