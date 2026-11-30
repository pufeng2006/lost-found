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

export async function onRequestGet(context) {
  const db = getDB(context.env);
  if (!db) return json({ ok: false, error: '数据库未绑定' }, 500);

  try {
    const url = new URL(context.request.url);
    const module = url.searchParams.get('module') === 'market' ? 'market' : 'lost';

    const result = await db.prepare(
      "SELECT id, owner_name, title, type, category, place, happened_on, description, image_url, status, created_at, module, price " +
      "FROM items WHERE module = ? AND status = 'open' ORDER BY created_at DESC LIMIT 100"
    ).bind(module).all();

    return json({ ok: true, items: result.results || [] });
  } catch (err) {
    return json({ ok: false, error: '读取失败：' + (err.message || '未知错误') }, 500);
  }
}
