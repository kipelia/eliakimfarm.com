import { useEffect, useMemo, useState } from 'react';
import { auth, api } from './lib/platform';
import {
  Beef,
  Droplets,
  HeartPulse,
  CalendarDays,
  Package,
  Wallet,
  Plus,
  LogIn,
  LogOut,
  ShieldCheck,
  Search,
  Trash2,
  Menu,
  X,
  Sprout,
  ArrowUpRight,
  ChevronRight,
  ClipboardList,
  Leaf,
  Milk,
  CalendarCheck,
  CircleUserRound,
  Bot,
  Send,
  Sparkles,
  MessageCircle,
} from 'lucide-react';

const tabs = [
  ['herd', 'Herd', Beef, 'Livestock register'],
  ['milk', 'Milk', Droplets, 'Daily milk collection'],
  ['breeding', 'Breeding', CalendarDays, 'Breeding and calving'],
  ['health', 'Animal health', HeartPulse, 'Health and treatment'],
  ['inventory', 'Inventory', Package, 'Feed and farm supplies'],
  ['finance', 'Finance', Wallet, 'Income and expenses'],
];

const dateLabel = new Intl.DateTimeFormat('en-KE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function App() {
  const [user, U] = useState(null);
  const [ready, R] = useState(false);
  const [kind, K] = useState('herd');
  const [rows, S] = useState([]);
  const [busy, B] = useState(false);
  const [err, E] = useState('');
  const [search, Q] = useState('');
  const [show, F] = useState(false);
  const [menuOpen, M] = useState(false);
  const [name, N] = useState('');
  const [tag, T] = useState('');
  const [date, D] = useState(new Date().toISOString().slice(0, 10));
  const [qty, V] = useState('');
  const [unit, W] = useState('');
  const [amount, A] = useState('');
  const [notes, Z] = useState('');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState('');

  const admin = user && (user.role === 'owner' || user.role === 'admin');

  useEffect(() => {
    auth.getUser()
      .then(x => {
        U(x);
        R(true);
      })
      .catch(e => {
        E(e.message);
        R(true);
      });
  }, []);

  async function load() {
    if (!ready) return;
    B(true);
    try {
      const x = await api.get('/api/records', { params: { kind } });
      S(x.data.records || []);
      E('');
    } catch (e) {
      E('Unable to load records. Please retry.');
    } finally {
      B(false);
    }
  }

  useEffect(() => {
    load();
  }, [ready, user, kind]);

  async function login() {
    try {
      await auth.signInWithRedirect();
    } catch (e) {
      E(e.message || 'Sign-in failed');
    }
  }

  async function save(e) {
    e.preventDefault();
    if (!name.trim()) return E('Name is required');
    try {
      await api.post('/api/records', {
        kind,
        record: { name, tag, date, quantity: qty, unit, amount, notes },
      });
      F(false);
      N('');
      T('');
      V('');
      W('');
      A('');
      Z('');
      await load();
    } catch (e) {
      E('Only the farm administrator can save records.');
    }
  }

  async function del(id) {
    if (!confirm('Delete this entry?')) return;
    try {
      await api.delete('/api/records/' + encodeURIComponent(id));
      await load();
    } catch (e) {
      E('Only the administrator can delete records.');
    }
  }

  async function sendChat(message = chatInput) {
    if (!user) {
      setChatError('Sign in through Admin Login to use the AI assistant.');
      return;
    }
    const content = message.trim();
    if (!content || chatBusy) return;
    const nextMessages = [...chatMessages, { role: 'user', content }];
    setChatMessages(nextMessages);
    setChatInput('');
    setChatError('');
    setChatBusy(true);
    try {
      const result = await api.post('/api/assistant/chat', {
        messages: nextMessages.slice(-12),
      });
      setChatMessages(current => [...current, { role: 'assistant', content: result.data.answer }]);
    } catch (e) {
      setChatError('The assistant could not respond. Check your connection and try again.');
    } finally {
      setChatBusy(false);
    }
  }

  const active = tabs.find(t => t[0] === kind) || tabs[0];
  const filtered = useMemo(
    () => rows.filter(x => JSON.stringify(x).toLowerCase().includes(search.toLowerCase())),
    [rows, search]
  );
  const totalAmount = rows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);

  if (!ready) {
    return (
      <div className="loading-screen">
        <div className="loading-mark"><Leaf size={23} /></div>
        <span>Preparing your farm workspace</span>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {menuOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => M(false)} />}
      <aside className={menuOpen ? 'sidebar is-open' : 'sidebar'}>
        <div className="sidebar-brand">
          <span className="brand-symbol"><Sprout size={23} /></span>
          <div><strong>Eliakim Dairy</strong><small>Farm management</small></div>
          <button className="sidebar-close" aria-label="Close menu" onClick={() => M(false)}><X size={18} /></button>
        </div>
        <div className="farm-switcher">
          <span className="farm-avatar"><Beef size={18} /></span>
          <span><b>My farm</b><small>Farm workspace</small></span>
          <ChevronRight size={16} />
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav">
          {tabs.map(([key, label, Icon, description]) => (
            <button
              className={kind === key ? 'nav-item active' : 'nav-item'}
              onClick={() => { K(key); M(false); Q(''); }}
              key={key}
              title={description}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{label}</span>
              {kind === key && <span className="active-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon"><Leaf size={17} /></span>
            <b>Small steps, strong herds.</b>
            <p>Keep your records up to date to make informed farm decisions.</p>
          </div>
          <div className="profile-row">
            <span className="profile-avatar"><CircleUserRound size={19} /></span>
            <span className="profile-copy"><b>{admin ? 'Administrator' : user ? 'Viewer access' : 'Public access'}</b><small>{user ? (user.email || user.name) : 'Read-only farm records'}</small></span>
            {user && <button className="icon-button signout" title="Sign out" aria-label="Sign out" onClick={async () => { await auth.signOut(); U(null); S([]); }}><LogOut size={17} /></button>}
          </div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="menu-button" aria-label="Open navigation" onClick={() => M(true)}><Menu size={21} /></button>
            <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><b>{active[1]}</b></div>
          </div>
          <div className="topbar-right">
            <span className="status-pill"><i /> All systems normal</span>
            <span className="topbar-date">{dateLabel.format(new Date())}</span>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <span className="eyebrow">YOUR FARM, WELL MANAGED</span>
              <h1>{kind === 'herd' ? 'A good day starts here.' : active[1] + ' overview'}</h1>
              <p>Keep the important details together. One record at a time.</p>
            </div>
            <div className="date-chip"><CalendarCheck size={16} /><span>{new Date().toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
          </section>

          <section className="feature-panel">
            <div className="feature-copy">
              <span className="feature-kicker"><span /> THE DAILY FARM ROUTINE</span>
              <h2>Care for the herd.<br /><em>Keep the details.</em></h2>
              <p>From animal records to milk yields, give every part of your farm the attention it deserves.</p>
              <button className="feature-button" disabled={!admin} onClick={() => F(true)}><Plus size={17} /> Add a new record <ArrowUpRight size={15} /></button>
            </div>
            <div className="feature-photo">
              <img src="/resources/dairy-pasture.webp" alt="Dairy cows grazing in a green pasture" />
              <div className="photo-caption"><span className="photo-caption-icon"><Sprout size={15} /></span><span><b>Thoughtful farm keeping</b><small>Every detail has its place</small></span></div>
            </div>
          </section>

          <section className="farm-image-gallery" aria-label="Dairy farm gallery">
            <article className="farm-gallery-card">
              <img src="/resources/dairy-milking.webp" alt="Dairy cows lined up in a milking parlour" />
              <div className="farm-gallery-caption"><span className="eyebrow">MILK PRODUCTION</span><h3>Consistent milking routines</h3><p>Keep daily milk collection and production records organised.</p></div>
            </article>
            <article className="farm-gallery-card guide-gallery-card">
              <img src="/resources/dairy-farm-guide.webp" alt="Illustrated guide to starting a dairy farm" />
              <div className="farm-gallery-caption"><span className="eyebrow">FARM KNOWLEDGE</span><h3>Build a stronger dairy farm</h3><p>Use practical farm guidance to support better daily decisions.</p></div>
            </article>
          </section>

          <section className="summary-grid" aria-label="Farm summary">
            <article className="summary-card">
              <span className="summary-icon sage"><ClipboardList size={19} /></span>
              <div className="summary-text"><span>RECORDS IN THIS SECTION</span><strong>{rows.length.toLocaleString()}</strong><small>Saved entries</small></div>
              <span className="summary-corner"><ArrowUpRight size={16} /></span>
            </article>
            <article className="summary-card">
              <span className="summary-icon sand"><Wallet size={19} /></span>
              <div className="summary-text"><span>RECORDED AMOUNTS</span><strong>{totalAmount.toLocaleString('en-KE', { maximumFractionDigits: 0 })}</strong><small>Value in KES, this section</small></div>
              <span className="summary-corner"><ArrowUpRight size={16} /></span>
            </article>
            <article className="summary-card">
              <span className="summary-icon pale"><ShieldCheck size={19} /></span>
              <div className="summary-text"><span>ACCESS LEVEL</span><strong className="access-value">{admin ? 'Administrator' : 'Viewer'}</strong><small>{admin ? 'Record management enabled' : 'Read-only access'}</small></div>
              <span className="summary-corner"><ShieldCheck size={16} /></span>
            </article>
          </section>

          <section className="records-panel">
            <div className="records-heading">
              <div className="records-title">
                <span className="eyebrow">YOUR FARM LEDGER</span>
                <h2>{active[1]} records</h2>
                <p>{active[3]}. Search and review your saved entries.</p>
              </div>
              <div className="records-actions">
                <label className="search-field"><Search size={17} /><input value={search} onChange={e => Q(e.target.value)} placeholder="Search records..." /><kbd>/</kbd></label>
                <button className="primary-button add-record" disabled={!admin} onClick={() => F(true)}><Plus size={17} /> Add record</button>
              </div>
            </div>

            {err && <div className="notice error-notice">{err}<button onClick={() => E('')} aria-label="Dismiss message"><X size={16} /></button></div>}

            {busy ? (
              <div className="empty-state"><span className="empty-icon"><Leaf size={22} /></span><b>Loading your records</b><p>Please wait while the ledger is updated.</p></div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon"><ClipboardList size={23} /></span>
                <b>{search ? 'No matching records' : 'A fresh page for this section'}</b>
                <p>{search ? 'Try a different name, reference or keyword.' : admin ? 'There are no entries here yet. Add your first record when you are ready.' : 'The farm administrator has not added entries here yet.'}</p>
                {admin && !search && <button className="secondary-button" onClick={() => F(true)}><Plus size={16} /> Create first record</button>}
              </div>
            ) : (
              <div className="table-scroll">
                <table className="records-table">
                  <thead><tr><th>NAME / DETAILS</th><th>DATE</th><th>QUANTITY</th><th>AMOUNT (KES)</th><th>NOTES</th>{admin && <th aria-label="Actions" />}</tr></thead>
                  <tbody>
                    {filtered.map(r => (
                      <tr key={r.id}>
                        <td><div className="record-name"><span className="record-mark"><Leaf size={15} /></span><span><b>{r.name}</b><small>{r.tag || 'No reference added'}</small></span></div></td>
                        <td>{r.date || 'Not dated'}</td>
                        <td>{r.quantity ? r.quantity + ' ' + (r.unit || '') : '—'}</td>
                        <td>{r.amount ? 'KES ' + Number(r.amount).toLocaleString('en-KE') : '—'}</td>
                        <td className="notes-cell">{r.notes || '—'}</td>
                        {admin && <td><button className="delete-button" title="Delete record" aria-label={'Delete ' + r.name} onClick={() => del(r.id)}><Trash2 size={16} /></button></td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="records-footer"><span>Showing <b>{filtered.length}</b> of <b>{rows.length}</b> records</span><span className="protected-label"><ShieldCheck size={15} /> Protected farm ledger</span></div>
          </section>

          <footer className="page-footer"><span>© {new Date().getFullYear()} Eliakim Dairy</span><span>Made for the everyday work of farming.</span></footer>
        </div>
      </main>

      <button
        className={admin ? 'admin-float admin-float-active' : 'admin-float'}
        onClick={async () => {
          if (!user) {
            await login();
          } else {
            await auth.signOut();
            U(null);
            S([]);
          }
        }}
        aria-label={admin ? 'Sign out of administrator account' : user ? 'Sign out of viewer account' : 'Administrator sign in'}
        title={admin ? 'Administrator active. Click to sign out.' : user ? 'Signed in as viewer. Click to sign out.' : 'Administrator sign in'}
      >
        {admin ? <ShieldCheck size={18} /> : <LogIn size={18} />}
        <span>{admin ? 'Admin active' : user ? 'Sign out' : 'Admin login'}</span>
      </button>

      <a
        className="whatsapp-float"
        href="https://wa.me/254745931715?text=Hello%20Eliakim%20Dairy%2C%20I%20need%20assistance."
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Eliakim Dairy on WhatsApp"
        title="Chat with us on WhatsApp: 0745 931 715"
      >
        <MessageCircle size={20} />
        <span>WhatsApp</span>
      </a>

      <button
        className={assistantOpen ? 'assistant-launcher assistant-launcher-open' : 'assistant-launcher'}
        onClick={() => setAssistantOpen(open => !open)}
        aria-label={assistantOpen ? 'Close Eliakim AI assistant' : 'Open Eliakim AI assistant'}
        title="Ask Eliakim AI"
      >
        {assistantOpen ? <X size={21} /> : <MessageCircle size={22} />}
        {!assistantOpen && <span className="assistant-launcher-label">Ask Eliakim AI</span>}
      </button>

      {assistantOpen && (
        <section className="assistant-panel" aria-label="Eliakim AI chat assistant">
          <header className="assistant-header">
            <span className="assistant-avatar"><Bot size={20} /></span>
            <div className="assistant-heading-copy">
              <strong>Eliakim AI</strong>
              <small><i /> Dairy farm assistant</small>
            </div>
            <button className="assistant-close" onClick={() => setAssistantOpen(false)} aria-label="Close assistant"><X size={18} /></button>
          </header>
          <div className="assistant-context-note"><Sparkles size={14} /> Answers using your farm records and dairy guidance.</div>
          <div className="assistant-messages" aria-live="polite">
            {chatMessages.length === 0 ? (
              <div className="assistant-welcome">
                <span className="assistant-welcome-icon"><Sprout size={22} /></span>
                <strong>How can I help with your farm?</strong>
                <p>Ask about milk production, herd records, animal health, breeding, feed, inventory or farm finances.</p>
                <div className="assistant-suggestions">
                  {['Summarise my farm records', 'How can I improve milk production?', 'What should I record for animal health?'].map(item => (
                    <button key={item} onClick={() => sendChat(item)} disabled={chatBusy}>{item}<ChevronRight size={14} /></button>
                  ))}
                </div>
              </div>
            ) : chatMessages.map((item, index) => (
              <div className={item.role === 'user' ? 'chat-message user-message' : 'chat-message ai-message'} key={index}>
                {item.role === 'assistant' && <span className="chat-message-icon"><Bot size={14} /></span>}
                <p>{item.content}</p>
              </div>
            ))}
            {chatBusy && <div className="chat-typing"><span /><span /><span /> Eliakim AI is thinking</div>}
          </div>
          {chatError && <div className="assistant-error" role="alert">{chatError}</div>}
          <form className="assistant-compose" onSubmit={event => { event.preventDefault(); sendChat(); }}>
            <textarea
              rows={2}
              value={chatInput}
              onChange={event => setChatInput(event.target.value)}
              placeholder="Ask a dairy farming question..."
              aria-label="Message Eliakim AI"
              maxLength={2000}
            />
            <button type="submit" disabled={!chatInput.trim() || chatBusy} aria-label="Send message"><Send size={17} /></button>
          </form>
          <div className="assistant-disclaimer">AI can make mistakes. Verify important animal health decisions with a qualified veterinary professional.</div>
        </section>
      )}

      {show && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) F(false); }}>
          <form className="record-modal" onSubmit={save}>
            <div className="modal-heading">
              <div><span className="eyebrow">FARM LEDGER</span><h2>Add {active[1].toLowerCase()} record</h2><p>Enter the details below. You can update your records as work progresses.</p></div>
              <button type="button" className="modal-close" aria-label="Close form" onClick={() => F(false)}><X size={19} /></button>
            </div>
            <label className="form-field full-field">Name or description<input required value={name} onChange={e => N(e.target.value)} placeholder="e.g. Cow 024 or morning milk collection" /></label>
            <div className="form-grid">
              <label className="form-field">Tag / reference<input value={tag} onChange={e => T(e.target.value)} placeholder="Animal ID or reference" /></label>
              <label className="form-field">Date<input type="date" value={date} onChange={e => D(e.target.value)} /></label>
              <label className="form-field">Quantity / yield<input type="number" step="any" value={qty} onChange={e => V(e.target.value)} placeholder="0.00" /></label>
              <label className="form-field">Unit<input value={unit} onChange={e => W(e.target.value)} placeholder="Litres, kg, doses..." /></label>
              <label className="form-field full-field">Amount in KES<input type="number" step="any" value={amount} onChange={e => A(e.target.value)} placeholder="0.00" /></label>
            </div>
            <label className="form-field full-field">Notes<textarea rows={3} value={notes} onChange={e => Z(e.target.value)} placeholder="Add any useful details..." /></label>
            <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => F(false)}>Cancel</button><button className="primary-button"><Plus size={16} /> Save record</button></div>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
