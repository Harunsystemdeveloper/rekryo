'use client'

import { useState, useEffect, useRef } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import type { Profile } from '@/types/database'

export interface ConversationPreview {
  id: string
  last_message_at: string | null
  recruiter: { id: string; full_name: string | null; avatar_url: string | null; headline: string | null } | null
  seeker: { id: string; full_name: string | null; avatar_url: string | null; headline: string | null } | null
}

interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  created_at: string
}

export function MessagesClient({
  currentUser,
  conversations: initialConversations,
}: {
  currentUser: Profile
  conversations: ConversationPreview[]
  initialConversationId?: string
}) {
  const [conversations] = useState(initialConversations)
  const [activeConv, setActiveConv] = useState<string | null>(initialConversations[0]?.id ?? null)
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list')
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  const activeConversation = conversations.find(c => c.id === activeConv)
  const otherUser = activeConversation
    ? currentUser.user_type === 'recruiter'
      ? activeConversation.seeker
      : activeConversation.recruiter
    : null

  useEffect(() => {
    if (!activeConv) return

    // Load messages
    supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', activeConv)
      .order('created_at', { ascending: true })
      .then(({ data }) => setMessages(data ?? []))

    // Steg 8: spåra "öppnad" för en ev. kandidat-inbjudan i denna konversation.
    // No-op (tystnad) om det inte är en inbjudan — hanteras server-side.
    if (currentUser.user_type === 'job_seeker') {
      fetch('/api/candidate-invites/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversation_id: activeConv, action: 'opened' }),
      }).catch(() => {})
    }

    // Subscribe to new messages from others (own messages are added optimistically)
    const channel = supabase
      .channel(`messages:${activeConv}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${activeConv}`,
      }, (payload) => {
        const incoming = payload.new as Message
        setMessages(prev => {
          // Avoid duplicates: skip if real ID already exists, or replace optimistic placeholder
          if (prev.some(m => m.id === incoming.id)) return prev
          const withoutOptimistic = prev.filter(m => !(
            m.id.startsWith('tmp-') &&
            m.sender_id === incoming.sender_id &&
            m.content === incoming.content
          ))
          return [...withoutOptimistic, incoming]
        })
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConv])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage() {
    if (!input.trim() || !activeConv) return
    const content = input.trim()
    setInput('')
    setSending(true)

    // Optimistically add message immediately so UI feels instant
    const tmpId = `tmp-${Date.now()}`
    const optimistic: Message = {
      id: tmpId,
      conversation_id: activeConv,
      sender_id: currentUser.id,
      content,
      created_at: new Date().toISOString(),
    }
    setMessages(prev => [...prev, optimistic])

    const { data: inserted, error } = await supabase
      .from('messages')
      .insert({ conversation_id: activeConv, sender_id: currentUser.id, content })
      .select()
      .single()

    if (error) {
      toast.error('Kunde inte skicka meddelandet')
      setMessages(prev => prev.filter(m => m.id !== tmpId))
      setInput(content)
    } else {
      // Replace optimistic placeholder with real message from DB
      setMessages(prev => prev.map(m => m.id === tmpId ? (inserted as Message) : m))
      supabase.from('conversations').update({ last_message_at: new Date().toISOString() }).eq('id', activeConv)

      // Mottagaren får en notis, och ett mejl om hen inte redan har olästa meddelanden här
      fetch('/api/messages/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message_id: (inserted as Message).id }),
      }).catch(() => {})

      // Steg 8: spåra "svarat" om detta är en kandidat som svarar på en inbjudan.
      if (currentUser.user_type === 'job_seeker') {
        fetch('/api/candidate-invites/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversation_id: activeConv, action: 'responded' }),
        }).catch(() => {})
      }
    }
    setSending(false)
  }

  function getInitials(name: string | null) {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? '?'
  }

  function openConversation(convId: string) {
    setActiveConv(convId)
    setMobileView('chat')
  }

  const isRecruiter = currentUser.user_type === 'recruiter'

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Konversationslista: dold på mobil när en chatt är öppen */}
      <div className={`${mobileView === 'chat' ? 'hidden md:flex' : 'flex'} w-full flex-shrink-0 flex-col border-r md:w-72`}>
        <div className="border-b px-4 py-4">
          <h1 className="font-medium">Meddelanden</h1>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {conversations.length === 0 ? (
            <p className="px-2 py-4 text-sm leading-relaxed text-muted-foreground">
              {isRecruiter
                ? 'Inga konversationer än. Du kan starta en med en kandidat som har sökt någon av dina tjänster, eller med någon i talangpoolen.'
                : 'Inga konversationer än. Du kan skriva till rekryteraren från dina ansökningar.'}
            </p>
          ) : (
            conversations.map(conv => {
              const other = isRecruiter ? conv.seeker : conv.recruiter
              const active = activeConv === conv.id
              return (
                <button
                  key={conv.id}
                  onClick={() => openConversation(conv.id)}
                  aria-current={active ? 'true' : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors focus-visible:outline-2 ${
                    active ? 'bg-muted' : 'hover:bg-muted/60'
                  }`}
                >
                  <Avatar className="h-9 w-9 flex-shrink-0">
                    <AvatarImage src={other?.avatar_url ?? ''} />
                    <AvatarFallback className="bg-muted text-xs text-foreground ring-1 ring-border">
                      {getInitials(other?.full_name ?? null)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-medium">{other?.full_name ?? 'Okänd'}</p>
                      {conv.last_message_at && (
                        <span className="flex-shrink-0 text-xs tabular-nums text-muted-foreground">
                          {formatListTime(conv.last_message_at)}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{other?.headline ?? ''}</p>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>

      {/* Chattfönster: dolt på mobil när listan visas */}
      <div className={`${mobileView === 'list' ? 'hidden md:flex' : 'flex'} min-w-0 flex-1 flex-col`}>
        {!activeConv || !otherUser ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <p className="text-sm text-muted-foreground">Välj en konversation i listan</p>
          </div>
        ) : (
          <>
            {/* Rubrik över hela bredden */}
            <div className="flex items-center gap-3 border-b px-4 py-3">
              <button
                className="mr-1 rounded text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 md:hidden"
                onClick={() => setMobileView('list')}
              >
                Tillbaka
              </button>
              <Avatar className="h-9 w-9">
                <AvatarImage src={otherUser.avatar_url ?? ''} />
                <AvatarFallback className="bg-muted text-xs text-foreground ring-1 ring-border">
                  {getInitials(otherUser.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{otherUser.full_name}</p>
                <p className="truncate text-xs text-muted-foreground">{otherUser.headline}</p>
              </div>
            </div>

            {/* Meddelanden i en centrerad läskolumn */}
            <div className="flex-1 overflow-y-auto">
              <div className="mx-auto w-full max-w-[720px] px-4 py-6">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">Inga meddelanden än</p>
                ) : (
                  <ol className="space-y-3">
                    {messages.map((msg, i) => {
                      const isOwn = msg.sender_id === currentUser.id
                      const day = dayKey(msg.created_at)
                      const newDay = i === 0 || dayKey(messages[i - 1].created_at) !== day
                      return (
                        <li key={msg.id}>
                          {newDay && (
                            <div className="flex items-center gap-3 pb-3 pt-2 first:pt-0" role="separator" aria-label={formatDay(msg.created_at)}>
                              <span className="h-px flex-1 bg-border" />
                              <span className="text-xs text-muted-foreground">{formatDay(msg.created_at)}</span>
                              <span className="h-px flex-1 bg-border" />
                            </div>
                          )}
                          <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm ${
                              isOwn ? 'bg-primary text-primary-foreground' : 'bg-muted'
                            }`}>
                              <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                              <p className={`mt-1 text-xs tabular-nums ${isOwn ? 'text-primary-foreground/75' : 'text-muted-foreground'}`}>
                                {new Date(msg.created_at).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ol>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Skrivfält i samma kolumn */}
            <div className="border-t">
              <div className="mx-auto flex w-full max-w-[720px] gap-2 px-4 py-4">
                <Input
                  placeholder="Skriv ett meddelande"
                  aria-label="Meddelande"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
                  className="h-10 flex-1"
                />
                <Button onClick={sendMessage} disabled={sending || !input.trim()} className="h-10 px-4">
                  Skicka
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// Lokalt datum som jämförelsenyckel, så att dagsavdelaren följer användarens tidszon
function dayKey(iso: string) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

function daysAgo(iso: string) {
  const d = new Date(iso)
  const today = new Date()
  const a = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  const b = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((b - a) / 86_400_000)
}

// Dagsavdelare: "Idag", "Igår", "5 december" (med år om det inte är i år)
function formatDay(iso: string) {
  const diff = daysAgo(iso)
  if (diff === 0) return 'Idag'
  if (diff === 1) return 'Igår'
  const d = new Date(iso)
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString('sv-SE', sameYear ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' })
}

// Senaste aktivitet i listan: "10:02", "igår", "3 dec"
function formatListTime(iso: string) {
  const diff = daysAgo(iso)
  const d = new Date(iso)
  if (diff === 0) return d.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })
  if (diff === 1) return 'igår'
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString('sv-SE', sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '')
}
