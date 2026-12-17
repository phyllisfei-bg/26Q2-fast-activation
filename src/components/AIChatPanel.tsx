import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AIResponse, ThoughtProcess } from './AIResponse';
import type { PinnedAction } from './AIResponse';
import { pickResponse, SAMPLE_PROMPTS } from './aiChatResponses';
import type { AIResponse as AIResponseData, AssignTarget } from './aiChatResponses';
import type { Member, PolicyDraft } from '../types';

type ChatMode = 'idle' | 'thinking';

interface Message {
  role: 'user' | 'assistant';
  content?: string;            // user text
  response?: AIResponseData;   // rich assistant response
}

interface AIChatPanelProps {
  open: boolean;
  onClose: () => void;
  initialPrompt?: string | null;     // auto-sent when the chat opens from a search prompt
  onInitialPromptConsumed?: () => void;
  onEditPolicy?: (p: PolicyDraft) => void;      // chat → product policy editor
  onPreviewPolicy?: (p: PolicyDraft) => void;   // chat → product policy detail view
  onConsolidate?: (mode: 'manual' | 'auto') => void; // chat → whitelist consolidation
  onNavigateWhitelist?: () => void;                  // chat → open the Whitelist page (chat stays)
  consolidateDoneVer?: number;                       // page reported consolidation complete
  onAdminAction?: (effect: 'navigateAdmin' | 'assignManual' | 'assignAuto', target?: AssignTarget) => void;  // chat → Admin Console role assignment
  inAdminConsole?: boolean;                          // chat opened from the Admin Console (assign-roles skips navigation)
  members?: Member[];                                // live organization member list (assign-roles requests resolve against it)
  assignDoneVer?: number;                            // page reported the automatic role assignment complete
}

const HEADLINES = [
  'Ask questions about your enterprise',
  'Get step-by-step guidance',
  'Navigate between workflows instantly',
  'Query data and surface insights',
  'Execute actions with full control',
];

// ─── User message — hover actions (copy/edit) + inline edit field ───
const UserMessage: React.FC<{
  text: string;
  disabled?: boolean;
  onSave: (next: string) => void;
}> = ({ text, disabled, onSave }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing) {
      setDraft(text);
      const el = taRef.current;
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    }
  }, [editing, text]);

  if (editing) {
    return (
      <div className="ai-user-edit">
        <textarea
          ref={taRef}
          className="ai-user-edit-field"
          value={draft}
          rows={1}
          onChange={e => setDraft(e.target.value)}
        />
        <div className="ai-user-edit-actions">
          <button className="ai-user-edit-cancel" onClick={() => setEditing(false)}>Cancel</button>
          <button
            className="ai-user-edit-save"
            disabled={!draft.trim() || draft.trim() === text}
            onClick={() => { onSave(draft.trim()); setEditing(false); }}
          >
            Save
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ai-user-msg">
      <div className="ai-chat-bubble user">{text}</div>
      <div className="ai-user-actions">
        <button className="ai-user-action-btn" title="Copy" onClick={() => navigator.clipboard?.writeText(text)}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="9" y="9" width="13" height="13" rx="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
        </button>
        <button className="ai-user-action-btn" title="Edit" disabled={disabled} onClick={() => setEditing(true)}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 20h9"/>
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
          </svg>
        </button>
      </div>
    </div>
  );
};

