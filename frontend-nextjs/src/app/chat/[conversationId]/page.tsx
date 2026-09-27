'use client';

import { use } from 'react';
import { useMessages } from '@/hooks/useMessages';

interface PageProps {
  params: Promise<{
    conversationId: string;
  }>;
}

export default function ConversationPage({ params }: PageProps) {
  const { conversationId } = use(params);
  const { messages, handleTyping } = useMessages(conversationId);

  return (
    <div className="h-full w-full flex flex-col justify-between bg-zinc-950/40">
      {/* Top Header */}
      <header className="p-4 border-b border-white/10 glass-panel flex items-center justify-between">
        <span className="font-bold text-sm text-zinc-300">Conversation ID: {conversationId}</span>
      </header>

      {/* Messages Feed Placeholder */}
      <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-2">
        {messages.length === 0 ? (
          <div className="text-center text-zinc-500 text-sm mt-8">No messages in this chat yet.</div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`max-w-[70%] p-3 rounded-xl text-sm ${
                msg.senderId === 'me'
                  ? 'bg-[var(--color-accent)] text-white self-end'
                  : 'bg-white/10 text-zinc-200 self-start'
              }`}
            >
              {msg.text}
            </div>
          ))
        )}
      </div>

      {/* Input Composer Placeholder */}
      <footer className="p-4 border-t border-white/10 glass-panel flex gap-2">
        <input
          type="text"
          placeholder="Type a message..."
          onChange={handleTyping}
          className="flex-1 bg-white/5 border border-white/10 text-white rounded-lg px-4 py-2 focus:outline-none focus:border-[var(--color-accent)] text-sm"
        />
        <button className="bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/80 text-white px-4 py-2 rounded-lg font-medium text-sm">
          Send
        </button>
      </footer>
    </div>
  );
}
