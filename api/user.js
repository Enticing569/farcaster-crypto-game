import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

export default async function handler(req, res) {
  const { fid, method, data, username } = req.body;

  if (!fid && method !== 'GET_LEADERBOARD') {
    return res.status(400).json({ error: "No FID" });
  }

  try {
    // 1. Получение ТОПа игроков
    if (method === 'GET_LEADERBOARD') {
      const { data: top, error } = await supabase
        .from('players')
        .select('username, balance, fid')
        .order('balance', { ascending: false })
        .limit(10);
      return res.status(200).json(top);
    }

    // 2. Получение данных конкретного игрока
    if (method === 'GET') {
      let { data: player, error } = await supabase
        .from('players')
        .select('*')
        .eq('fid', fid)
        .single();

      if (!player) {
        // Создаем нового игрока, если его нет
        const { data: newP, error: e } = await supabase
          .from('players')
          .insert([{ fid, username: username || 'Anon', balance: 0, gpu1_count: 0, gpu2_count: 0 }])
          .select().single();
        return res.status(200).json(newP);
      }
      return res.status(200).json(player);
    }

    // 3. Сохранение данных
    if (method === 'POST') {
      await supabase
        .from('players')
        .update({
          balance: data.balance,
          gpu1_count: data.gpu1,
          gpu2_count: data.gpu2,
          username: username,
          last_sync: new Date().toISOString()
        })
        .eq('fid', fid);
      return res.status(200).json({ success: true });
    }
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
