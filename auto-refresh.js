(function () {
  let busy = false;
  const POLL_MS = 10000;

  function appVisible() {
    const app = document.getElementById('appView');
    return app && !app.classList.contains('hide') && document.visibilityState === 'visible';
  }

  function mapItem(r) {
    const module = r.module || currentModule;
    const rawDesc = r.desc || '';
    let desc = rawDesc;
    let condition = r.condition || '';
    if (module === 'market') {
      const m = rawDesc.match(/^【成色】([^\n]*)\n?/);
      if (m) {
        if (!condition) condition = m[1];
        desc = rawDesc.replace(/^【成色】[^\n]*\n?/, '');
      }
    }
    return {
      id: r.id,
      ownerName: r.ownerName || '',
      ownerId: r.ownerId || r.owner_id || '',
      title: r.title,
      type: r.type,
      category: r.category || '其他',
      place: r.place || '',
      time: r.time || '',
      desc,
      condition,
      image: r.image || '',
      claimQuestion: r.claimQuestion || '',
      needsAnswer: !!r.needsAnswer,
      isMine: !!r.isMine,
      reports: r.reports || 0,
      status: r.status,
      createdAt: r.createdAt || 0,
      module,
      price: r.price || '',
      contact: r.contact || ''
    };
  }

  async function poll() {
    if (busy) return;
    if (!appVisible()) return;
    if (typeof currentUser === 'undefined' || !currentUser) return;
    if (typeof currentModule === 'undefined' || typeof items === 'undefined') return;
    if (typeof cardHtml !== 'function' || typeof applyFilter !== 'function' || typeof render !== 'function') return;

    const list = document.getElementById('list');
    if (!list || list.querySelector('.skeleton-card')) return;

    const mod = currentModule;
    const token = localStorage.getItem('lf_token');
    busy = true;

    try {
      const res = await fetch('/api/items?module=' + encodeURIComponent(mod), {
        headers: token ? { Authorization: 'Bearer ' + token } : {},
        cache: 'no-store'
      });
      if (!res.ok) return;

      const data = await res.json().catch(() => null);
      if (!Array.isArray(data)) return;
      if (mod !== currentModule) return;

      const fresh = data.map(mapItem);
      const oldIds = new Set(items.map((x) => x.id));
      const newOnes = fresh.filter((x) => !oldIds.has(x.id));
      const removed = items.some((x) => !fresh.find((y) => y.id === x.id));
      const changed = fresh.some((x) => {
        const old = items.find((y) => y.id === x.id);
        return old && (
          old.title !== x.title ||
          old.status !== x.status ||
          old.price !== x.price ||
          old.desc !== x.desc ||
          old.image !== x.image
        );
      });

      if (!newOnes.length && !removed && !changed) return;

      items = fresh;

      if (list.querySelector('.load-error')) {
        render();
        return;
      }

      if (newOnes.length && !removed && !changed) {
        list.insertAdjacentHTML('afterbegin', newOnes.map(cardHtml).join(''));
        applyFilter();
        if (typeof toast === 'function') toast('有 ' + newOnes.length + ' 条新信息');
      } else {
        render();
      }
    } catch (e) {
    } finally {
      busy = false;
    }
  }

  setInterval(poll, POLL_MS);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') poll();
  });

  window.addEventListener('focus', poll);
})();
