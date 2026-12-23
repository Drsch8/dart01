import Link from 'next/link'
import { SETUPS } from '@/lib/setups/catalog'

export const metadata = { title: 'Setups · Darts' }

/** Five alternative scoring screens. Each runs a demo match on the real engine; nothing is saved. */
export default function SetupsPage() {
  return (
    <main className="min-h-dvh bg-bg text-ink font-sans">
      <header className="border-b border-rule px-5 md:px-10 py-5 flex items-center justify-between">
        <Link href="/" className="font-num text-2xl">DARTS</Link>
        <Link href="/" className="font-cond text-sm tracking-label uppercase text-ink-light hover:text-ink">← Scorer</Link>
      </header>
      <div className="max-w-[1100px] mx-auto px-5 md:px-10 py-10">
        <div className="font-cond text-sm tracking-label uppercase text-ink-light">Setups</div>
        <h1 className="font-num text-5xl md:text-6xl mt-1">Five ways to keep score</h1>
        <p className="text-ink-light mt-3 max-w-[620px] leading-relaxed">
          Same rules, same engine, different screens. Each setup opens with a match in progress (Anna v Ben, leg 3) so you can try it straight away.
          Type scores with the pad or your keyboard. Nothing is saved to your stats.
        </p>
        <ul className="grid md:grid-cols-2 gap-4 mt-8">
          {SETUPS.map((s, i) => (
            <li key={s.id} className="border border-rule bg-paper flex flex-col">
              <div className="px-5 py-6" style={{ background: s.bg, color: s.fg }}>
                <div className="text-[11px] tracking-[0.2em] uppercase opacity-60">Setup {i + 1}</div>
                <div className="flex items-end justify-between gap-3">
                  <h2 className="font-num text-4xl mt-1">{s.name}</h2>
                  <span className="h-2 w-10 mb-2" style={{ background: s.accent }} />
                </div>
                <p className="text-sm opacity-75 mt-1">{s.tagline}</p>
              </div>
              <div className="p-5 flex flex-col gap-3 flex-1">
                <p className="text-ink-light leading-relaxed text-[15px]">{s.idea}</p>
                <p className="text-sm"><span className="text-ink-faint">Best for:</span> {s.good}</p>
                <Link href={`/setups/${s.id}`} className="mt-auto self-start bg-ink text-bg font-cond font-bold uppercase tracking-label px-5 py-2.5">Open</Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
