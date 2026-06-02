// api/user.js
import { createClient } from '@supabase/supabase-js';

// Vercel возьмет эти переменные из своих настроек (Environment Variables)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

export default async function handler(req, res) {
  const { fid, method, data } = req.body;

  if (!fid) return res.status(400).json({ error: "No FID provided" });

  try {
    if (method === 'GET') {
      // Получаем данные игрока
      let { data: player, error } = await supabase
        .from('players')
        .select('*')
        .eq('fid', fid)
        .single();

      if (!player) {
        // Если игрока нет, создаем его
        const { data: newPlayer, error: createError } = await supabase
          .from('players')
          .insert([{ fid, balance: 0, gpu1_count: 0, gpu2_count: 0 }])
          .select()
          .single();
        return res.status(200).json(newPlayer);
      }
      return res.status(200).json(player);
    }

    if (method === 'POST') {
      // Сохраняем данные
      const { error } = await supabase
        .from('players')
        .update({
          balance: data.balance,
          gpu1_count: data.gpu1,
          gpu2_count: data.gpu2,
          last_sync: new Date().toISOString()
        })
        .eq('fid', fid);

      return res.status(200).json({ success: true });
    }
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
