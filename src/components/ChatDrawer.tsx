import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, MessageCircle, Send, X } from 'lucide-react';
import type { ChatMessage, PublicPlayer } from '../types/uno';

interface ChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  players: PublicPlayer[];
  myPlayerId: string | null;
  messages: ChatMessage[];
  onSendMessage: (text: string, targetId?: string | null) => void;
}

const QUICK_CHATS = [
  'Nice move! 👏',
  'UNO bol bhai 😂',
  'No Mercy! 🔥',
  'Wait bro 😅',
  'GG! 🏆',
];

const CHAT_SCROLL_STYLE = {
  WebkitOverflowScrolling: 'touch',
  transform: 'translateZ(0)',
  willChange: 'scroll-position',
} as React.CSSProperties;

export const ChatDrawer: React.FC<ChatDrawerProps> = React.memo(({
  isOpen,
  onClose,
  players,
  myPlayerId,
  messages,
  onSendMessage,
}) => {
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const streamRef = useRef<HTMLDivElement | null>(null);

  const otherPlayers = players.filter((p) => p.id !== myPlayerId);
  const selectedTarget =
    selectedTargetId ? otherPlayers.find((p) => p.id === selectedTargetId) || null : null;

  useEffect(() => {
    if (selectedTargetId && !otherPlayers.some((p) => p.id === selectedTargetId)) {
      setSelectedTargetId(null);
    }
  }, [otherPlayers, selectedTargetId]);

  useEffect(() => {
    if (!isOpen) return;
    const el = streamRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [isOpen, messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    onSendMessage(clean, selectedTarget?.id ?? null);
    setDraft('');
  };

  const handleQuickChip = (text: string) => {
    onSendMessage(text, selectedTarget?.id ?? null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end pointer-events-none">
          {/* Lightweight tap-to-close backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 pointer-events-auto"
            aria-hidden="true"
          />

          {/* Slide-up Bottom Chat Drawer */}
          <motion.section
            initial={{ y: '100%', opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', stiffness: 400, damping: 36 }}
            aria-label="In-game chat"
            className="relative z-10 w-full max-w-2xl mx-auto max-h-[52dvh] flex flex-col bg-[#16080C] border-t border-x border-red-500/30 rounded-t-3xl shadow-[0_-14px_40px_rgba(0,0,0,0.85)] pointer-events-auto pb-[max(0.65rem,env(safe-area-inset-bottom))]"
          >
            {/* Header + Top Recipient Selector Bar */}
            <div className="px-3.5 pt-3 pb-2.5 border-b border-red-500/20 space-y-2 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#FBBF24]" />
                  <h3 className="font-display font-bold text-sm text-white">
                    Table Chat
                  </h3>
                  <span className="text-[11px] text-rose-200/60">
                    {selectedTarget ? `Private • ${selectedTarget.name}` : 'Everyone'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[34px] min-w-[34px] rounded-xl bg-[#200A10] hover:bg-[#2A0E15] border border-red-500/30 text-rose-200 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Close chat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Recipient Selector Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <span className="text-[11px] font-semibold text-rose-200/65 shrink-0 pr-0.5">
                  Send to:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTargetId(null)}
                  className={`min-h-[30px] px-2.5 rounded-full text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                    !selectedTarget
                      ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm shadow-red-600/40'
                      : 'bg-[#200A10] border border-red-500/25 text-rose-200/75 hover:text-white'
                  }`}
                >
                  Everyone
                </button>
                {otherPlayers.map((p) => {
                  const isSelected = selectedTarget?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedTargetId(p.id)}
                      className={`min-h-[30px] px-2.5 rounded-full text-xs font-semibold shrink-0 flex items-center gap-1 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500/25 border border-amber-400/70 text-[#FBBF24] shadow-sm shadow-amber-500/20'
                          : 'bg-[#200A10] border border-red-500/25 text-rose-200/75 hover:text-white'
                      }`}
                    >
                      {isSelected && <Lock className="w-3 h-3 text-[#FBBF24] shrink-0" />}
                      <span className="truncate max-w-[100px]">{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Unified Chronological Message Stream (last 60 messages) */}
            <div
              ref={streamRef}
              style={CHAT_SCROLL_STYLE}
              className="flex-1 min-h-[110px] overflow-y-auto overscroll-contain px-3.5 py-2.5 space-y-2"
            >
              {messages.length === 0 ? (
                <div className="h-full min-h-[96px] flex items-center justify-center text-center text-xs text-rose-200/50 px-4">
                  No messages yet. Say hi to everyone or tap a player above for a private 1-on-1 whisper!
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderId === myPlayerId;
                  const isPrivate = msg.type === 'CHAT_PRIVATE';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-xs leading-relaxed border ${
                          isPrivate
                            ? 'bg-amber-950/55 border-amber-400/45 text-amber-100'
                            : isMine
                              ? 'bg-red-600/30 border-red-500/40 text-white'
                              : 'bg-[#200A10]/90 border-red-500/20 text-rose-100'
                        }`}
                      >
                        {isPrivate ? (
                          <div className="flex items-center gap-1 text-[10px] font-bold text-[#FBBF24] mb-0.5">
                            <Lock className="w-2.5 h-2.5 shrink-0" />
                            <span>
                              {isMine
                                ? `Private to ${msg.targetName}:`
                                : `Private from ${msg.senderName}:`}
                            </span>
                          </div>
                        ) : (
                          <span className="font-bold text-[11px] text-rose-300 mr-1.5">
                            {isMine ? 'You:' : `${msg.senderName}:`}
                          </span>
                        )}
                        <span className="break-words">{msg.text}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* 1-Tap Chess-Style Quick Chat Chips + Input */}
            <div className="px-3.5 pt-2 border-t border-red-500/20 space-y-2 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {QUICK_CHATS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleQuickChip(chip)}
                    className="min-h-[30px] px-2.5 rounded-full bg-[#200A10] hover:bg-[#2C0E16] border border-red-500/30 text-[11px] font-semibold text-rose-100 whitespace-nowrap shrink-0 active:scale-95 transition-transform cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={200}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    selectedTarget
                      ? `Private whisper to ${selectedTarget.name}...`
                      : 'Message everyone...'
                  }
                  aria-label={
                    selectedTarget
                      ? `Private whisper to ${selectedTarget.name}`
                      : 'Message everyone'
                  }
                  className="flex-1 min-w-0 min-h-[40px] px-3.5 rounded-xl bg-[#0E0306] border border-red-500/30 text-white placeholder-rose-300/45 text-xs focus:outline-none focus:border-red-500"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="min-h-[40px] min-w-[44px] px-3.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:opacity-45 text-white flex items-center justify-center shadow-md shadow-red-600/30 active:scale-95 transition-all cursor-pointer disabled:cursor-default shrink-0"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
});
ChatDrawer.displayName = 'ChatDrawer';
