const { createClient } = require('@supabase/supabase-js');

module.exports = async function (req, res) {
res.setHeader('Content-Type', 'application/json; charset=utf-8');
res.setHeader('Cache-Control', 'no-store');

try {
const token = (req.headers.authorization || '')
.replace(/^Bearer\s+/i, '');

if (!token) {
  return res.status(401).json({ error: 'Требуется вход' });
}

const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

const {
  data: { user },
  error: authError
} = await db.auth.getUser(token);

if (
  authError ||
  !user ||
  user.id !== process.env.ADMIN_USER_ID
) {
  return res.status(403).json({ error: 'Нет доступа' });
}

if (req.method === 'GET') {
  const [leads, projects] = await Promise.all([
    db.from('leads')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1000),

    db.from('projects')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1000)
  ]);

  if (leads.error) throw leads.error;
  if (projects.error) throw projects.error;

  return res.status(200).json({
    leads: leads.data,
    projects: projects.data
  });
}

if (req.method === 'PATCH') {
  const b = req.body || {};

  if (b.kind === 'lead') {
    const allowed = [
      'new',
      'in_progress',
      'completed',
      'declined'
    ];

    if (!allowed.includes(b.status)) {
      return res.status(400).json({
        error: 'Некорректный статус'
      });
    }

    const { error } = await db
      .from('leads')
      .update({ status: b.status })
      .eq('id', b.id);

    if (error) throw error;

  } else if (b.kind === 'project') {
    const progress = Math.max(
      0,
      Math.min(100, Number(b.progress) || 0)
    );

    const { error } = await db
      .from('projects')
      .update({
        progress,
        current_stage: String(b.current_stage || '').slice(0, 100),
        status: String(b.status || 'in_progress')
      })
      .eq('id', b.id);

    if (error) throw error;

  } else {
    return res.status(400).json({
      error: 'Некорректный запрос'
    });
  }

  return res.status(200).json({ ok: true });
}

return res.status(405).json({
  error: 'Method not allowed'
});
} catch (e) {
console.error('admin-data:', e);
return res.status(500).json({
error: 'Ошибка сервера'
});
}
};
