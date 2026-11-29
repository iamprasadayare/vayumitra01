import { useEffect, useRef, useState } from 'react';
import { Loader2, MessageSquare, Send, X } from 'lucide-react';
import { buildFallbackChatReply } from '../lib/fallbackGuidance';
import { getQuickChatPrompts, UI_COPY } from '../lib/presets';
import type { ChatMessage, HouseholdProfile, Language, LiveAqiSnapshot } from '../types';

interface AskVayuMitraDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  snapshot: LiveAqiSnapshot | null;
  profile: HouseholdProfile;
  language: Language;
}

export function AskVayuMitraDrawer({
  isOpen,
  onClose,
  snapshot,
  profile,
  language,
}: AskVayuMitraDrawerProps) {
  const copy = UI_COPY[language];
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const quickPrompts = getQuickChatPrompts(profile, language);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [isOpen]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const sendQuestion = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !snapshot || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
      }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError(null);
    setIsSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          aqiSnapshot: snapshot,
          profile,
          language,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      let replyText = buildFallbackChatReply(trimmed, snapshot, profile, language);
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (data?.reply) {
          replyText = String(data.reply);
        }
      }

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: replyText,
        timestamp: new Date().toLocaleTimeString('en-IN', {
          hour: 'numeric',
          minute: '2-digit',
        }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: buildFallbackChatReply(trimmed, snapshot, profile, language),
        timestamp: new Date().toLocaleTimeString('en-IN', {
          hour: 'numeric',
          minute: '2-digit',
        }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ask-vayumitra-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white border-l border-slate-200 shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="ask-vayumitra-title" className="text-base font-bold text-slate-950">
              {copy.askDrawerTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">{copy.askDrawerSubtitle}</p>
            {snapshot && (
              <p className="mt-1.5 text-[11px] font-mono tabular-nums text-teal-800">
                {snapshot.location.name} · CPCB NAQI {snapshot.cpcbNaqi} · PM2.5{' '}
                {snapshot.pollutants.pm2_5 ?? '—'} µg/m³
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask VayuMitra"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4" aria-live="polite">
          {messages.length === 0 ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <MessageSquare className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  <span>
                    {language === 'hi'
                      ? 'लाइव डेटा आधारित त्वरित प्रश्न'
                      : 'Ask a live question for your household'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {language === 'hi'
                    ? 'वायुमित्र केवल आपके शहर के वर्तमान Open-Meteo AQI डेटा और परिवार की प्रोफ़ाइल के आधार पर उत्तर देता है।'
                    : 'VayuMitra answers using your city’s live Open-Meteo measurements, 24-hour cleanest window, and household profile.'}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">
                  {language === 'hi' ? 'सुझाए गए प्रश्न' : 'Quick questions'}
                </p>
                <div className="space-y-2">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={!snapshot || isSending}
                      onClick={() => sendQuestion(prompt)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:border-teal-600 hover:bg-teal-50/40 hover:text-slate-950 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-800 border border-slate-200/80'
                  }`}
                >
                  {msg.content}
                </div>
                <span className="mt-1 text-[10px] font-mono tabular-nums text-slate-400">
                  {msg.timestamp}
                </span>
              </div>
            ))
          )}

          {isSending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-700" aria-hidden="true" />
              <span>
                {language === 'hi'
                  ? 'वायुमित्र लाइव डेटा की जांच कर रहा है...'
                  : 'Checking live AQI and household profile...'}
              </span>
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </p>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Prompts Compact Strip when chatting */}
        {messages.length > 0 && (
          <div className="border-t border-slate-100 px-6 py-2 flex gap-2 overflow-x-auto">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={!snapshot || isSending}
                onClick={() => sendQuestion(prompt)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-teal-600 hover:bg-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Chat Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          className="border-t border-slate-200 p-4 flex items-center gap-2"
        >
          <label htmlFor="ask-vayumitra-input" className="sr-only">
            {copy.askPlaceholder}
          </label>
          <input
            ref={inputRef}
            id="ask-vayumitra-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={copy.askPlaceholder}
            disabled={!snapshot || isSending}
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-600 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || !snapshot || isSending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-800 px-4 py-2.5 text-xs font-medium text-white hover:bg-teal-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.send}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
