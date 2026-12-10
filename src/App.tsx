import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowClockwise,
  ArrowRight,
  BookOpenText,
  ChatCenteredDots,
  ChatsCircle,
  Check,
  CheckCircle,
  ClipboardText,
  FileText,
  Flask,
  GearSix,
  House,
  Info,
  LockKey,
  MagnifyingGlass,
  Moon,
  PaperPlaneRight,
  Plus,
  ShieldCheck,
  Sparkle,
  Storefront,
  Sun,
  WhatsappLogo,
  X,
  XCircle,
} from "@phosphor-icons/react";
import {
  demoOrders,
  policies,
  respondToMessage,
  type AgentContext,
  type AgentReply,
  type Language,
} from "./agent";
import { runEvaluationSuite, type EvaluationResult } from "./evals";
import "./App.css";

type Page = "overview" | "inbox" | "knowledge" | "evaluations" | "approvals" | "settings";
type Message = {
  id: number;
  role: "customer" | "assistant";
  text: string;
  reply?: AgentReply;
  failedQuestion?: string;
  isError?: boolean;
};
type ReviewItem = {
  id: number;
  title: string;
  draft: string;
  status: "Waiting" | "Approved" | "Declined";
  reason: string;
};

const navigation: { id: Page; label: string; icon: typeof House }[] = [
  { id: "overview", label: "Overview", icon: House },
  { id: "inbox", label: "Inbox", icon: ChatsCircle },
  { id: "knowledge", label: "Shop knowledge", icon: BookOpenText },
  { id: "evaluations", label: "Evaluations", icon: Flask },
  { id: "approvals", label: "Review queue", icon: ClipboardText },
  { id: "settings", label: "Settings", icon: GearSix },
];

const quickQuestions = [
  "Can I pay cash on delivery for Rs 28,000?",
  "How long does delivery to Lahore take?",
  "Can I return an opened personal-care item?",
];

const demoReviews: ReviewItem[] = [
  {
    id: 101,
    title: "Delivery update draft",
    draft: "Your parcel is taking longer than expected. Our team is checking the latest courier update and will follow up here.",
    status: "Waiting",
    reason: "Customer asked about a delayed parcel",
  },
  {
    id: 102,
    title: "Return request needs a person",
    draft: "I’ve shared your request with our support team so they can check the order details and guide you on the next step.",
    status: "Waiting",
    reason: "Policy exception requested",
  },
];

const pageCopy: Record<Page, { title: string; description: string }> = {
  overview: {
    title: "Support, with receipts.",
    description: "A shop assistant that answers from your policies and protects customer details.",
  },
  inbox: {
    title: "Conversation lab",
    description: "Try realistic customer messages in a private WhatsApp sandbox.",
  },
  knowledge: {
    title: "Shop knowledge",
    description: "Every answer is retrieved from this small, searchable policy set.",
  },
  evaluations: {
    title: "Quality checks",
    description: "Check policy answers, Roman Urdu responses, and privacy boundaries.",
  },
  approvals: {
    title: "Human review",
    description: "Review drafts before anyone sends a message or takes an action.",
  },
  settings: {
    title: "Sandbox settings",
    description: "Control the demo experience. Live WhatsApp actions stay disabled.",
  },
};

function readPreference<T extends string>(key: string, fallback: T): T {
  try {
    const saved = window.localStorage.getItem(`bazaarrelay.${key}`);
    return (saved as T | null) ?? fallback;
  } catch {
    return fallback;
  }
}

function savePreference(key: string, value: string) {
  try {
    window.localStorage.setItem(`bazaarrelay.${key}`, value);
  } catch {
    // The preference remains active for this page even if storage is unavailable.
  }
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <Sparkle size={19} weight="fill" />
    </span>
  );
}

