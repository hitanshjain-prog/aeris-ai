import { useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { CopilotMessage } from '../types/aeris';
import { api } from '../utils/api';

const QUICK_PROMPTS = [
  'Is today suitable for cycling?',
  'Should I open my windows right now?',
  'Why is PM2.5 high today?',
  'How can I improve my bedroom air quality?',
  'What is the best way to commute today?',
];

export function CopilotPage() {
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      role: 'assistant',
      content:
        'Hello! I am AERIS Copilot. I have your household profile, active environmental readings, and LifeSync planner in context. Ask me anything about today’s air quality, ventilation, commuting, or indoor protection.',
      timestamp: new Date().toISOString(),
      uncertaintyNote:
        'I reference your active environmental data and CPCB/WHO safety rules, and never fabricate readings or provide medical diagnoses.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const sendQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || sending) return;
    const userMsg: CopilotMessage = {
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    try {
      const reply = await api.askCopilot(trimmed);
      setMessages((prev) => [...prev, reply]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Unable to reach AERIS Copilot backend right now. Please try again.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2ECE7] flex flex-col h-[calc(100vh-11rem)] min-h-[520px]">
      <div className="p-5 border-b border-[#E2ECE7] flex items-center justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10382C] bg-[#E9F7F1] px-2.5 py-1 rounded-full mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            AERIS Copilot — Contextual Environmental Assistant
          </div>
          <p className="text-xs text-[#4A6B5D]">
            Grounded in your live/demo AQI, family schedule, and CPCB/WHO safety guardrails.
          </p>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="px-5 py-3 border-b border-[#E2ECE7] bg-[#F8FAF9] flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => sendQuestion(q)}
            className="px-3 py-1.5 rounded-full bg-white border border-[#CBE5D8] text-xs font-medium text-[#0B2B22] hover:bg-[#E9F7F1] transition cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Stream */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-xl bg-[#0B2B22] text-[#A8E6CF] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
            )}
            <div
              className={`max-w-2xl rounded-2xl p-4 text-sm leading-relaxed space-y-2 ${
                msg.role === 'user'
                  ? 'bg-[#0B2B22] text-white'
                  : 'bg-[#F8FAF9] border border-[#E2ECE7] text-[#0B2B22]'
              }`}
            >
              <p>{msg.content}</p>
              {msg.dataCitations && msg.dataCitations.length > 0 && (
                <div className="pt-2 border-t border-[#DCE8E2] text-[11px] font-mono-data text-[#4A6B5D]">
                  Sources: {msg.dataCitations.join(' · ')}
                </div>
              )}
              {msg.uncertaintyNote && (
                <div className="text-[11px] text-[#6A8A7B] italic">{msg.uncertaintyNote}</div>
              )}
            </div>
            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-xl bg-[#E9F7F1] text-[#0B2B22] flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}
        {sending && (
          <div className="text-xs text-[#4A6B5D] italic">AERIS Copilot is reasoning with your data...</div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="p-4 border-t border-[#E2ECE7] flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about cycling, window ventilation, bedroom air, or commute..."
          className="flex-1 rounded-xl border border-[#DCE8E2] px-4 py-2.5 text-sm bg-[#F8FAF9] focus:outline-none focus:border-[#0B2B22]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="px-4 py-2.5 rounded-xl bg-[#0B2B22] text-white text-sm font-semibold hover:bg-[#10382C] transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
        >
          <Send className="w-4 h-4" />
          Ask
        </button>
      </form>
    </div>
  );
}
