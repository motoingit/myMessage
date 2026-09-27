'use client';

export default function ChatPage() {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center text-center p-8 bg-zinc-950/40">
      <div className="max-w-md p-6 glass-panel rounded-2xl flex flex-col items-center gap-4">
        <div className="h-16 w-16 rounded-full bg-[var(--color-accent)]/10 text-[var(--color-accent)] flex items-center justify-center text-3xl">
          💬
        </div>
        <h2 className="text-display text-2xl font-bold text-white tracking-tight">
          Select a Conversation
        </h2>
        <p className="text-zinc-400 text-sm leading-relaxed">
          Choose a chat from the sidebar or start a new conversation to start sending real-time messages with sound alerts and wallpaper presets.
        </p>
      </div>
    </div>
  );
}