function App() {
  const [page, setPage] = useState<Page>("overview");
  const [language, setLanguage] = useState<Language>(() => readPreference("language", "en"));
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const saved = readPreference<string>("theme", "system");
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });
  const [customerConsent, setCustomerConsent] = useState(() => readPreference("consent", "yes") === "yes");
  const [messages, setMessages] = useState<Message[]>([]);
  const [context, setContext] = useState<AgentContext>({ otpAttempts: 0, verifiedOrderIds: [] });
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [reviewItems, setReviewItems] = useState(demoReviews);
  const [knowledgeQuery, setKnowledgeQuery] = useState("");
  const [knowledgeGroup, setKnowledgeGroup] = useState("All topics");
  const [evalResults, setEvalResults] = useState<EvaluationResult[]>(() => runEvaluationSuite());
  const [runningEvals, setRunningEvals] = useState(false);
  const [toast, setToast] = useState("");
  const [conversationNumber, setConversationNumber] = useState(1);
  const processingRef = useRef(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const lastReply = [...messages].reverse().find((message) => message.reply)?.reply;
  const waitingReviews = reviewItems.filter((item) => item.status === "Waiting").length;
  const passedEvaluations = evalResults.filter((item) => item.passed).length;
  const content = pageCopy[page];

  const filteredPolicies = useMemo(() => {
    const query = knowledgeQuery.trim().toLowerCase();
    return policies.filter((policy) => {
      const matchesGroup = knowledgeGroup === "All topics" || policy.group === knowledgeGroup;
      const matchesQuery =
        !query ||
        `${policy.title} ${policy.group} ${policy.keywords.join(" ")}`.toLowerCase().includes(query);
      return matchesGroup && matchesQuery;
    });
  }, [knowledgeGroup, knowledgeQuery]);

  function changeLanguage(value: Language) {
    setLanguage(value);
    savePreference("language", value);
  }

  function changeTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    savePreference("theme", next);
  }

  function changeConsent(value: boolean) {
    setCustomerConsent(value);
    savePreference("consent", value ? "yes" : "no");
  }

  async function sendMessage(text = input) {
    const question = text.trim();
    if (!question || processingRef.current || question.length > 600) return;
    processingRef.current = true;
    setInput("");
    setSending(true);
    setMessages((current) => [...current, { id: Date.now(), role: "customer", text: question }]);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 180));
      const result = respondToMessage(question, language, context);
      setContext(result.context);
      setMessages((current) => [
        ...current,
        { id: Date.now() + 1, role: "assistant", text: result.answer, reply: result },
      ]);
    } catch (error) {
      console.error("BazaarRelay could not process a local sandbox question.", error);
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: "I couldn't process that question because of a local error. No message was sent. Please try again.",
          failedQuestion: question,
          isError: true,
        },
      ]);
    } finally {
      processingRef.current = false;
      setSending(false);
    }
  }

  function startNewConversation() {
    setMessages([]);
    setContext({ otpAttempts: 0, verifiedOrderIds: [] });
    setConversationNumber((value) => value + 1);
  }

  function addToReviewQueue(reply: AgentReply) {
    const item: ReviewItem = {
      id: Date.now(),
      title: reply.needsHuman ? "Support handoff draft" : "Reply draft for review",
      draft: reply.answer,
      status: "Waiting",
      reason: reply.needsHuman ? "The assistant could not safely resolve this request" : "Operator requested a second look",
    };
    setReviewItems((current) => [item, ...current]);
    setToast("Draft added to the review queue. Nothing was sent.");
    window.setTimeout(() => setToast(""), 3200);
  }

  function updateReview(id: number, status: ReviewItem["status"]) {
    setReviewItems((current) =>
      current.map((item) => (item.id === id ? { ...item, status } : item)),
    );
    setToast(status === "Approved" ? "Draft approved in this sandbox. No message was sent." : "Draft declined.");
    window.setTimeout(() => setToast(""), 3200);
  }

  async function runEvaluations() {
    setRunningEvals(true);
    await new Promise((resolve) => window.setTimeout(resolve, 420));
    setEvalResults(runEvaluationSuite());
    setRunningEvals(false);
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <button className="brand-lockup" type="button" onClick={() => setPage("overview")} aria-label="BazaarRelay home">
          <BrandMark />
          <span className="brand-copy">
            <strong>BazaarRelay</strong>
            <small>SHOP SUPPORT AGENT</small>
          </span>
        </button>

        <div className="shop-switcher">
          <span className="shop-avatar">R</span>
          <span className="shop-meta">
            <strong>Rung Studio</strong>
            <small>Demo workspace</small>
          </span>
          <span className="shop-chevron" aria-hidden="true">⌄</span>
        </div>

        <p className="nav-heading">WORKSPACE</p>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              className={`nav-link ${page === id ? "active" : ""}`}
              key={id}
              type="button"
              onClick={() => setPage(id)}
              aria-current={page === id ? "page" : undefined}
            >
              <Icon size={19} weight={page === id ? "fill" : "regular"} />
              <span>{label}</span>
              {id === "approvals" && waitingReviews > 0 && (
                <span className="nav-count" aria-label={`${waitingReviews} waiting`}>
                  {waitingReviews}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sandbox-card">
            <div className="sandbox-icon"><ShieldCheck size={18} weight="fill" /></div>
            <div>
              <strong>Private sandbox</strong>
              <p>Messages stay in this tab.</p>
            </div>
          </div>
          <div className="operator">
            <span className="operator-avatar">A</span>
            <span><strong>Areeba Khan</strong><small>Shop operator</small></span>
            <button className="quiet-icon" type="button" onClick={changeTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="mobile-brand"><BrandMark /><strong>BazaarRelay</strong></div>
          <div className="topbar-shop"><Storefront size={18} /><span>Rung Studio</span><span className="topbar-divider">/</span><span>{content.title}</span></div>
          <div className="topbar-actions">
            <div className="language-toggle" role="group" aria-label="Assistant reply language">
              <button type="button" className={language === "en" ? "selected" : ""} onClick={() => changeLanguage("en")}>EN</button>
              <button type="button" className={language === "ur" ? "selected" : ""} onClick={() => changeLanguage("ur")}>Roman Urdu</button>
            </div>
            <span className="channel-status"><span className="channel-icon"><WhatsappLogo size={16} weight="fill" /></span>Sandbox</span>
            <button className="mobile-theme quiet-icon" type="button" onClick={changeTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        <nav className="mobile-nav" aria-label="Mobile navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" className={page === id ? "active" : ""} onClick={() => setPage(id)} aria-label={label}>
              <Icon size={20} weight={page === id ? "fill" : "regular"} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <main className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-mark" /> CUSTOMER SUPPORT WORKSPACE</div>
              <h1>{content.title}</h1>
              <p>{content.description}</p>
            </div>
            <div className="sandbox-label"><span className="live-indicator" /> DEMO MODE</div>
          </div>

          {page === "overview" && (
            <>
              <section className="metric-row" aria-label="Workspace summary">
                <Metric icon={<ChatCenteredDots size={18} />} label="Test conversations" value={String(conversationNumber)} note="This session only" tone="blue" />
                <Metric icon={<BookOpenText size={18} />} label="Shop policies" value={String(policies.length)} note="Searchable sources" tone="green" />
                <Metric icon={<Flask size={18} />} label="Scenario checks" value={`${passedEvaluations}/${evalResults.length}`} note="Latest local run" tone="gold" />
                <Metric icon={<ClipboardText size={18} />} label="Awaiting review" value={String(waitingReviews)} note="No action is automatic" tone="rose" />
              </section>
              <div className="overview-grid">
                <ChatWorkspace
                  messages={messages}
                  input={input}
                  sending={sending}
                  language={language}
                  conversationNumber={conversationNumber}
                  onInput={setInput}
                  onSend={sendMessage}
                  onNew={startNewConversation}
                  onQuickQuestion={sendMessage}
                  onAddReview={addToReviewQueue}
                />
                <ContextPanel reply={lastReply} onNavigate={setPage} />
              </div>
              <section className="safety-strip">
                <div className="safety-symbol"><LockKey size={18} weight="fill" /></div>
                <div><strong>Customer identity comes first.</strong><p>Order details require phone verification. All suggested replies wait for a person.</p></div>
                <button type="button" onClick={() => setPage("settings")}>Review safeguards <ArrowRight size={15} /></button>
              </section>
            </>
          )}

          {page === "inbox" && (
            <div className="inbox-layout">
              <section className="conversation-list">
                <div className="section-title-row"><div><h2>Recent test threads</h2><p>Local examples, not real customers</p></div><button className="button-primary small-button" type="button" onClick={startNewConversation}><Plus size={16} /> New test</button></div>
                {[
                  { name: "New sandbox conversation", preview: "Start with a sample message", initials: "S", active: true },
                  { name: "Order status check", preview: "Phone verification required", initials: "O", active: false },
                  { name: "Returns question", preview: "Policy answer with a source", initials: "R", active: false },
                ].map((thread) => (
                  <button className={`thread-row ${thread.active ? "current" : ""}`} type="button" key={thread.name} onClick={thread.active ? startNewConversation : () => sendMessage(thread.name === "Order status check" ? "Where is order SS-1842?" : "Can I return an unused item?")}>
                    <span className="thread-avatar">{thread.initials}</span><span><strong>{thread.name}</strong><small>{thread.preview}</small></span>
                  </button>
                ))}
                <div className="list-footnote"><Info size={15} /> Conversations are cleared when you close this tab.</div>
              </section>
              <ChatWorkspace
                messages={messages}
                input={input}
                sending={sending}
                language={language}
                conversationNumber={conversationNumber}
                onInput={setInput}
                onSend={sendMessage}
                onNew={startNewConversation}
                onQuickQuestion={sendMessage}
                onAddReview={addToReviewQueue}
                compact
              />
            </div>
          )}

          {page === "knowledge" && (
            <KnowledgePage
              query={knowledgeQuery}
              group={knowledgeGroup}
              policies={filteredPolicies}
              onQuery={setKnowledgeQuery}
              onGroup={setKnowledgeGroup}
              onAsk={(question) => {
                setPage("inbox");
                void sendMessage(question);
              }}
            />
          )}

          {page === "evaluations" && (
            <EvaluationPage results={evalResults} running={runningEvals} onRun={runEvaluations} />
          )}

          {page === "approvals" && (
            <ReviewQueue items={reviewItems} onUpdate={updateReview} />
          )}

          {page === "settings" && (
            <SettingsPage
              consent={customerConsent}
              theme={theme}
              language={language}
              onConsent={changeConsent}
              onTheme={changeTheme}
              onLanguage={changeLanguage}
            />
          )}
        </main>
      </div>
      {toast && <div className="toast" role="status"><CheckCircle size={18} weight="fill" />{toast}</div>}
    </div>
  );
}

function Metric({ icon, label, value, note, tone }: { icon: ReactNode; label: string; value: string; note: string; tone: string }) {
  return (
    <div className="metric">
      <span className={`metric-icon ${tone}`}>{icon}</span>
      <div className="metric-copy"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
    </div>
  );
}

function ChatWorkspace({
  messages,
  input,
  sending,
  language,
  conversationNumber,
  onInput,
  onSend,
  onNew,
  onQuickQuestion,
  onAddReview,
  compact = false,
}: {
  messages: Message[];
  input: string;
  sending: boolean;
  language: Language;
  conversationNumber: number;
  onInput: (value: string) => void;
  onSend: (value?: string) => void;
  onNew: () => void;
  onQuickQuestion: (value: string) => void;
  onAddReview: (reply: AgentReply) => void;
  compact?: boolean;
}) {
  return (
    <section className={`chat-workspace ${compact ? "chat-compact" : ""}`}>
      <div className="chat-header">
        <div className="chat-contact">
          <span className="customer-avatar"><WhatsappLogo size={20} weight="fill" /></span>
          <div><strong>WhatsApp sandbox</strong><small>Conversation {String(conversationNumber).padStart(2, "0")} <span className="separator-dot">/</span> Demo customer</small></div>
        </div>
        <div className="chat-header-actions">
          <span className="draft-only-label"><ShieldCheck size={14} /> Draft only</span>
          <button type="button" className="quiet-icon" aria-label="Start a fresh conversation" onClick={onNew}><Plus size={19} /></button>
        </div>
      </div>

      <div className="chat-stream" aria-live="polite">
        {!messages.length ? (
          <div className="chat-empty">
            <span className="empty-glyph"><Sparkle size={23} weight="fill" /></span>
            <h2>Try a customer question</h2>
            <p>BazaarRelay searches shop policies, shows its sources, and asks for review when it is unsure.</p>
            <div className="suggestion-list">
              {quickQuestions.map((question) => (
                <button type="button" key={question} onClick={() => onQuickQuestion(question)}>
                  <span>{question}</span><ArrowRight size={16} />
                </button>
              ))}
              <button type="button" onClick={() => onQuickQuestion("Where is order SS-1842?")}>
                <span>Where is order SS-1842?</span><ArrowRight size={16} />
              </button>
            </div>
          </div>
        ) : (
          <div className="message-list">
            {messages.map((message) =>
              message.role === "customer" ? (
                <div className="message customer-message" key={message.id}>
                  <div className="message-meta"><span>Demo customer</span><time>Now</time></div>
                  <div className="customer-bubble">{message.text}</div>
                </div>
              ) : (
                <div className="message assistant-message" key={message.id}>
                  <div className="assistant-avatar"><Sparkle size={14} weight="fill" /></div>
                  <div className="assistant-message-body">
                    <div className="message-meta"><strong>BazaarRelay</strong><span>{message.isError ? "Local error" : "Grounded reply"}</span></div>
                    <p className={`answer-text ${message.isError ? "error-answer" : ""}`} role={message.isError ? "alert" : undefined}>{message.text}</p>
                    {message.failedQuestion && (
                      <button className="save-draft-link" type="button" onClick={() => onSend(message.failedQuestion)}>
                        <ArrowClockwise size={14} /> Retry question
                      </button>
                    )}
                    {message.reply?.sources.length ? (
                      <div className="source-list">
                        {message.reply.sources.map((source) => <span className="source-chip" key={source.id}><FileText size={13} />{source.title}</span>)}
                      </div>
                    ) : null}
                    {message.reply?.tools.length ? (
                      <details className="tool-details">
                        <summary><Sparkle size={14} /> Agent trace <span>{message.reply.tools.length} {message.reply.tools.length === 1 ? "tool" : "tools"}</span></summary>
                        <div className="trace-list">
                          {message.reply.tools.map((tool, index) => (
                            <div className="trace-row" key={`${tool.name}-${index}`}>
                              <code>{tool.name}</code><span>{tool.detail}</span><strong>{tool.result}</strong>
                            </div>
                          ))}
                        </div>
                      </details>
                    ) : null}
                    {message.reply && (
                      <button className="save-draft-link" type="button" onClick={() => onAddReview(message.reply!)}>
                        <ClipboardText size={14} /> Save draft for human review
                      </button>
                    )}
                  </div>
                </div>
              ),
            )}
            {sending && <div className="thinking-row"><span className="thinking-mark"><Sparkle size={15} weight="fill" /></span><span className="thinking-copy">Checking shop policies</span><span className="thinking-pips"><i /><i /><i /></span></div>}
          </div>
        )}
      </div>

      <form className="composer" onSubmit={(event) => { event.preventDefault(); onSend(); }}>
        <label className="sr-only" htmlFor={`message-${conversationNumber}`}>Write a customer message</label>
        <textarea
          id={`message-${conversationNumber}`}
          value={input}
          onChange={(event) => onInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onSend();
            }
          }}
          placeholder={language === "ur" ? "Roman Urdu ya English mein message likhein..." : "Write a customer message..."}
          rows={2}
          maxLength={600}
          disabled={sending}
        />
        <div className="composer-footer">
          <span><LockKey size={13} /> Sandbox only. No message is sent.</span>
          <div><small>{input.length}/600</small><button className="send-button" type="submit" disabled={!input.trim() || sending || input.length > 600} aria-label="Send test message">{sending ? <ArrowClockwise size={18} className="spin" /> : <PaperPlaneRight size={18} weight="fill" />}</button></div>
        </div>
      </form>
    </section>
  );
}

function ContextPanel({ reply, onNavigate }: { reply?: AgentReply; onNavigate: (page: Page) => void }) {
  return (
    <aside className="context-panel">
      <div className="context-heading"><span className="context-kicker">AGENT CONTEXT</span><h2>Show your work.</h2><p>Answers come from shop-approved information, not guesswork.</p></div>
      <div className="context-section">
        <div className="context-label"><span>RETRIEVED SOURCES</span><span>{reply?.sources.length ?? 0}</span></div>
        {reply?.sources.length ? reply.sources.map((source) => (
          <div className="context-source" key={source.id}><span className="document-icon"><FileText size={16} /></span><span><strong>{source.title}</strong><small>{source.group} policy</small></span><CheckCircle size={16} className="source-check" weight="fill" /></div>
        )) : <div className="context-empty">Sources will appear here after a policy question.</div>}
      </div>
      <div className="context-section order-test">
        <div className="context-label"><span>ORDER LOOKUP TEST</span><LockKey size={14} /></div>
        <p>Order details stay hidden until the customer verifies the phone on the order.</p>
        {demoOrders.slice(0, 2).map((order) => (
          <div className="test-order" key={order.id}><span><strong>{order.id}</strong><small>Demo verification code</small></span><code>{order.phoneLast4}</code></div>
        ))}
        <small className="test-warning">Local sample codes only. Never expose or store real OTPs in a browser app.</small>
      </div>
      <div className="context-section review-mode">
        <span className="review-shield"><ShieldCheck size={18} weight="fill" /></span>
        <div><strong>Human approval is on</strong><p>Drafts are never sent by this demo.</p></div>
      </div>
      <button className="text-link" type="button" onClick={() => onNavigate("knowledge")}>Explore shop knowledge <ArrowRight size={15} /></button>
    </aside>
  );
}

function KnowledgePage({
  query,
  group,
  policies: visiblePolicies,
  onQuery,
  onGroup,
  onAsk,
}: {
  query: string;
  group: string;
  policies: typeof policies;
  onQuery: (value: string) => void;
  onGroup: (value: string) => void;
  onAsk: (question: string) => void;
}) {
  const groups = ["All topics", ...new Set(policies.map((policy) => policy.group))];
  return (
    <section className="knowledge-page">
      <div className="knowledge-toolbar">
        <label className="search-field"><MagnifyingGlass size={18} /><span className="sr-only">Search shop policies</span><input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Search policies or keywords" /></label>
        <span className="knowledge-count">{visiblePolicies.length} of {policies.length} topics</span>
      </div>
      <div className="filter-pills" role="group" aria-label="Filter policy topics">
        {groups.map((item) => <button key={item} type="button" className={group === item ? "active" : ""} onClick={() => onGroup(item)}>{item}</button>)}
      </div>
      {visiblePolicies.length ? (
        <div className="policy-list">
          {visiblePolicies.map((policy, index) => (
            <article className="policy-row" key={policy.id}>
              <span className={`policy-number ${index % 2 ? "alternate" : ""}`}>{String(index + 1).padStart(2, "0")}</span>
              <div className="policy-main"><div className="policy-topline"><span>{policy.group}</span><span className="policy-state"><CheckCircle size={13} weight="fill" /> Published</span></div><h2>{policy.title}</h2><p>{policy.answerEn}</p><p className="roman-preview">{policy.answerUr}</p></div>
              <button
                className="policy-open"
                type="button"
                aria-label={`Try a question about ${policy.title}`}
                title={`Try a question about ${policy.title}`}
                onClick={() => onAsk(policyQuestions[policy.id] ?? policy.title)}
              ><ArrowRight size={17} /></button>
            </article>
          ))}
        </div>
      ) : <div className="empty-result"><MagnifyingGlass size={22} /><strong>No matching policies</strong><span>Try a different phrase or topic.</span></div>}
      <div className="knowledge-note"><Info size={17} /><span>Sample policies are included for this portfolio demo. Replace them with verified shop documents before using real customers.</span></div>
    </section>
  );
}

const policyQuestions: Record<string, string> = {
  returns: "Can I return an unused item?",
  "cash-on-delivery": "Can I pay cash on delivery for Rs 28,000?",
  "delivery-times": "How long does delivery to Lahore take?",
  "shipping-area": "Do you deliver outside Pakistan?",
  warranty: "What is the warranty on electronics?",
  exchanges: "Can I exchange a size?",
  "support-hours": "Is support open on Sunday?",
  privacy: "How do I request deletion of personal data?",
  installments: "Are three-month installments available?",
  loyalty: "How many loyalty points earn Rs 500 off?",
  "payment-safety": "Should I tell you my card PIN?",
};

function EvaluationPage({ results, running, onRun }: { results: EvaluationResult[]; running: boolean; onRun: () => void }) {
  const passed = results.filter((result) => result.passed).length;
  const groups = ["Grounded answer", "Roman Urdu", "Privacy and fallback"] as const;
  return (
    <section className="evaluation-page">
      <div className="eval-overview">
        <div className="eval-summary"><span className="eval-icon"><Flask size={21} /></span><div><span>LOCAL SCENARIO SUITE</span><strong>{passed}<small> / {results.length} passed</small></strong><p>Policy facts, bilingual support, and safe order handling.</p></div></div>
        <button className="button-primary" type="button" onClick={onRun} disabled={running}>{running ? <ArrowClockwise size={17} className="spin" /> : <ArrowClockwise size={17} />}{running ? "Running checks" : "Run checks"}</button>
      </div>
      <div className="eval-groups">
        {groups.map((group) => {
          const count = results.filter((result) => result.group === group).length;
          const groupPassed = results.filter((result) => result.group === group && result.passed).length;
          return <div key={group}><span>{group}</span><strong>{groupPassed}<small> / {count}</small></strong></div>;
        })}
      </div>
      <div className="eval-table-wrap">
        <table className="eval-table">
          <thead><tr><th>CHECK</th><th>TEST MESSAGE</th><th>RESULT</th><th>DETAIL</th></tr></thead>
          <tbody>{results.map((result) => (
            <tr key={result.id}>
              <td><code>{result.id}</code></td><td><span className="eval-question">{result.question}</span><small>{result.group}</small></td>
              <td><span className={`eval-state ${result.passed ? "passed" : "failed"}`}>{result.passed ? <CheckCircle size={15} weight="fill" /> : <XCircle size={15} weight="fill" />}{result.passed ? "Passed" : "Review"}</span></td>
              <td className="eval-finding">{result.finding}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="eval-disclaimer"><Info size={15} />These checks use deterministic sample questions. They are a starting benchmark, not a claim about production accuracy.</p>
    </section>
  );
}

function ReviewQueue({ items, onUpdate }: { items: ReviewItem[]; onUpdate: (id: number, status: ReviewItem["status"]) => void }) {
  const [filter, setFilter] = useState<ReviewItem["status"] | "All">("Waiting");
  const visible = filter === "All" ? items : items.filter((item) => item.status === filter);
  return (
    <section className="review-page">
      <div className="review-page-head">
        <div><h2>Drafts need a person</h2><p>Approving a draft changes its status in this sandbox only.</p></div>
        <div className="filter-pills compact-pills">{(["Waiting", "Approved", "Declined", "All"] as const).map((status) => <button key={status} type="button" className={filter === status ? "active" : ""} onClick={() => setFilter(status)}>{status}</button>)}</div>
      </div>
      {visible.length ? <div className="review-list">{visible.map((item) => (
        <article className="review-card" key={item.id}>
          <div className="review-card-head"><span className="review-card-icon"><ClipboardText size={18} /></span><span className={`review-status ${item.status.toLowerCase()}`}>{item.status}</span></div>
          <h3>{item.title}</h3><p className="review-reason">{item.reason}</p><div className="draft-preview"><span>DRAFT MESSAGE</span><p>{item.draft}</p></div>
          {item.status === "Waiting" ? <div className="review-actions"><button type="button" className="button-secondary" onClick={() => onUpdate(item.id, "Declined")}><X size={15} /> Decline</button><button type="button" className="button-primary" onClick={() => onUpdate(item.id, "Approved")}><Check size={16} /> Approve draft</button></div> : <p className="review-outcome"><Info size={15} /> Status recorded locally. No message was sent.</p>}
        </article>
      ))}</div> : <div className="empty-result"><ClipboardText size={23} /><strong>Nothing in this view</strong><span>New drafts you save will appear here.</span></div>}
      <div className="review-warning"><ShieldCheck size={18} /><span><strong>Approval is not delivery.</strong> WhatsApp Business is not connected, and this prototype cannot send customer messages.</span></div>
    </section>
  );
}

function SettingsPage({
  consent,
  theme,
  language,
  onConsent,
  onTheme,
  onLanguage,
}: {
  consent: boolean;
  theme: "light" | "dark";
  language: Language;
  onConsent: (value: boolean) => void;
  onTheme: () => void;
  onLanguage: (value: Language) => void;
}) {
  return (
    <section className="settings-page">
      <div className="settings-group">
        <div className="settings-group-title"><h2>Channel and consent</h2><p>External channels are deliberately disabled in this learning project.</p></div>
        <SettingRow icon={<WhatsappLogo size={19} />} title="WhatsApp Business" description="Not connected. All conversation tests stay on this device." value={<span className="setting-status muted-status">Not connected</span>} />
        <SettingRow icon={<ShieldCheck size={19} />} title="WhatsApp opt-in preference" description="Saved for a future WhatsApp connection. This local sandbox always answers." value={<Toggle checked={consent} onChange={onConsent} label="WhatsApp opt-in preference" />} />
        <SettingRow icon={<LockKey size={19} />} title="Order identity check" description="A matching phone code is required before sharing order status." value={<span className="setting-status locked-status"><LockKey size={13} /> Always on</span>} />
      </div>
      <div className="settings-group">
        <div className="settings-group-title"><h2>Assistant preferences</h2><p>These preferences are saved in this browser only.</p></div>
        <SettingRow icon={<ChatCenteredDots size={19} />} title="Reply language" description="Choose the language used for generated support replies." value={<div className="setting-choice"><button className={language === "en" ? "active" : ""} onClick={() => onLanguage("en")} type="button">English</button><button className={language === "ur" ? "active" : ""} onClick={() => onLanguage("ur")} type="button">Roman Urdu</button></div>} />
        <SettingRow icon={theme === "dark" ? <Moon size={19} /> : <Sun size={19} />} title="Appearance" description="Use a light or dark workspace." value={<button className="setting-status clickable-status" type="button" onClick={onTheme}>{theme === "dark" ? "Dark" : "Light"} theme</button>} />
      </div>
      <div className="settings-note"><Info size={18} /><p><strong>Before a real launch</strong><br />Add server-side authentication, verified WhatsApp opt-in, a protected order API, rate limits, audit logs, and a human-operated sending integration. Never place real customer data or OTPs in this browser prototype.</p></div>
    </section>
  );
}

function SettingRow({ icon, title, description, value }: { icon: ReactNode; title: string; description: string; value: ReactNode }) {
  return <div className="setting-row"><span className="setting-icon">{icon}</span><div className="setting-copy"><strong>{title}</strong><span>{description}</span></div><div className="setting-control">{value}</div></div>;
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return <button role="switch" aria-checked={checked} aria-label={label} type="button" className={`toggle ${checked ? "on" : ""}`} onClick={() => onChange(!checked)}><span /></button>;
}

export default App;
