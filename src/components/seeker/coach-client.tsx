'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Profile } from '@/types/database'
import type { JobCard } from '@/lib/job-search'
import { ChatJobCards, describeJobsForHistory } from '@/components/seeker/chat-job-card'
import { ChatPreferencesCard } from '@/components/seeker/chat-preferences-card'
import { ChatAlertCard, type AlertProposal } from '@/components/seeker/chat-alert-card'
import type { PreferenceFields } from '@/lib/preferences'

interface Message {
  role: 'user' | 'assistant'
  content: string
  /** Jobbkort som coachen hittade i det här svaret */
  jobs?: JobCard[]
  /** Preferenser som coachen sparade i det här svaret */
  preferences?: PreferenceFields
  /** Förslag på jobbevakning som kandidaten kan bekräfta */
  alertProposal?: AlertProposal
}

const STORAGE_KEY_PREFIX = 'rekryo:coach:'

const GREETING = (name: string) =>
  `Hej ${name}. Jag ser din profil, dina ansökningar och de aktiva jobben, så råden utgår från din situation. Kontrollera gärna det som är viktigt för dig.`

const SUGGESTED: { title: string; prompt: string; desc?: string }[] = [
  { title: 'Hitta jobb som passar mig', prompt: 'Hitta jobb som passar min profil' },
  { title: 'Gå igenom mitt CV', prompt: 'Analysera mitt CV och ge förbättringstips' },
  {
    title: 'Gör mitt CV ATS-anpassat',
    desc: 'Anpassa CV:t så att det lättare hittas i rekryteringssystem',
    prompt: 'Gör mitt CV ATS-anpassat. Gå igenom CV:t och föreslå konkreta ändringar så att rekryteringssystem lättare kan läsa och hitta det.',
  },
  { title: 'Vilket jobb passar mig bäst?', prompt: 'Vilket jobb passar mig bäst just nu, och vad saknar jag för att höja mitt matchningspoäng?' },
  { title: 'Skriv ett personligt brev', prompt: 'Hjälp mig skriva ett personligt brev' },
  { title: 'Förbered mig för en intervju', prompt: 'Hur förbereder jag mig för en intervju?' },
]

// Saklig bakgrund till ATS-funktionen. Siffrorna är kontrollerade mot källorna 2026-12-15:
// Jobscan: 99,7 % av 384 tillfrågade rekryterare använder filter; kompetenser 76,4 %,
// utbildning 59,7 %, jobbtitlar 55,3 %. HBS/Accenture: 88 % av arbetsgivarna (USA,
// Storbritannien, Tyskland) anser att kvalificerade högkompetenta kandidater sorteras bort.
function AtsInfo() {
  return (
    <details className="group mt-6 rounded-lg border border-border px-4 py-3 text-sm">
      <summary className="cursor-pointer list-none font-medium marker:hidden focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between gap-3">
          Vad är ATS?
          <span className="text-muted-foreground transition-transform group-open:rotate-45" aria-hidden>+</span>
        </span>
      </summary>
      <div className="mt-3 space-y-3 leading-relaxed text-muted-foreground">
        <p>
          Många företag använder system (ATS, applicant tracking system) för att hantera ansökningar.
          Systemen läser CV:n och gör dem sökbara för rekryteraren.
        </p>
        <p>
          I en enkät från Jobscan (2025) med 384 rekryterare uppgav nästan alla att de använder
          filter i systemen, oftast på kompetenser, utbildning och jobbtitlar. I en rapport från
          Harvard Business School och Accenture anser 88 procent av de tillfrågade arbetsgivarna
          att kvalificerade kandidater sorteras bort för att de inte matchar de exakta kriterierna
          i jobbannonsen.
        </p>
        <p>
          Det betyder inte att CV:t kastas automatiskt, men att det riskerar att inte dyka upp när
          rekryteraren söker. En tydlig struktur och rätt ord ökar chansen att CV:t hittas.
        </p>
        <div>
          <p className="font-medium text-foreground">Källor</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>
              <a href="https://www.jobscan.co/state-of-the-job-search" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
                Jobscan, State of the Job Search 2025
              </a>{' '}
              (Jobscan säljer verktyg för ATS-anpassning)
            </li>
            <li>
              <a href="https://www.hbs.edu/managing-the-future-of-work/research/Pages/hidden-workers-untapped-talent.aspx" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
                Harvard Business School och Accenture, Hidden Workers: Untapped Talent (2021)
              </a>
            </li>
          </ul>
        </div>
      </div>
    </details>
  )
}

