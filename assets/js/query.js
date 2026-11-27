/* ===== Query helpers — table search/sort/paginate + CRM domain filters & metrics =====
   Ports React src/data/query.ts. Backs DataTable and dashboard/report metrics. */
(function (global) {
  // ---- Generic table helpers (search / sort / paginate) ----
  function getValue(row, key) {
    return key.split('.').reduce((o, k) => (o == null ? o : o[k]), row);
  }

  function searchRows(list, query, keys) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) =>
      keys.some((k) => {
        const v = getValue(row, k);
        return v != null && String(v).toLowerCase().includes(q);
      })
    );
  }

  function sortRows(list, key, dir) {
    if (!key) return list;
    const out = [...list];
    out.sort((a, b) => {
      const av = getValue(a, key);
      const bv = getValue(b, key);
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return dir === 'desc' ? bv - av : av - bv;
      const cmp = String(av).localeCompare(String(bv));
      return dir === 'desc' ? -cmp : cmp;
    });
    return out;
  }

  function paginate(list, page, perPage) {
    const start = (page - 1) * perPage;
    return list.slice(start, start + perPage);
  }

  function pageCount(total, perPage) {
    return Math.max(1, Math.ceil(total / perPage));
  }

  // ---- Contacts ----
  function searchContacts(list, query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  function filterContacts(list, f) {
    f = f || {};
    let out = list;
    if (f.query) out = searchContacts(out, f.query);
    if (f.status) out = out.filter((c) => c.status === f.status);
    if (f.tag) out = out.filter((c) => c.tags.includes(f.tag));
    if (f.owner) out = out.filter((c) => c.owner === f.owner);
    return out;
  }

  // ---- Deals ----
  function filterDeals(list, f) {
    f = f || {};
    let out = list;
    if (f.query) {
      const q = f.query.trim().toLowerCase();
      out = out.filter((d) => d.title.toLowerCase().includes(q));
    }
    if (f.stage) out = out.filter((d) => d.stage === f.stage);
    if (f.owner) out = out.filter((d) => d.owner === f.owner);
    return out;
  }

  function dealsByStage(list) {
    const out = {};
    for (const s of Data.STAGES) out[s.id] = [];
    for (const d of list) (out[d.stage] = out[d.stage] || []).push(d);
    return out;
  }

  function stageTotal(list, stage) {
    return list.filter((d) => d.stage === stage).reduce((sum, d) => sum + d.value, 0);
  }

  // ---- Derived dashboard metrics ----
  const OPEN_STAGES = ['lead', 'qualified', 'proposal', 'negotiation'];

  function computeMetrics(deals) {
    const open = deals.filter((d) => OPEN_STAGES.includes(d.stage));
    const won = deals.filter((d) => d.stage === 'won');
    const lost = deals.filter((d) => d.stage === 'lost');
    const closed = won.length + lost.length;
    return {
      pipelineValue: open.reduce((s, d) => s + d.value, 0),
      weightedValue: Math.round(open.reduce((s, d) => s + d.value * (d.probability / 100), 0)),
      openDeals: open.length,
      wonValue: won.reduce((s, d) => s + d.value, 0),
      conversionRate: closed === 0 ? 0 : Math.round((won.length / closed) * 100),
    };
  }

  function pendingTasks(activities) {
    return activities.filter((a) => a.status === 'open').length;
  }

  function funnelByStage(deals) {
    return Data.STAGES.filter((s) => s.id !== 'lost').map((s) => ({
      stage: s,
      count: deals.filter((d) => d.stage === s.id).length,
      value: deals.filter((d) => d.stage === s.id).reduce((sum, d) => sum + d.value, 0),
    }));
  }

  function isToday(iso) {
    const d = new Date(iso);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  }

  function companyName(companies, id) {
    if (id == null) return '—';
    const c = companies.find((co) => co.id === id);
    return c ? c.name : '—';
  }

  function contactName(contacts, id) {
    if (id == null) return '—';
    const c = contacts.find((co) => co.id === id);
    return c ? c.name : '—';
  }

  global.Query = {
    searchRows,
    sortRows,
    paginate,
    pageCount,
    searchContacts,
    filterContacts,
    filterDeals,
    dealsByStage,
    stageTotal,
    computeMetrics,
    pendingTasks,
    funnelByStage,
    isToday,
    companyName,
    contactName,
  };
})(window);
