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

  try {
    if (request.method === 'GET') {
      const { results } = await db.prepare('SELECT type, content FROM announcements').all();
      const map = {};
      for (const row of results || []) map[row.type] = row.content || '';
      return json({
        external: map.external || '',
        internal: map.internal || ''
      });
    }

    if (request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const account = String(body.account || '').trim();
      const password = String(body.password || '');

      const { results } = await db.prepare(
        "SELECT key, value FROM settings WHERE key IN ('admin_account', 'admin_password')"
      ).all();
      const settings = {};
      for (const row of results || []) settings[row.key] = row.value;

      if (account !== settings.admin_account || password !== settings.admin_password) {
        return json({ error: '管理员账号或密码不对' }, 403);
      }

      const external = String(body.external || '').trim();
      const internal = String(body.internal || '').trim();
      const now = Date.now();

      for (const [type, content] of [['external', external], ['internal', internal]]) {
        if (content) {
          await db.prepare(
            'INSERT OR REPLACE INTO announcements (type, content, updated_at) VALUES (?, ?, ?)'
          ).bind(type, content, now).run();
        } else {
          await db.prepare('DELETE FROM announcements WHERE type = ?').bind(type).run();
        }
      }

      return json({ ok: true });
    }

    return json({ error: '不支持的请求方式' }, 405);
  } catch (e) {
    return json({ error: e.message || '服务器错误' }, 500);
  }
}
