import { useEffect, useState } from 'react'
import type { Item } from '../types'
import { api, useData } from '../data/store'
import { fmtDateTime, unreadMessages } from '../lib/format'
import { useAction } from './ui'

/** Conversation about one item between the supplier and Koreman. */
export function Messages({ item }: { item: Item }) {
  const { me, userName } = useData()
  const { busy, run } = useAction()
  const [text, setText] = useState('')
  const list = item.messages ?? []
  const unread = unreadMessages(item, me)
  const admin = me?.role === 'admin'
  const mine = (by: string) => (admin ? by.startsWith('k') : by === me?.id || by.startsWith('a'))

  // opening the item marks the other side's messages as read
  useEffect(() => {
    if (unread > 0) api.readMessages(item.id).catch(() => {})
  }, [item.id, unread])

  return (
    <div className="chat">
      {list.length === 0 ? (
        <p className="muted small">{admin ? 'No messages yet. Ask the supplier something about this item.' : 'No messages yet. Ask Koreman here if something about this item is not clear (colour, size, design).'}</p>
      ) : (
        <ul className="chat-list">
          {list.map((m) => (
            <li key={m.id} className={mine(m.by) ? 'chat-me' : 'chat-them'}>
              <div className="chat-bubble">{m.text}</div>
              <div className="chat-meta">
                {userName(m.by)} · {fmtDateTime(m.at)}
                {mine(m.by) && m.read ? ' · ✓ read' : ''}
              </div>
            </li>
          ))}
        </ul>
      )}
      <form
        className="chat-form"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!text.trim()) return
          const ok = await run(() => api.sendMessage(item.id, text))
          if (ok !== undefined) setText('')
        }}
      >
        <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={admin ? 'Message to the supplier…' : 'Message to Koreman…'} />
        <button className="btn primary" disabled={busy || !text.trim()}>
          Send
        </button>
      </form>
    </div>
  )
}