export const AIChatPanel: React.FC<AIChatPanelProps> = ({ open, onClose, initialPrompt, onInitialPromptConsumed, onEditPolicy, onPreviewPolicy, onConsolidate, onNavigateWhitelist, consolidateDoneVer, onAdminAction, assignDoneVer, members = [], inAdminConsole }) => {
  const [expanded, setExpanded]       = useState(false);
  const [mode, setMode]               = useState<ChatMode>('idle');
  const [messages, setMessages]       = useState<Message[]>([]);
  const [input, setInput]             = useState('');
  const [headlineIdx, setHeadlineIdx] = useState(0);
  const [fading, setFading]           = useState(false);
  const [multiline, setMultiline]     = useState(false); // input wrapped past one line
  const [agreed, setAgreed]           = useState(false); // dismissed the data-privacy agreement gate
  const [pending, setPending]         = useState<AIResponseData | null>(null); // response being "thought about"
  const [notice, setNotice]           = useState<{ text: string; onUndo?: () => void } | null>(null); // notification bar above input
  const [pinned, setPinned]           = useState<PinnedAction | null>(null); // decision action card above the composer
  // Thinking-animation style: 'ideal' = star + streaming steps list; 'current' = star + a
  // single shimmering line that swaps to each step name (no steps list). User-switchable.
  const [thinkStyle, setThinkStyle]   = useState<'ideal' | 'current'>(
    () => (typeof localStorage !== 'undefined' && localStorage.getItem('ai-think-style') as 'ideal' | 'current') || 'ideal'
  );
  useEffect(() => { try { localStorage.setItem('ai-think-style', thinkStyle); } catch { /* ignore */ } }, [thinkStyle]);
  const turnRef                       = useRef(0);
  const lastAssignRef                 = useRef<AssignTarget | null>(null);   // target of the latest assign-roles request
  const textareaRef                   = useRef<HTMLTextAreaElement>(null);
  const measureRef                    = useRef<HTMLDivElement>(null);   // hidden mirror for wrap detection
  const compactWidthRef               = useRef(0);                      // textarea content width while compact
  const bodyRef                       = useRef<HTMLDivElement>(null);
  const stickToBottom                 = useRef(true);
  const roRef                         = useRef<ResizeObserver | null>(null);

  // Keep the latest (currently-generating) content in view as it grows.
  const scrollToBottom = () => {
    const b = bodyRef.current;
    if (b && stickToBottom.current) b.scrollTop = b.scrollHeight;
  };
  // If the user scrolls up, stop auto-following; re-enable when near the bottom.
  const onBodyScroll = () => {
    const b = bodyRef.current;
    if (b) stickToBottom.current = b.scrollHeight - b.scrollTop - b.clientHeight < 80;
  };
  // Observe the conversation content; scroll down whenever it grows (streaming/typing).
  const messagesRefCb = useCallback((node: HTMLDivElement | null) => {
    roRef.current?.disconnect();
    if (node) {
      const ro = new ResizeObserver(() => scrollToBottom());
      ro.observe(node);
      roRef.current = ro;
    }
  }, []);

  // 'Execute actions with full control' is an Ideal-only headline; drop it in Current mode.
  const headlines = thinkStyle === 'current'
    ? HEADLINES.filter(h => h !== 'Execute actions with full control')
    : HEADLINES;

  // Cycle headlines in idle state
  useEffect(() => {
    if (!open || messages.length > 0) return;
    setHeadlineIdx(i => i % headlines.length);   // keep index valid if the list shrank
    const id = setInterval(() => {
      setFading(true);
      setTimeout(() => {
        setHeadlineIdx(i => (i + 1) % headlines.length);
        setFading(false);
      }, 320);
    }, 3000);
    return () => clearInterval(id);
  }, [open, messages.length, headlines.length]);

  // Collapse when closed
  useEffect(() => {
    if (!open) setExpanded(false);
  }, [open]);

  // Auto-dismiss the "policy applied" notification after a few seconds.
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 8000);
    return () => clearTimeout(id);
  }, [notice]);
  // Clear the notification when the chat closes or resets.
  useEffect(() => { if (!open) setNotice(null); }, [open]);

  // Auto-grow the input; decide compact/expanded from a hidden mirror measured at a
  // FIXED compact width (so the layout switch can't change the wrap point and oscillate).
  // Hysteresis: once expanded, stay expanded until the content is fully cleared.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    // grow the visible textarea to fit its content
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;

    if (!input) { setMultiline(false); return; }   // empty → back to compact
    if (multiline) return;                          // already expanded → stay until cleared

    // compact + has content: switch to expanded only if the text wraps past one line
    compactWidthRef.current = el.clientWidth;
    const m = measureRef.current;
    if (m && compactWidthRef.current) {
      m.style.width = `${compactWidthRef.current}px`;
      m.textContent = input;
      if (m.scrollHeight > 40) setMultiline(true);   // one mirror line ≈ 32px
    }
  }, [input, multiline]);

  // Generate a response for `text`, replacing everything from `baseMessages` onward.
  const generate = (text: string, baseMessages: Message[]) => {
    const response = pickResponse(text, turnRef.current++, { members, lastAssign: lastAssignRef.current, inAdminConsole });
    if (response.assign) lastAssignRef.current = response.assign;
    stickToBottom.current = true;   // follow the new response as it streams
    setPinned(null);                // clear any pending action from the previous turn
    setMessages([...baseMessages, { role: 'user', content: text }]);
    setPending(response);
    setMode('thinking');
    const thinkMs = response.thinkMs ?? 15000;   // per-response window (default 15s)
    setTimeout(() => {
      setMessages(prev => [...prev, { role: 'assistant', response }]);
      setPending(null);
      setMode('idle');
    }, thinkMs);
  };

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || mode === 'thinking') return;
    setInput('');
    generate(trimmed, messages);
  };

  // Auto-send a prompt passed in when the chat is opened from the search modal.
  useEffect(() => {
    if (open && initialPrompt) {
      setAgreed(true);                      // coming from search → skip the agreement gate
      generate(initialPrompt, []);          // start a fresh conversation with this prompt
      onInitialPromptConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt]);

  // Edit a prior user message: drop everything after it and regenerate.
  const editMessage = (index: number, text: string) => {
    const trimmed = text.trim();
    if (!trimmed || mode === 'thinking') return;
    generate(trimmed, messages.slice(0, index));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const isConversation = messages.length > 0 || mode === 'thinking';

  return (
    <div className={`ai-chat-overlay${open ? ' open' : ''}${expanded ? ' expanded' : ''}`}>
      {expanded && (
        <div className="ai-chat-backdrop" onClick={() => setExpanded(false)} />
      )}
      <div className="ai-chat-panel">

        {/* ── Header ── */}
        <div className="ai-chat-header">
          <div className="ai-chat-header-left">
            <button className="ai-chat-hdr-btn" title="History">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <line x1="3" y1="6"  x2="21" y2="6"/>
                <line x1="3" y1="12" x2="21" y2="12"/>
                <line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>
            <span className="ai-chat-name">BitGo Assist</span>
            {/* Thinking-animation style switch */}
            <div className="ai-think-switch" role="tablist" aria-label="Thinking style">
              {(['ideal', 'current'] as const).map(s => (
                <button
                  key={s}
                  role="tab"
                  aria-selected={thinkStyle === s}
                  className={`ai-think-switch-opt${thinkStyle === s ? ' active' : ''}`}
                  onClick={() => setThinkStyle(s)}
                >
                  {s === 'ideal' ? 'Ideal' : 'Current'}
                </button>
              ))}
            </div>
          </div>
          <div className="ai-chat-header-right">
            <button className="ai-chat-hdr-btn" title="New chat"
              onClick={() => { setMessages([]); setMode('idle'); setInput(''); setPending(null); }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 20h9"/>
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
              </svg>
            </button>
            <button className="ai-chat-hdr-btn" title={expanded ? 'Collapse' : 'Expand'}
              onClick={() => setExpanded(e => !e)}>
              {expanded ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <polyline points="4 14 10 14 10 20"/>
                  <polyline points="20 10 14 10 14 4"/>
                  <line x1="10" y1="14" x2="3" y2="21"/>
                  <line x1="21" y1="3" x2="14" y2="10"/>
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <polyline points="15 3 21 3 21 9"/>
                  <polyline points="9 21 3 21 3 15"/>
                  <line x1="21" y1="3" x2="14" y2="10"/>
                  <line x1="3"  y1="21" x2="10" y2="14"/>
                </svg>
              )}
            </button>
            <button className="ai-chat-hdr-btn" title="Close" onClick={onClose}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <line x1="18" y1="6"  x2="6"  y2="18"/>
                <line x1="6"  y1="6"  x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>

        {/* ── Body ── */}
        <div className="ai-chat-body" ref={bodyRef} onScroll={onBodyScroll}>
          {!agreed ? (
            /* Agreement gate — shown once before the chat is usable */
            <div className="ai-chat-agreement">
              <div className="ai-chat-idle-hero">
                <img className="ai-chat-hero-logo" src={`${import.meta.env.BASE_URL}bitgo-logo.png`} alt="" aria-hidden="true" />
                <p className={`ai-chat-headline${fading ? ' fading' : ''}`}>{headlines[headlineIdx % headlines.length]}</p>
              </div>
              <div className="ai-chat-gate-bottom">
              <div className="ai-chat-consent">
                <div className="ai-chat-consent-row">
                  <svg className="ai-chat-consent-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>
                    <line x1="9" y1="9" x2="9" y2="9"/><line x1="9" y1="12" x2="9" y2="12"/><line x1="9" y1="15" x2="9" y2="15"/>
                  </svg>
                  <div className="ai-chat-consent-text">
                    Your organization's data is private and secure
                    <div className="ai-chat-consent-desc">It is protected by BitGo enterprise-grade security and is not shared across organizations for model improvement.</div>
                  </div>
                </div>
                <div className="ai-chat-consent-row">
                  <svg className="ai-chat-consent-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>
                  </svg>
                  <div className="ai-chat-consent-text">
                    <a href="#" className="ai-chat-consent-link" onClick={e => e.preventDefault()}>BitGo Terms</a> and the <a href="#" className="ai-chat-consent-link" onClick={e => e.preventDefault()}>BitGo Assist Privacy Notice</a> apply
                  </div>
                </div>
              </div>
              <button className="ai-chat-start-btn" onClick={() => setAgreed(true)}>Start Chat</button>
              </div>{/* end ai-chat-gate-bottom */}
            </div>
          ) : !isConversation ? (
            /* Idle / default state */
            <div className="ai-chat-idle">
              {/* Headline centered in growing hero area */}
              <div className="ai-chat-idle-hero">
                <img
                  className="ai-chat-hero-logo"
                  src={`${import.meta.env.BASE_URL}bitgo-logo.png`}
                  alt=""
                  aria-hidden="true"
                />
                <p className={`ai-chat-headline${fading ? ' fading' : ''}`}>
                  {headlines[headlineIdx % headlines.length]}
                </p>
              </div>
              {/* Prompts pinned to bottom, left-aligned */}
              <div className="ai-chat-prompts">
                {SAMPLE_PROMPTS.map(p => (
                  <button key={p} className="ai-chat-prompt-row"
                    onClick={() => { setInput(p); sendMessage(p); }}>
                    <span className="ai-chat-prompt-glyph">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 5v6a2 2 0 0 0 2 2h11"/><polyline points="14 9 18 13 14 17"/>
                      </svg>
                    </span>
                    {p}
                  </button>
                ))}
                <button className="ai-chat-prompt-row ai-chat-prompt-more">
                  <span className="ai-chat-prompt-glyph">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 5v6a2 2 0 0 0 2 2h11"/><polyline points="14 9 18 13 14 17"/>
                    </svg>
                  </span>
                  View all suggestions
                </button>
              </div>
            </div>
          ) : (
            /* Conversation */
            <div className="ai-chat-messages" ref={messagesRefCb}>
              {messages.map((msg, i) => (
                <div key={i} className={`ai-chat-msg-row ${msg.role}`}>
                  {msg.role === 'user' ? (
                    <UserMessage
                      text={msg.content!}
                      disabled={mode === 'thinking'}
                      onSave={(next) => editMessage(i, next)}
                    />
                  ) : (
                    <AIResponse
                      data={msg.response!}
                      showThought={thinkStyle !== 'current'}
                      interactive={thinkStyle === 'ideal'}
                      onQuickReply={sendMessage}
                      onNotify={setNotice}
                      onEditPolicy={onEditPolicy}
                      onPreviewPolicy={onPreviewPolicy}
                      onConsolidate={onConsolidate}
                      onNavigateWhitelist={onNavigateWhitelist}
                      onAdminAction={onAdminAction}
                      assignDoneVer={assignDoneVer}
                      onPinAction={setPinned}
                      consolidateDoneVer={consolidateDoneVer}
                    />
                  )}
                </div>
              ))}
              {mode === 'thinking' && pending && (
                <div className="ai-chat-msg-row assistant">
                  <ThoughtProcess steps={pending.thought} thinking variant={thinkStyle} />
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Pinned decision action (e.g. open page / consolidate) — sits just above the composer ── */}
        {agreed && pinned && (
          <div className="ai-chat-action-card">
            <div className="ai-chat-action-title">{pinned.title}</div>
            {pinned.subtext && <div className="ai-chat-action-sub">{pinned.subtext}</div>}
            <div className="ai-chat-action-btns">
              {pinned.buttons.map((b, i) => (
                <button key={i} className="ai-chat-action-btn" onClick={() => { setPinned(null); b.onClick(); }}>{b.label}</button>
              ))}
            </div>
          </div>
        )}

        {/* ── Inline notification (e.g. "policy applied") — sits just above the composer ── */}
        {agreed && notice && (
          <div className="ai-chat-notice">
            <span className="ai-chat-notice-text">{notice.text}</span>
            <div className="ai-chat-notice-actions">
              {notice.onUndo && <button className="ai-chat-notice-undo" onClick={() => { notice.onUndo!(); setNotice(null); }}>Undo</button>}
              <button className="ai-chat-notice-close" aria-label="Dismiss" onClick={() => setNotice(null)}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* ── Input (hidden until the agreement gate is dismissed) ── */}
        {agreed && (
        <div className="ai-chat-input-wrap">
          <div ref={measureRef} className="ai-chat-measure" aria-hidden="true" />
          <div className={`ai-chat-input-box${multiline ? ' multiline' : ''}`}>
            <textarea
              ref={textareaRef}
              className="ai-chat-textarea"
              placeholder={thinkStyle === 'ideal' ? 'How can I help you today?' : 'Ask anything'}
              value={input}
              rows={1}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            {/* Plus + controls hidden in the 'current' thinking style (minimal input) */}
            {thinkStyle !== 'current' && (
              <>
                <button className="ai-chat-tool-btn ai-chat-ib-plus" title="Attach">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="5" x2="12" y2="19"/>
                    <line x1="5"  y1="12" x2="19" y2="12"/>
                  </svg>
                </button>
                <button className="ai-chat-tool-btn ai-chat-ib-sliders" title="Options">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="4" y1="21" x2="4" y2="14"/>
                    <line x1="4" y1="10" x2="4" y2="3"/>
                    <line x1="12" y1="21" x2="12" y2="12"/>
                    <line x1="12" y1="8"  x2="12" y2="3"/>
                    <line x1="20" y1="21" x2="20" y2="16"/>
                    <line x1="20" y1="12" x2="20" y2="3"/>
                    <line x1="1"  y1="14" x2="7"  y2="14"/>
                    <line x1="9"  y1="8"  x2="15" y2="8"/>
                    <line x1="17" y1="16" x2="23" y2="16"/>
                  </svg>
                </button>
              </>
            )}
            <button className="ai-chat-mode-pill">
              Mode Name
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>
            {mode === 'thinking' ? (
              <button className="ai-chat-send-btn stop" title="Stop" onClick={() => setMode('idle')}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="5" y="5" width="14" height="14" rx="2"/>
                </svg>
              </button>
            ) : (
              <button
                className="ai-chat-send-btn"
                title="Send"
                disabled={!input.trim()}
                onClick={() => sendMessage(input)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="12" y1="19" x2="12" y2="5"/>
                  <polyline points="5 12 12 5 19 12"/>
                </svg>
              </button>
            )}
          </div>
          <p className="ai-chat-disclaimer">
            BitGo Assist can make mistakes. Secured by BitGo.{' '}
            <a href="#" className="ai-chat-disclaimer-link" onClick={e => e.preventDefault()}>Learn More</a>
          </p>
        </div>
        )}

      </div>
    </div>
  );
};
