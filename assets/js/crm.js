/* ===== CRM store — mirrors React useCrmStore. Persist key: "crm-data" =====
   Holds the mutable contacts/companies/deals/activities/notes collections and
   exposes CRUD + moveDealStage. Subscribe() lets pages re-render after a change. */
(function (global) {
  const STORAGE_KEY = 'crm-data';
  const PEOPLE = ['1500648767791-00dcc994a43e', '1494790108377-be9c29b29330', '1507003211169-0a1dd7228f2d', '1438761681033-6461ffad8d80', '1633332755192-727a05c4013d', '1573496359142-b8d87734a5a2'];
  function imgHash(s) { s = String(s); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function unsplash(id, w, h) { return `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=70&auto=format`; }
  const av = (seed) => unsplash(PEOPLE[imgHash('person-' + seed) % PEOPLE.length], 96, 96);

  let state = {
    contacts: clone(Data.CONTACTS),
    companies: clone(Data.COMPANIES),
    deals: clone(Data.DEALS),
    activities: clone(Data.ACTIVITIES),
    notes: clone(Data.NOTES),
  };

  const listeners = new Set();
  let seq = 1000;
  const nextId = () => ++seq;

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        state = {
          contacts: p.contacts || state.contacts,
          companies: p.companies || state.companies,
          deals: p.deals || state.deals,
          activities: p.activities || state.activities,
          notes: p.notes || state.notes,
        };
        // Keep generated ids above anything persisted.
        const maxId = Math.max(
          0,
          ...state.contacts.map((x) => x.id),
          ...state.companies.map((x) => x.id),
          ...state.deals.map((x) => x.id),
          ...state.activities.map((x) => x.id),
          ...state.notes.map((x) => x.id)
        );
        if (maxId >= seq) seq = maxId + 1;
      }
    } catch (_) {}
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function emit() {
    persist();
    listeners.forEach((cb) => cb(state));
  }

  function get() {
    return state;
  }
  function subscribe(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  const todayISO = () => new Date().toISOString().slice(0, 10);

  // ---- Contacts ----
  function addContact(c) {
    const id = nextId();
    const contact = { ...c, id, avatar: av(id), createdAt: todayISO() };
    state.contacts = [contact, ...state.contacts];
    emit();
    return contact;
  }
  function updateContact(id, patch) {
    state.contacts = state.contacts.map((c) => (c.id === id ? { ...c, ...patch } : c));
    emit();
  }
  function removeContact(id) {
    state.contacts = state.contacts.filter((c) => c.id !== id);
    emit();
  }

  // ---- Companies ----
  function addCompany(c) {
    const id = nextId();
    const company = { ...c, id, createdAt: todayISO() };
    state.companies = [company, ...state.companies];
    emit();
    return company;
  }
  function updateCompany(id, patch) {
    state.companies = state.companies.map((c) => (c.id === id ? { ...c, ...patch } : c));
    emit();
  }
  function removeCompany(id) {
    state.companies = state.companies.filter((c) => c.id !== id);
    emit();
  }

  // ---- Deals ----
  function addDeal(d) {
    const id = nextId();
    const deal = { ...d, id, createdAt: todayISO() };
    state.deals = [deal, ...state.deals];
    emit();
    return deal;
  }
  function updateDeal(id, patch) {
    state.deals = state.deals.map((d) => (d.id === id ? { ...d, ...patch } : d));
    emit();
  }
  function removeDeal(id) {
    state.deals = state.deals.filter((d) => d.id !== id);
    emit();
  }
  // Kanban: move a deal to a new stage, syncing the suggested probability.
  function moveDealStage(id, stage) {
    state.deals = state.deals.map((d) =>
      d.id === id ? { ...d, stage, probability: Data.getStage(stage).probability } : d
    );
    emit();
  }

  // ---- Activities / tasks ----
  function addActivity(a) {
    const id = nextId();
    const activity = { ...a, id };
    state.activities = [activity, ...state.activities];
    emit();
    return activity;
  }
  function updateActivity(id, patch) {
    state.activities = state.activities.map((a) => (a.id === id ? { ...a, ...patch } : a));
    emit();
  }
  function toggleActivity(id) {
    state.activities = state.activities.map((a) =>
      a.id === id ? { ...a, status: a.status === 'done' ? 'open' : 'done' } : a
    );
    emit();
  }
  function removeActivity(id) {
    state.activities = state.activities.filter((a) => a.id !== id);
    emit();
  }

  // ---- Notes ----
  function addNote(n) {
    const id = nextId();
    const note = { ...n, id, createdAt: new Date().toISOString() };
    state.notes = [note, ...state.notes];
    emit();
    return note;
  }

  function reset() {
    state = {
      contacts: clone(Data.CONTACTS),
      companies: clone(Data.COMPANIES),
      deals: clone(Data.DEALS),
      activities: clone(Data.ACTIVITIES),
      notes: clone(Data.NOTES),
    };
    emit();
  }

  load();

  global.CRM = {
    get,
    subscribe,
    addContact,
    updateContact,
    removeContact,
    addCompany,
    updateCompany,
    removeCompany,
    addDeal,
    updateDeal,
    removeDeal,
    moveDealStage,
    addActivity,
    updateActivity,
    toggleActivity,
    removeActivity,
    addNote,
    reset,
  };
})(window);
