const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

export async function onRequest(context) {
  const { request, env } = context;
  const db = env.DB;

  if (request.method !== 'POST') {
    return json({ error: '不支持的请求方式' }, 405);
  }

  try {
    const body = await request.json().catch(() => ({}));
    const action = String(body.action || '');
    const admin = await checkAdmin(db, body);
    if (!admin.ok) return json({ error: '管理员账号或密码不对' }, 403);

    if (action === 'list') {
      const q = String(body.q || '').trim();
      let sql = `
        SELECT u.id, u.account, u.nickname,
          u.created_at AS createdAt, u.last_seen AS lastSeen,
          COALESCE(r.muted_until, 0) AS mutedUntil,
          COALESCE(r.banned, 0) AS banned,
          (SELECT COUNT(*) FROM items i WHERE i.owner_id = u.id) AS postCount
        FROM users u
        LEFT JOIN user_restrictions r ON r.user_id = u.id
      `;
      const params = [];
      if (q) {
        sql += ' WHERE u.account LIKE ? OR u.nickname LIKE ?';
        params.push('%' + q + '%', '%' + q + '%');
      }
      sql += ' ORDER BY u.created_at DESC LIMIT 200';
      const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
      const { results } = await stmt.all();
      const items = (results || []).map((u) => ({
        ...u,
        isAdmin: u.account === admin.adminAccount
      }));
      return json({ items });
    }

    const userId = String(body.userId || '').trim();
    if (!userId) return json({ error: '缺少用户 ID' }, 400);

    const target = await db.prepare('SELECT account FROM users WHERE id = ?').bind(userId).first();
    if (!target) return json({ error: '用户不存在' }, 404);
    if (target.account === admin.adminAccount) {
      return json({ error: '不能操作管理员账号' }, 403);
    }

    const old = await db.prepare(
      'SELECT muted_until AS mutedUntil, banned FROM user_restrictions WHERE user_id = ?'
    ).bind(userId).first();
    let mutedUntil = old ? Number(old.mutedUntil) || 0 : 0;
    let banned = old ? Number(old.banned) || 0 : 0;

    if (action === 'mute') {
      mutedUntil = Date.now() + 24 * 60 * 60 * 1000;
    } else if (action === 'unmute') {
      mutedUntil = 0;
    } else if (action === 'ban') {
      banned = 1;
      mutedUntil = 0;
    } else if (action === 'unban') {
      banned = 0;
      mutedUntil = 0;
    } else {
      return json({ error: '未知操作' }, 400);
    }

    await db.prepare(
      'INSERT OR REPLACE INTO user_restrictions (user_id, muted_until, banned, updated_at) VALUES (?, ?, ?, ?)'
    ).bind(userId, mutedUntil, banned, Date.now()).run();

    return json({ ok: true });
  } catch (e) {
    return json({ error: e.message || '服务器错误' }, 500);
  }
}

async function checkAdmin(db, body) {
  const account = String(body.account || '').trim();
  const password = String(body.password || '');
  const { results } = await db.prepare(
    "SELECT key, value FROM settings WHERE key IN ('admin_account', 'admin_password')"
  ).all();
  const settings = {};
  for (const row of results || []) settings[row.key] = row.value;
  return {
    ok: account === settings.admin_account && password === settings.admin_password,
    adminAccount: settings.admin_account || ''
  };
}