// Startvy innan första frågan: en rubrik och fyra förslag som en lista
function WelcomeView({ firstName, disabled, onPick }: { firstName: string; disabled: boolean; onPick: (prompt: string) => void }) {
  return (
    <div className="flex h-full flex-col justify-center py-10">
      <h2 className="text-2xl font-medium tracking-[-0.02em]">Vad vill du ha hjälp med, {firstName}?</h2>
      <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
        Coachen ser din profil, dina ansökningar och de aktiva jobben, så råden utgår från din situation.
      </p>
      <ul className="mt-8 divide-y border-y">
        {SUGGESTED.map(s => (
          <li key={s.title}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(s.prompt)}
              className="w-full py-3.5 text-left hover:bg-muted/50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <span className="block text-sm font-medium">{s.title}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{s.desc ?? s.prompt}</span>
            </button>
          </li>
        ))}
      </ul>
      <AtsInfo />
    </div>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
      className="rounded text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2"
    >
      {copied ? 'Kopierat' : 'Kopiera svaret'}
    </button>
  )
}

// Coachens svar visas som text i full bredd, dina egna frågor som en lugn yta till höger
function MessageBubble({ msg, onAlertCreated }: { msg: Message; onAlertCreated: () => void }) {
  if (msg.role === 'assistant' && !msg.content && !msg.jobs?.length && !msg.preferences && !msg.alertProposal) return null
  if (msg.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-xl bg-muted px-4 py-2.5 text-[15px] leading-relaxed">
          <span className="sr-only">Du: </span>
          {msg.content}
        </div>
      </div>
    )
  }

  return (
    <div>
      <p className="mb-1 text-xs text-muted-foreground">Karriärcoach</p>
      {msg.content && (
        <div className="prose-coach text-[15px] leading-relaxed">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
        </div>
      )}
      {msg.preferences && <ChatPreferencesCard preferences={msg.preferences} />}
      {msg.jobs && msg.jobs.length > 0 && <ChatJobCards jobs={msg.jobs} />}
      {msg.alertProposal && <ChatAlertCard proposal={msg.alertProposal} onCreated={onAlertCreated} />}
      {msg.content && <div className="mt-2"><CopyButton text={msg.content} /></div>}
    </div>
  )
}

function ToolStatus({ labels }: { labels: string[] }) {
  if (labels.length === 0) return null
  return (
    <div className="space-y-1" aria-live="polite">
      {labels.map((label, i) => (
        <p key={i} className="text-sm text-muted-foreground">{label}…</p>
      ))}
    </div>
  )
}

function TypingIndicator() {
  return (
    <p className="text-sm text-muted-foreground" role="status">Coachen skriver…</p>
  )
}

