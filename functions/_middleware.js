const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (!path.startsWith('/api/')) return next();

  const db = env.DB;

  // 禁止被封禁账号登录
  if (method === 'POST' && path === '/api/login') {
    try {
      const body = await request.clone().json();
      const account = String(body.account || '').trim().toLowerCase();
      if (account) {
        const row = await db.prepare(
          'SELECT r.banned FROM users u LEFT JOIN user_restrictions r ON r.user_id = u.id WHERE u.account = ?'
        ).bind(account).first();
        if (row && Number(row.banned) === 1) {
          return json({ error: '账号已被封禁，请联系管理员' }, 403);
        }
      }
    } catch (e) {}
    return next();
  }

  const isPublish = (method === 'POST' && path === '/api/items') ||
    (method === 'PATCH' && /^\/api\/items\/[^/]+$/.test(path));

  const isOtherWrite = (method === 'DELETE' && /^\/api\/items\/[^/]+$/.test(path)) ||
    (method === 'POST' && /^\/api\/items\/[^/]+\/(status|claim|report)$/.test(path));

  if (!isPublish && !isOtherWrite) return next();

  const user = await getAuthUser(request, db);
  if (!user) return next();
  if (user.isAdmin) return next();

  let restriction = null;
  try {
    restriction = await db.prepare(
      'SELECT muted_until AS mutedUntil, banned FROM user_restrictions WHERE user_id = ?'
    ).bind(user.id).first();
  } catch (e) {
    return next();
  }

  if (restriction && Number(restriction.banned) === 1) {
    return json({ error: '账号已被封禁，无法操作' }, 403);
  }

  if (isPublish && restriction && Number(restriction.mutedUntil) > Date.now()) {
    return json({ error: '账号已被禁言，暂时不能发布或修改内容' }, 403);
  }

  return next();
}

async function getAuthUser(request, db) {
  const auth = request.headers.get('Authorization') || '';
  let token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    const cookie = request.headers.get('Cookie') || '';
    const m = cookie.match(/(?:^|;\s*)(?:lf_token|token|session)=([^;]+)/);
    if (m) token = decodeURIComponent(m[1]);
  }
  if (!token) return null;

  const row = await db.prepare(
    `SELECT u.id, u.account, u.nickname,
       (SELECT value FROM settings WHERE key = 'admin_account' LIMIT 1) AS admin_account
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`
  ).bind(token).first();

  if (!row) return null;
  return { ...row, isAdmin: row.account === row.admin_account };
}
