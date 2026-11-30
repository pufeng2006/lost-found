const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function bad(msg, status = 400) {
  return json({ error: msg }, status);
}

export async function onRequest(context) {
  const { request, env } = context;
  const db = env.DB;
  const url = new URL(request.url);
  const action = url.searchParams.get('action') || '';
  const method = request.method;

  try {
    const user = await getAuthUser(request, db);
    if (!user) return bad('请先登录', 401);

    if (method === 'GET') {
      if (action === 'favorites') return await getFavorites(db, user);
      if (action === 'subscriptions') return await getSubscriptions(db, user);
      if (action === 'matches') return await getMatches(db, user);
      if (action === 'badges') return await getBadges(db, user);
      return bad('未知操作');
    }

    if (method === 'POST') {
      const body = await request.json().catch(() => ({}));
      if (action === 'favorite') return await toggleFavorite(db, user, body, true);
      if (action === 'unfavorite') return await toggleFavorite(db, user, body, false);
      if (action === 'subscribe') return await addSubscription(db, user, body);
      if (action === 'unsubscribe') return await removeSubscription(db, user, body);
      if (action === 'seenMatches') return await markMatchesSeen(db, user);
      return bad('未知操作');
    }

    return bad('不支持的请求方式', 405);
  } catch (e) {
    return json({ error: e.message || '服务器错误' }, 500);
  }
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
  return await db.prepare(
    'SELECT u.id, u.nickname, u.account FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?'
  ).bind(token).first();
}

async function getFavorites(db, user) {
  const { results } = await db.prepare(
    `SELECT f.item_id AS itemId, f.created_at AS favedAt,
       i.title, i.description AS desc, i.category, i.module, i.price,
       i.image_url AS image, i.owner_id AS ownerId, i.owner_name AS ownerName,
       i.status, i.created_at AS createdAt
     FROM favorites f
     JOIN items i ON i.id = f.item_id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC`
  ).bind(user.id).all();
  return json({ items: results || [] });
}

async function toggleFavorite(db, user, body, add) {
  const itemId = String(body.itemId || '').trim();
  if (!itemId) return bad('缺少物品 ID');
  if (add) {
    const item = await db.prepare('SELECT id FROM items WHERE id = ?').bind(itemId).first();
    if (!item) return bad('物品不存在');
    await db.prepare(
      'INSERT OR IGNORE INTO favorites (user_id, item_id, created_at) VALUES (?, ?, ?)'
    ).bind(user.id, itemId, Date.now()).run();
    return json({ ok: true, favorited: true });
  }
  await db.prepare('DELETE FROM favorites WHERE user_id = ? AND item_id = ?').bind(user.id, itemId).run();
  return json({ ok: true, favorited: false });
}

async function getSubscriptions(db, user) {
  const { results } = await db.prepare(
    'SELECT id, keyword, module, created_at AS createdAt, last_checked_at AS lastCheckedAt FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC'
  ).bind(user.id).all();
  return json({ items: results || [] });
}

async function addSubscription(db, user, body) {
  const keyword = String(body.keyword || '').trim();
  const module = body.module === 'market' ? 'market' : 'lost';
  if (!keyword) return bad('请输入关键词');
  if (keyword.length > 30) return bad('关键词太长');
  await db.prepare(
    'INSERT OR IGNORE INTO subscriptions (id, user_id, keyword, module, created_at, last_checked_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(crypto.randomUUID(), user.id, keyword, module, Date.now(), Date.now()).run();
  return json({ ok: true });
}

async function removeSubscription(db, user, body) {
  const id = String(body.id || '').trim();
  if (!id) return bad('缺少订阅 ID');
  await db.prepare('DELETE FROM subscriptions WHERE id = ? AND user_id = ?').bind(id, user.id).run();
  return json({ ok: true });
}

function likeArg(keyword) {
  return '%' + String(keyword).replace(/[%_]/g, '\\$&') + '%';
}

async function getMatches(db, user) {
  const { results: subs } = await db.prepare(
    'SELECT id, keyword, module, last_checked_at AS lastCheckedAt FROM subscriptions WHERE user_id = ?'
  ).bind(user.id).all();
  const out = [];
  const seen = new Set();
  for (const s of subs || []) {
    const like = likeArg(s.keyword);
    const { results } = await db.prepare(
      `SELECT id, title, description AS desc, category, module, price,
         image_url AS image, owner_id AS ownerId, owner_name AS ownerName,
         status, created_at AS createdAt
       FROM items
       WHERE module = ? AND owner_id != ? AND created_at > ?
         AND (title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')
       ORDER BY created_at DESC LIMIT 50`
    ).bind(s.module, user.id, s.lastCheckedAt || 0, like, like).all();
    for (const it of results || []) {
      if (seen.has(it.id)) continue;
      seen.add(it.id);
      out.push({ ...it, subscriptionId: s.id, keyword: s.keyword });
    }
  }
  out.sort((a, b) => b.createdAt - a.createdAt);
  return json({ items: out.slice(0, 100) });
}

async function markMatchesSeen(db, user) {
  await db.prepare('UPDATE subscriptions SET last_checked_at = ? WHERE user_id = ?').bind(Date.now(), user.id).run();
  return json({ ok: true });
}

async function getBadges(db, user) {
  const { results: subs } = await db.prepare(
    'SELECT keyword, module, last_checked_at AS lastCheckedAt FROM subscriptions WHERE user_id = ?'
  ).bind(user.id).all();
  const ids = new Set();
  for (const s of subs || []) {
    const like = likeArg(s.keyword);
    const { results } = await db.prepare(
      `SELECT id FROM items WHERE module = ? AND owner_id != ? AND created_at > ?
       AND (title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\') LIMIT 50`
    ).bind(s.module, user.id, s.lastCheckedAt || 0, like, like).all();
    for (const it of results || []) ids.add(it.id);
  }
  const fav = await db.prepare('SELECT COUNT(*) AS c FROM favorites WHERE user_id = ?').bind(user.id).first();
  return json({ matches: ids.size, favorites: fav ? fav.c : 0 });
}
