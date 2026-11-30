const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store'
};

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: JSON_HEADERS
  });
}

function getDB(env) {
  return env.DB || env.lostfound || env.LOSTFOUND || null;
}

async function ensureTable(db) {
  await db.prepare(
    "CREATE TABLE IF NOT EXISTS upcoming_features (" +
    "id TEXT PRIMARY KEY, " +
    "name TEXT NOT NULL, " +
    "icon TEXT NOT NULL DEFAULT '✨', " +
    "sort_order INTEGER NOT NULL DEFAULT 0, " +
    "created_at INTEGER NOT NULL" +
    ")"
  ).run();
}

async function listFeatures(db) {
  const result = await db.prepare(
    'SELECT id, name, icon, sort_order, created_at FROM upcoming_features ORDER BY sort_order ASC, created_at ASC'
  ).all();
  return result.results || [];
}

async function getAdminConfig(db) {
  const result = await db.prepare(
    "SELECT key, value FROM settings WHERE key IN ('admin_account', 'admin_password')"
  ).all();

  const map = {};
  (result.results || []).forEach(function (row) {
    map[row.key] = String(row.value);
  });

  return {
    account: map.admin_account || '',
    password: map.admin_password || ''
  };
}

async function checkAdmin(db, account, password) {
  const admin = await getAdminConfig(db);
  return !!admin.account &&
    String(account) === admin.account &&
    String(password) === admin.password;
}

export async function onRequestGet(context) {
  const db = getDB(context.env);
  if (!db) return json({ ok: false, error: '数据库未绑定' }, 500);

  try {
    await ensureTable(db);
    return json({ ok: true, features: await listFeatures(db) });
  } catch (err) {
    return json({ ok: false, error: '读取失败：' + (err.message || '未知错误') }, 500);
  }
}

export async function onRequestPost(context) {
  const db = getDB(context.env);
  if (!db) return json({ ok: false, error: '数据库未绑定' }, 500);

  try {
    await ensureTable(db);

    const body = await context.request.json().catch(function () { return {}; });
    const action = String(body.action || '');
    const account = String(body.account || '');
    const password = String(body.password || '');

    if (!(await checkAdmin(db, account, password))) {
      return json({ ok: false, error: '管理员账号或密码不对' }, 401);
    }

    if (action === 'verify') {
      return json({ ok: true, features: await listFeatures(db) });
    }

    if (action === 'add') {
      const name = String(body.name || '').trim().slice(0, 30);
      let icon = String(body.icon || '').trim().slice(0, 8);

      if (!name) {
        return json({ ok: false, error: '请填写功能名称' }, 400);
      }
      if (!icon) icon = '✨';

      const countRow = await db.prepare(
        'SELECT COUNT(*) AS n FROM upcoming_features'
      ).first();

      if (Number((countRow && countRow.n) || 0) >= 20) {
        return json({ ok: false, error: '最多只能添加 20 个功能' }, 400);
      }

      const maxRow = await db.prepare(
        'SELECT COALESCE(MAX(sort_order), 0) AS n FROM upcoming_features'
      ).first();

      const sortOrder = Number((maxRow && maxRow.n) || 0) + 1;

      let id;
      try {
        id = crypto.randomUUID();
      } catch (e) {
        id = 'f_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      }

      await db.prepare(
        'INSERT INTO upcoming_features (id, name, icon, sort_order, created_at) VALUES (?, ?, ?, ?, ?)'
      ).bind(id, name, icon, sortOrder, Date.now()).run();

      return json({ ok: true, features: await listFeatures(db) });
    }

    if (action === 'delete') {
      const id = String(body.id || '');
      if (!id) {
        return json({ ok: false, error: '缺少要删除的功能' }, 400);
      }

      await db.prepare(
        'DELETE FROM upcoming_features WHERE id = ?'
      ).bind(id).run();

      return json({ ok: true, features: await listFeatures(db) });
    }

    return json({ ok: false, error: '未知操作' }, 400);
  } catch (err) {
    return json({ ok: false, error: '操作失败：' + (err.message || '未知错误') }, 500);
  }
}