export function CoachClient({ profile }: { profile: Profile }) {
  const storageKey = `${STORAGE_KEY_PREFIX}${profile.id}`
  const firstName = profile.full_name?.split(' ')[0] ?? 'där'

  const [messages, setMessages] = useState<Message[]>([{ role: 'assistant', content: GREETING(firstName) }])
  const [restored, setRestored] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [activeTools, setActiveTools] = useState<string[]>([])
  // Sant mellan att verktygen är klara och att nästa text kommer, när modellen läser resultatet
  const [working, setWorking] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  // Följ med nedåt bara om användaren redan är längst ner, så att det går att scrolla upp
  // och läsa medan svaret strömmar
  const stickToBottom = useRef(true)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Restore a saved conversation once, on mount — keeps the chat alive across page refreshes
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) {
        const parsed: Message[] = JSON.parse(saved)
        // localStorage finns bara i webbläsaren, så sparad konversation kan först läsas
        // efter monteringen. Att läsa den vid första renderingen ger hydreringsfel.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (Array.isArray(parsed) && parsed.length > 0) setMessages(parsed)
      }
    } catch {
      // corrupted or inaccessible storage — start fresh silently
    }
    setRestored(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!restored) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages))
    } catch {
      // storage full or blocked — conversation just won't persist
    }
  }, [messages, restored, storageKey])

  // Scrolla bara meddelandelistan. scrollIntoView scrollade även hela fönstret, så sidan
  // hoppade ner förbi chatten vid varje nytt ord.
  useEffect(() => {
    const el = scrollRef.current
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight
  }, [messages, loading, activeTools, working])

  function handleScroll() {
    const el = scrollRef.current
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
  }

  async function sendMessage(text?: string) {
    const content = (text ?? input).trim()
    if (!content || loading || streaming) return

    setInput('')
    const userMessage: Message = { role: 'user', content }
    const newMessages = [...messages, userMessage]
    setMessages(newMessages)
    setLoading(true)
    setActiveTools([])
    stickToBottom.current = true

    // Tomma svar (från ett avbrutet anrop) skulle få API:t att avvisa hela historiken
    const apiMessages = newMessages
      .slice(1)
      .map(m => ({
        role: m.role,
        content: [m.content.trim(), m.jobs?.length ? describeJobsForHistory(m.jobs) : ''].filter(Boolean).join('\n\n').slice(0, 8000),
      }))
      .filter(m => m.content)

    try {
      const res = await fetch('/api/ai/career-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Något gick fel' }))
        toast.error(err.error ?? 'Något gick fel')
        setLoading(false)
        return
      }

      setLoading(false)
      setStreaming(true)
      setMessages(prev => [...prev, { role: 'assistant', content: '' }])

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })

          const events = buffer.split('\n\n')
          buffer = events.pop() ?? ''

          for (const raw of events) {
            const line = raw.trim()
            if (!line.startsWith('data:')) continue
            let evt: { type: string; delta?: string; tool?: string; label?: string; message?: string; jobs?: JobCard[]; preferences?: PreferenceFields; proposal?: AlertProposal }
            try {
              evt = JSON.parse(line.slice(5).trim())
            } catch {
              continue
            }

            if (evt.type === 'text' && evt.delta) {
              setWorking(false)
              setMessages(prev => {
                const updated = [...prev]
                const last = updated[updated.length - 1]
                if (last?.role === 'assistant') {
                  updated[updated.length - 1] = { ...last, content: last.content + evt.delta }
                }
                return updated
              })
            } else if (evt.type === 'jobs' && Array.isArray(evt.jobs)) {
              const jobs = evt.jobs
              setMessages(prev => {
                const updated = [...prev]
                const last = updated[updated.length - 1]
                if (last?.role === 'assistant') {
                  updated[updated.length - 1] = { ...last, jobs: [...(last.jobs ?? []), ...jobs] }
                }
                return updated
              })
            } else if (evt.type === 'preferences' && evt.preferences) {
              const preferences = evt.preferences
              setMessages(prev => {
                const updated = [...prev]
                const last = updated[updated.length - 1]
                if (last?.role === 'assistant') updated[updated.length - 1] = { ...last, preferences }
                return updated
              })
            } else if (evt.type === 'alert_proposal' && evt.proposal) {
              const proposal = evt.proposal
              setMessages(prev => {
                const updated = [...prev]
                const last = updated[updated.length - 1]
                if (last?.role === 'assistant') updated[updated.length - 1] = { ...last, alertProposal: proposal }
                return updated
              })
            } else if (evt.type === 'tool_start' && evt.label) {
              setActiveTools(prev => [...prev, evt.label!])
            } else if (evt.type === 'tool_end') {
              setActiveTools(prev => prev.slice(0, -1))
              setWorking(true)
            } else if (evt.type === 'error') {
              toast.error(evt.message ?? 'Något gick fel')
            }
          }
        }
      }
      finishStream()
    } catch {
      toast.error('Kunde inte nå karriärcoachen. Kontrollera din anslutning.')
      setLoading(false)
      finishStream()
    }
  }

  // Ett svar som avbröts innan någon text kom ska inte ligga kvar som en tom bubbla
  function finishStream() {
    setStreaming(false)
    setActiveTools([])
    setWorking(false)
    setMessages(prev => {
      const last = prev[prev.length - 1]
      return last?.role === 'assistant' && !last.content.trim() && !last.jobs?.length && !last.preferences && !last.alertProposal ? prev.slice(0, -1) : prev
    })
  }

  // Textfältet växer med innehållet upp till en gräns, som i moderna chattar
  function autoResize(el: HTMLTextAreaElement) {
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }

  useEffect(() => {
    if (!input && textareaRef.current) textareaRef.current.style.height = 'auto'
  }, [input])

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  function reset() {
    const fresh: Message[] = [{ role: 'assistant', content: GREETING(firstName) }]
    setMessages(fresh)
    try {
      localStorage.setItem(storageKey, JSON.stringify(fresh))
    } catch {
      // ignore
    }
  }

  const isTyping = loading || (streaming && activeTools.length === 0 && (working || messages[messages.length - 1]?.content === ''))

  return (
    <div className="mx-auto flex h-[calc(100dvh-8rem)] max-w-3xl flex-col">

      {/* Rubrik: vad coachen har tillgång till och en knapp för ny konversation */}
      <div className="flex flex-shrink-0 items-end justify-between gap-4 border-b pb-4">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] font-medium tracking-[-0.02em]">Karriärcoach</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            En AI-assistent som ser din profil, dina ansökningar och aktiva jobb. Konversationen sparas bara i din webbläsare.
          </p>
        </div>
        {messages.length > 1 && (
          <Button variant="outline" size="sm" onClick={reset}>Ny konversation</Button>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 space-y-7 overflow-y-auto overscroll-contain py-8">
        {messages.length <= 1 ? (
          <WelcomeView firstName={firstName} disabled={loading || streaming} onPick={sendMessage} />
        ) : messages.map((msg, i) => (
          <MessageBubble
            key={i}
            msg={msg}
            onAlertCreated={() => setMessages(prev => prev.map((m, j) => j === i && m.alertProposal ? { ...m, alertProposal: { ...m.alertProposal, status: 'created' } } : m))}
          />
        ))}
        {streaming && <ToolStatus labels={activeTools} />}
        {isTyping && <TypingIndicator />}
      </div>

      {/* Inmatning: kort med textfält som växer och skickknappen inuti */}
      <div className="flex-shrink-0 pb-1 pt-2">
        <div className="rounded-xl border bg-card transition-colors focus-within:border-foreground/30">
          <label htmlFor="coach-input" className="sr-only">Skriv din fråga till karriärcoachen</label>
          <textarea
            id="coach-input"
            ref={textareaRef}
            placeholder="Fråga om ditt CV, jobb eller intervjuer"
            value={input}
            onChange={e => { setInput(e.target.value); autoResize(e.target) }}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={loading || streaming}
            className="block max-h-[200px] w-full resize-none bg-transparent px-4 pb-2 pt-3.5 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground disabled:opacity-60"
          />
          <div className="flex items-center justify-between gap-3 px-3 pb-3">
            <span className="pl-1 text-xs text-muted-foreground">Enter skickar, Shift+Enter ger ny rad</span>
            <Button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading || streaming}
              size="sm"
            >
              {(loading || streaming) && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
              Skicka
            </Button>
          </div>
        </div>
        <p className="pt-2 text-center text-xs text-muted-foreground">
          AI kan göra misstag. Kontrollera viktiga uppgifter innan du använder dem.
        </p>
      </div>
    </div>
  )
}
