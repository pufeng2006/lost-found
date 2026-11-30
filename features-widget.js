(function () {
  'use strict';

  if (window.__lfFeaturesWidgetLoaded) return;
  window.__lfFeaturesWidgetLoaded = true;

  var API = '/features';
  var FEATURES_ADMIN_KEY = 'lf_features_admin';
  var features = [];
  var publicListEl = null;
  var publicEmptyEl = null;
  var modal = null;
  var adminLoginEl = null;
  var adminBodyEl = null;
  var adminListEl = null;
  var adminFab = null;
  var toastTimer = null;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function injectStyle() {
    if (document.getElementById('lf-features-style')) return;
    var style = document.createElement('style');
    style.id = 'lf-features-style';
    style.textContent = [
      '.lf-auth-wrap{flex-direction:column!important;gap:14px!important;justify-content:center!important}',
      '.lf-upcoming{width:100%;max-width:390px;background:#fff;border:1px solid #e5e7eb;border-radius:16px;box-shadow:0 4px 18px rgba(15,23,42,.06);padding:12px 13px 13px;font-family:inherit;color:#1f2937}',
      '.lf-upcoming-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:9px}',
      '.lf-upcoming-title{display:flex;align-items:center;gap:5px;font-size:13px;font-weight:800;color:#334155}',
      '.lf-upcoming-dot{font-size:14px;line-height:1}',
      '.lf-upcoming-gear{background:none;border:0;font-size:14px;line-height:1;padding:3px 5px;border-radius:8px;color:#94a3b8;cursor:pointer;font-family:inherit}',
      '.lf-upcoming-gear:hover{background:#f1f5f9;color:#2563eb}',
      '.lf-upcoming-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:6px}',
      '.lf-feature{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 4px;background:#f8fafc;border:1px solid #eef2f7;border-radius:11px;text-align:center}',
      '.lf-feature-icon{font-size:20px;line-height:1}',
      '.lf-feature-name{font-size:10.5px;line-height:1.3;color:#475569;word-break:break-word}',
      '.lf-upcoming-empty{font-size:11px;color:#94a3b8;text-align:center;padding:8px 0 4px;line-height:1.5}',
      '.lf-modal{position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:99998;display:flex;align-items:center;justify-content:center;padding:16px}',
      '.lf-hide{display:none!important}',
      '.lf-modal-box{width:100%;max-width:420px;max-height:88vh;overflow:auto;background:#fff;border-radius:18px;padding:16px;box-shadow:0 20px 60px rgba(0,0,0,.25);font-family:inherit}',
      '.lf-modal-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}',
      '.lf-modal-title{font-size:15px;font-weight:800;color:#1f2937}',
      '.lf-modal-close{background:#f1f5f9;border:0;width:30px;height:30px;border-radius:50%;font-size:20px;line-height:1;color:#64748b;cursor:pointer}',
      '.lf-login-tip{font-size:12px;color:#64748b;line-height:1.6;margin:0 0 10px}',
      '.lf-input{width:100%;padding:10px 11px;font-size:14px;border:1px solid #e5e7eb;border-radius:10px;outline:none;margin-bottom:9px;font-family:inherit;background:#fff;color:#1f2937}',
      '.lf-input:focus{border-color:#2563eb}',
      '.lf-btn{width:100%;padding:11px;border:0;border-radius:10px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit}',
      '.lf-btn-primary{background:#2563eb;color:#fff}',
      '.lf-btn:disabled{opacity:.6}',
      '.lf-admin-body{margin-top:4px}',
      '.lf-add-form{background:#f8fafc;border:1px solid #eef2f7;border-radius:12px;padding:10px;margin-bottom:10px}',
      '.lf-add-row{display:flex;gap:7px;margin-bottom:7px}',
      '.lf-icon-input{width:62px;flex:0 0 62px;margin-bottom:0;text-align:center}',
      '.lf-name-input{flex:1;margin-bottom:0}',
      '.lf-emoji-row{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px}',
      '.lf-emoji{width:30px;height:30px;border:1px solid #e5e7eb;background:#fff;border-radius:8px;font-size:15px;line-height:1;cursor:pointer;padding:0}',
      '.lf-add-btn{margin-top:0}',
      '.lf-admin-hint{font-size:10.5px;color:#94a3b8;line-height:1.5;margin:0 0 8px;text-align:center}',
      '.lf-admin-list{display:flex;flex-direction:column;gap:6px}',
      '.lf-admin-item{display:flex;align-items:center;gap:8px;padding:8px 9px;border:1px solid #eef2f7;border-radius:10px;background:#fff}',
      '.lf-admin-icon{font-size:18px;line-height:1}',
      '.lf-admin-name{flex:1;font-size:13px;color:#334155;word-break:break-word}',
      '.lf-del-btn{border:1px solid #fecaca;background:#fef2f2;color:#ef4444;border-radius:8px;padding:5px 9px;font-size:11px;cursor:pointer;font-family:inherit;white-space:nowrap}',
      '.lf-del-btn.lf-del-confirm{background:#ef4444;color:#fff;border-color:#ef4444}',
      '.lf-admin-empty{font-size:12px;color:#94a3b8;text-align:center;padding:14px 0}',
      '.lf-admin-fab{position:fixed;right:14px;bottom:calc(18px + env(safe-area-inset-bottom, 0px));z-index:99997;border:0;border-radius:999px;background:#2563eb;color:#fff;font-size:12px;font-weight:700;padding:10px 14px;box-shadow:0 8px 22px rgba(37,99,235,.4);cursor:pointer;font-family:inherit}',
      '.lf-toast{position:fixed;left:50%;bottom:84px;transform:translate(-50%,10px);background:rgba(15,23,42,.92);color:#fff;font-size:12px;padding:9px 14px;border-radius:10px;z-index:99999;opacity:0;pointer-events:none;transition:.2s;max-width:88%;text-align:center}',
      '.lf-toast.lf-toast-show{opacity:1;transform:translate(-50%,0)}',
      '@media(max-width:360px){.lf-upcoming{padding:10px}.lf-feature-icon{font-size:18px}.lf-feature-name{font-size:10px}}'
    ].join('');
    document.head.appendChild(style);
  }

  function normalizeAuth(obj) {
    if (!obj || typeof obj !== 'object') return null;
    var account = obj.account || obj.admin_account || obj.username || '';
    var password = obj.password || obj.admin_password || '';
    if (!account || !password) return null;
    return { account: String(account), password: String(password) };
  }

  function getAdminAuth() {
    try {
      var own = normalizeAuth(JSON.parse(sessionStorage.getItem(FEATURES_ADMIN_KEY) || 'null'));
      if (own) return own;
    } catch (e) {}
    try {
      var app = normalizeAuth(JSON.parse(sessionStorage.getItem('admin_auth') || 'null'));
      if (app) return app;
    } catch (e) {}
    return null;
  }

  function saveAdminAuth(auth) {
    try {
      sessionStorage.setItem(FEATURES_ADMIN_KEY, JSON.stringify(auth));
    } catch (e) {}
  }

  async function post(payload) {
    var res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store'
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok || !data.ok) throw new Error(data.error || '操作失败');
    return data;
  }

  function renderPublic(list) {
    if (!publicListEl) return;
    publicListEl.textContent = '';
    if (!list || !list.length) {
      if (publicEmptyEl) {
        publicEmptyEl.style.display = 'block';
        publicEmptyEl.textContent = '还没有添加内容，敬请期待…';
      }
      return;
    }
    if (publicEmptyEl) publicEmptyEl.style.display = 'none';
    list.forEach(function (f) {
      var item = el('div', 'lf-feature');
      item.appendChild(el('span', 'lf-feature-icon', f.icon || '✨'));
      item.appendChild(el('span', 'lf-feature-name', f.name || ''));
      publicListEl.appendChild(item);
    });
  }

  async function loadPublic() {
    if (!publicListEl) return;
    try {
      var res = await fetch(API + '?t=' + Date.now(), { cache: 'no-store' });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.ok) throw new Error(data.error || '加载失败');
      features = data.features || [];
      renderPublic(features);
    } catch (e) {
      if (publicEmptyEl) {
        publicEmptyEl.style.display = 'block';
        publicEmptyEl.textContent = '开发功能暂时加载失败，稍后自动重试';
      }
    }
  }

  function buildWidget() {
    var box = el('section', 'lf-upcoming');
    box.setAttribute('aria-label', '正在开发的功能');

    var head = el('div', 'lf-upcoming-head');
    var title = el('div', 'lf-upcoming-title');
    title.appendChild(el('span', 'lf-upcoming-dot', '🚧'));
    title.appendChild(el('span', '', '正在开发的功能'));

    var gear = el('button', 'lf-upcoming-gear', '⚙️');
    gear.type = 'button';
    gear.title = '管理开发功能';
    gear.setAttribute('aria-label', '管理开发功能');
    gear.addEventListener('click', openManager);

    head.appendChild(title);
    head.appendChild(gear);

    publicListEl = el('div', 'lf-upcoming-list');
    publicEmptyEl = el('div', 'lf-upcoming-empty', '加载中…');

    box.appendChild(head);
    box.appendChild(publicListEl);
    box.appendChild(publicEmptyEl);
    return box;
  }

  function mountWidget() {
    if (document.querySelector('.lf-upcoming')) return true;

    var card = document.querySelector('.auth-card');
    if (card && card.parentElement) {
      var wrap = card.parentElement;
      wrap.classList.add('lf-auth-wrap');
      wrap.appendChild(buildWidget());
      loadPublic();
      return true;
    }

    var authView = document.querySelector('#authView');
    if (authView) {
      authView.appendChild(buildWidget());
      loadPublic();
      return true;
    }

    return false;
  }

  function buildModal() {
    if (modal) return;

    modal = el('div', 'lf-modal lf-hide');
    modal.id = 'lfFeaturesModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');

    var box = el('div', 'lf-modal-box');
    var head = el('div', 'lf-modal-head');
    var title = el('div', 'lf-modal-title', '⚙️ 管理 · 正在开发的功能');

    var close = el('button', 'lf-modal-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', '关闭');
    close.addEventListener('click', closeManager);

    head.appendChild(title);
    head.appendChild(close);

    adminLoginEl = el('div', 'lf-login');
    adminLoginEl.appendChild(el('p', 'lf-login-tip', '输入管理员账号和密码，就可以添加或删除“正在开发的功能”。'));

    var acc = el('input', 'lf-input');
    acc.type = 'text';
    acc.placeholder = '管理员账号';
    acc.autocomplete = 'off';
    acc.spellcheck = false;

    var pwd = el('input', 'lf-input');
    pwd.type = 'password';
    pwd.placeholder = '管理员密码';

    var loginBtn = el('button', 'lf-btn lf-btn-primary', '进入管理');
    loginBtn.type = 'button';
    loginBtn.addEventListener('click', function () {
      doLogin(acc.value.trim(), pwd.value, loginBtn);
    });
    pwd.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') doLogin(acc.value.trim(), pwd.value, loginBtn);
    });

    adminLoginEl.appendChild(acc);
    adminLoginEl.appendChild(pwd);
    adminLoginEl.appendChild(loginBtn);

    adminBodyEl = el('div', 'lf-admin-body lf-hide');

    var form = el('div', 'lf-add-form');
    var row = el('div', 'lf-add-row');

    var iconInput = el('input', 'lf-input lf-icon-input');
    iconInput.type = 'text';
    iconInput.maxLength = 8;
    iconInput.placeholder = '图标';

    var nameInput = el('input', 'lf-input lf-name-input');
    nameInput.type = 'text';
    nameInput.maxLength = 30;
    nameInput.placeholder = '功能名称，如：拼车搭子';

    row.appendChild(iconInput);
    row.appendChild(nameInput);

    var emojiRow = el('div', 'lf-emoji-row');
    ['❤️', '🚗', '🏔️', '💼', '🏋️', '🎮', '📚', '☕'].forEach(function (emoji) {
      var b = el('button', 'lf-emoji', emoji);
      b.type = 'button';
      b.title = '使用这个图标';
      b.addEventListener('click', function () {
        iconInput.value = emoji;
      });
      emojiRow.appendChild(b);
    });

    var addBtn = el('button', 'lf-btn lf-btn-primary lf-add-btn', '发布');
    addBtn.type = 'button';
    addBtn.addEventListener('click', function () {
      addFeature(iconInput, nameInput, addBtn);
    });
    nameInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') addFeature(iconInput, nameInput, addBtn);
    });

    form.appendChild(row);
    form.appendChild(emojiRow);
    form.appendChild(addBtn);

    adminListEl = el('div', 'lf-admin-list');

    adminBodyEl.appendChild(form);
    adminBodyEl.appendChild(el('div', 'lf-admin-hint', '发布后所有人打开页面都会看到；删除后对应图标会消失。'));
    adminBodyEl.appendChild(adminListEl);

    box.appendChild(head);
    box.appendChild(adminLoginEl);
    box.appendChild(adminBodyEl);
    modal.appendChild(box);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeManager();
    });

    document.body.appendChild(modal);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.classList.contains('lf-hide')) closeManager();
    });
  }

  function openManager() {
    buildModal();
    modal.classList.remove('lf-hide');

    var auth = getAdminAuth();
    if (!auth) {
      showLogin();
      return;
    }

    showAdmin();
    verifyAndLoad(auth);
  }

  function closeManager() {
    if (modal) modal.classList.add('lf-hide');
  }

  function showLogin() {
    adminLoginEl.classList.remove('lf-hide');
    adminBodyEl.classList.add('lf-hide');
  }

  function showAdmin() {
    adminLoginEl.classList.add('lf-hide');
    adminBodyEl.classList.remove('lf-hide');
  }

  async function verifyAndLoad(auth) {
    try {
      var data = await post({
        action: 'verify',
        account: auth.account,
        password: auth.password
      });
      features = data.features || [];
      renderAdminList(features);
      showAdmin();
    } catch (e) {
      showLogin();
      toast(e.message || '管理员登录已失效，请重新输入');
    }
  }

  async function doLogin(account, password, btn) {
    if (!account || !password) {
      toast('请填写管理员账号和密码');
      return;
    }
    btn.disabled = true;
    btn.textContent = '验证中…';
    try {
      var data = await post({
        action: 'verify',
        account: account,
        password: password
      });
      saveAdminAuth({ account: account, password: password });
      features = data.features || [];
      renderAdminList(features);
      showAdmin();
      updateAdminFab();
      toast('已进入管理模式');
    } catch (e) {
      toast(e.message || '管理员账号或密码不对');
    } finally {
      btn.disabled = false;
      btn.textContent = '进入管理';
    }
  }

  function renderAdminList(list) {
    if (!adminListEl) return;
    adminListEl.textContent = '';

    if (!list || !list.length) {
      adminListEl.appendChild(el('div', 'lf-admin-empty', '还没有功能，上面添加一个吧'));
      return;
    }

    list.forEach(function (f) {
      var row = el('div', 'lf-admin-item');
      row.appendChild(el('span', 'lf-admin-icon', f.icon || '✨'));
      row.appendChild(el('span', 'lf-admin-name', f.name || ''));

      var del = el('button', 'lf-del-btn', '删除');
      del.type = 'button';
      var resetTimer = null;

      del.addEventListener('click', function () {
        if (del.dataset.confirm !== '1') {
          del.dataset.confirm = '1';
          del.textContent = '再点一次';
          del.classList.add('lf-del-confirm');
          resetTimer = setTimeout(function () {
            delete del.dataset.confirm;
            del.textContent = '删除';
            del.classList.remove('lf-del-confirm');
          }, 3000);
          return;
        }
        clearTimeout(resetTimer);
        deleteFeature(f, del);
      });

      row.appendChild(del);
      adminListEl.appendChild(row);
    });
  }

  async function addFeature(iconInput, nameInput, btn) {
    var name = nameInput.value.trim();
    var icon = iconInput.value.trim();

    if (!name) {
      toast('请填写功能名称');
      return;
    }

    var auth = getAdminAuth();
    if (!auth) {
      toast('请先登录管理员');
      return;
    }

    btn.disabled = true;
    btn.textContent = '发布中…';

    try {
      var data = await post({
        action: 'add',
        account: auth.account,
        password: auth.password,
        name: name,
        icon: icon
      });
      features = data.features || [];
      nameInput.value = '';
      iconInput.value = '';
      renderAdminList(features);
      renderPublic(features);
      toast('发布成功，所有人刷新就能看到');
    } catch (e) {
      toast(e.message || '发布失败');
    } finally {
      btn.disabled = false;
      btn.textContent = '发布';
    }
  }

  async function deleteFeature(f, btn) {
    var auth = getAdminAuth();
    if (!auth) {
      toast('请先登录管理员');
      btn.disabled = false;
      btn.textContent = '删除';
      btn.classList.remove('lf-del-confirm');
      return;
    }

    btn.disabled = true;
    btn.textContent = '删除中…';

    try {
      var data = await post({
        action: 'delete',
        account: auth.account,
        password: auth.password,
        id: f.id
      });
      features = data.features || [];
      renderAdminList(features);
      renderPublic(features);
      toast('已删除，所有人页面都会消失');
    } catch (e) {
      toast(e.message || '删除失败');
      btn.disabled = false;
      btn.textContent = '删除';
      btn.classList.remove('lf-del-confirm');
    }
  }

  function toast(msg) {
    var t = document.getElementById('lf-features-toast');
    if (!t) {
      t = el('div', 'lf-toast');
      t.id = 'lf-features-toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('lf-toast-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove('lf-toast-show');
    }, 2600);
  }

  function updateAdminFab() {
    var auth = getAdminAuth();
    if (auth && !adminFab) {
      adminFab = el('button', 'lf-admin-fab', '⚙️ 开发功能');
      adminFab.type = 'button';
      adminFab.title = '管理正在开发的功能';
      adminFab.addEventListener('click', openManager);
      document.body.appendChild(adminFab);
    } else if (!auth && adminFab) {
      adminFab.remove();
      adminFab = null;
    }
  }

  function init() {
    injectStyle();
    buildModal();
    mountWidget();
    updateAdminFab();

    setInterval(mountWidget, 2000);
    setInterval(updateAdminFab, 1500);

    setInterval(function () {
      if (!document.hidden && publicListEl) loadPublic();
    }, 30000);

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && publicListEl) loadPublic();
    });

    if (location.hash === '#features-admin') {
      setTimeout(openManager, 600);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.LFFeatures = { open: openManager, refresh: loadPublic };
})();
