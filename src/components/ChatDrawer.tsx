import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lock, MessageCircle, Mic, Send, X } from 'lucide-react';
import type { ChatMessage, PublicPlayer } from '../types/uno';

interface ChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  players: PublicPlayer[];
  myPlayerId: string | null;
  messages: ChatMessage[];
  onSendMessage: (text: string, targetId?: string | null) => void;
}

interface SpeechRecognitionResultAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultAlternativeLike;
}

interface SpeechRecognitionEventLike {
  readonly results: {
    readonly length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  readonly error?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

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

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export const ChatDrawer: React.FC<ChatDrawerProps> = React.memo(({
  isOpen,
  onClose,
  players,
  myPlayerId,
  messages,
  onSendMessage,
}) => {
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const [isListening, setIsListening] = useState(false);

  const streamRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextRef = useRef<string>('');
  const messageTextRef = useRef<string>('');
  messageTextRef.current = messageText;

  const speechSupported = useMemo(() => getSpeechRecognitionCtor() !== null, []);

  const otherPlayers = players.filter((p) => p.id !== myPlayerId);
  const selectedTarget =
    selectedTargetId ? otherPlayers.find((p) => p.id === selectedTargetId) || null : null;

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec) {
      recognitionRef.current = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    if (selectedTargetId && !otherPlayers.some((p) => p.id === selectedTargetId)) {
      setSelectedTargetId(null);
    }
  }, [otherPlayers, selectedTargetId]);

  useEffect(() => {
    if (!isOpen) {
      stopListening();
      return;
    }
    const el = streamRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [isOpen, messages.length, stopListening]);

  useEffect(() => {
    return () => {
      const rec = recognitionRef.current;
      if (rec) {
        recognitionRef.current = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        try {
          if (rec.abort) {
            rec.abort();
          } else {
            rec.stop();
          }
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const handleToggleMic = useCallback(() => {
    if (isListening || recognitionRef.current) {
      stopListening();
      return;
    }

    const SpeechRecognition = getSpeechRecognitionCtor();
    if (!SpeechRecognition) return;

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;

      baseTextRef.current = messageTextRef.current.trim();

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i += 1) {
          transcript += event.results[i][0]?.transcript || '';
        }
        const cleanTranscript = transcript.trim();
        const baseText = baseTextRef.current;
        const combined = baseText
          ? cleanTranscript
            ? `${baseText} ${cleanTranscript}`
            : baseText
          : cleanTranscript;
        setMessageText(combined.slice(0, 200));
      };

      recognition.onerror = (event) => {
        const errCode = event?.error;
        if (errCode !== 'aborted' && errCode !== 'no-speech') {
          // Non-fatal mic permission or audio capture error; reset silently
        }
        recognitionRef.current = null;
        setIsListening(false);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
    }
  }, [isListening, stopListening]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      stopListening();
      const clean = messageText.trim();
      if (!clean) return;
      onSendMessage(clean, selectedTarget?.id ?? null);
      setMessageText('');
      baseTextRef.current = '';
    },
    [messageText, onSendMessage, selectedTarget?.id, stopListening]
  );

  const handleQuickChip = useCallback(
    (text: string) => {
      onSendMessage(text, selectedTarget?.id ?? null);
    },
    [onSendMessage, selectedTarget?.id]
  );

  return (
    <div
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-40 flex flex-col justify-end ${
        isOpen ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Solid-tint tap-to-close backdrop (zero backdrop-blur) */}
      <div
        onClick={isOpen ? onClose : undefined}
        className={`absolute inset-0 bg-black/55 transition-opacity duration-150 ease-out ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      />

      {/* GPU-Accelerated Slide-Up Bottom Chat Drawer (translate3d only, zero blur) */}
      <section
        aria-label="In-game chat"
        style={{
          transform: isOpen ? 'translate3d(0, 0, 0)' : 'translate3d(0, 100%, 0)',
          willChange: 'transform',
        }}
        className="relative z-10 w-full max-w-2xl mx-auto max-h-[52dvh] flex flex-col bg-gradient-to-b from-[#210A11] to-[#110408] border-t-2 border-x border-red-500/45 ring-1 ring-inset ring-amber-400/15 rounded-t-3xl shadow-[0_-10px_28px_rgba(0,0,0,0.85)] transition-transform duration-150 ease-out pointer-events-auto pb-[max(0.65rem,env(safe-area-inset-bottom))]"
      >
        {/* Header + Top Recipient Selector Bar */}
        <div className="px-3.5 pt-3 pb-2.5 border-b border-red-500/25 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-[#FBBF24]" />
              <h3 className="font-display font-bold text-sm text-white">
                Table Chat
              </h3>
              <span className="text-[11px] text-rose-200/70">
                {selectedTarget ? `Private • ${selectedTarget.name}` : 'Everyone'}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              tabIndex={isOpen ? 0 : -1}
              className="min-h-[34px] min-w-[34px] rounded-xl bg-[#2B0D16] hover:bg-[#38111D] border border-red-500/35 text-rose-200 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Recipient Selector Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <span className="text-[11px] font-semibold text-rose-200/70 shrink-0 pr-0.5">
              Send to:
            </span>
            <button
              type="button"
              onClick={() => setSelectedTargetId(null)}
              tabIndex={isOpen ? 0 : -1}
              className={`min-h-[30px] px-2.5 rounded-full text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                !selectedTarget
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm shadow-red-600/40'
                  : 'bg-[#280C14] border border-red-500/30 text-rose-200/80 hover:text-white'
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
                  tabIndex={isOpen ? 0 : -1}
                  className={`min-h-[30px] px-2.5 rounded-full text-xs font-semibold shrink-0 flex items-center gap-1 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/25 border border-amber-400/75 text-[#FBBF24] shadow-sm shadow-amber-500/20'
                      : 'bg-[#280C14] border border-red-500/30 text-rose-200/80 hover:text-white'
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
            <div className="h-full min-h-[96px] flex items-center justify-center text-center text-xs text-rose-200/55 px-4">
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
                        ? 'bg-[#2C1A0B] border-amber-400/50 text-amber-100'
                        : isMine
                          ? 'bg-[#46111D] border-red-500/45 text-white'
                          : 'bg-[#240A12] border-red-500/25 text-rose-100'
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

        {/* 1-Tap Chess-Style Quick Chat Chips + Natural Tap Input + Voice-to-Text Mic */}
        <div className="px-3.5 pt-2 border-t border-red-500/25 space-y-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_CHATS.map((chip) => (
              <button
                key={chip}
                type="button"
                tabIndex={isOpen ? 0 : -1}
                onClick={() => handleQuickChip(chip)}
                className="min-h-[30px] px-2.5 rounded-full bg-[#280C14] hover:bg-[#35101B] border border-red-500/35 text-[11px] font-semibold text-rose-100 whitespace-nowrap shrink-0 active:scale-95 transition-transform cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              maxLength={200}
              tabIndex={isOpen ? 0 : -1}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder={
                isListening
                  ? 'Listening... speak now'
                  : selectedTarget
                    ? `Private whisper to ${selectedTarget.name}...`
                    : 'Message everyone...'
              }
              aria-label={
                isListening
                  ? 'Listening... speak now'
                  : selectedTarget
                    ? `Private whisper to ${selectedTarget.name}`
                    : 'Message everyone'
              }
              className="flex-1 min-w-0 min-h-[40px] px-3.5 rounded-xl bg-[#0E0306] border border-red-500/35 text-white placeholder-rose-300/45 text-xs focus:outline-none focus:border-red-500"
            />
            {speechSupported && (
              <button
                type="button"
                tabIndex={isOpen ? 0 : -1}
                onClick={handleToggleMic}
                aria-pressed={isListening}
                aria-label={isListening ? 'Stop voice input' : 'Voice to text'}
                className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 active:scale-95 transition-transform duration-100 cursor-pointer ${
                  isListening
                    ? 'bg-red-600 text-white border-red-400 animate-pulse'
                    : 'bg-[#240C12] border-red-500/35 text-rose-200 hover:bg-[#2F1018]'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              tabIndex={isOpen ? 0 : -1}
              disabled={!messageText.trim()}
              className="min-h-[40px] min-w-[44px] px-3.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:opacity-45 text-white flex items-center justify-center shadow-md shadow-red-600/30 active:scale-95 transition-transform cursor-pointer disabled:cursor-default shrink-0"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
});
ChatDrawer.displayName = 'ChatDrawer';
