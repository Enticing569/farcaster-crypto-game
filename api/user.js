import { createClient } from '@supabase/supabase-js';

// Инициализируем защищенное подключение к Supabase через переменные окружения Vercel
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

export default async function handler(req, res) {
  const { fid, method, data, username } = req.body;

  // Проверяем наличие FID для всех методов, кроме получения глобального рейтинга
  if (!fid && method !== 'GET_LEADERBOARD') {
    return res.status(400).json({ error: "No FID provided" });
  }

  try {
    // МЕТОД 1: Получение ТОП-100 игроков для вкладки "Рейтинг"
    if (method === 'GET_LEADERBOARD') {
      const { data: top, error } = await supabase
        .from('players')
        .select('username, balance, fid')
        .order('balance', { ascending: false }) // Сортировка от самых богатых к бедным
        .limit(100); // Запрашиваем ровно 100 записей
      return res.status(200).json(top);
    }

    // МЕТОД 2: Загрузка данных конкретного авторизованного игрока
    if (method === 'GET') {
      let { data: player, error } = await supabase
        .from('players')
        .select('*')
        .eq('fid', fid)
        .single();

      // Если игрока еще нет в базе данных, создаем для него новую запись
      if (!player) {
        const { data: newP, error: e } = await supabase
          .from('players')
          .insert([{ 
            fid, 
            username: username || 'Anon Crypto Guy', 
            balance: 0.00, 
            gpu1_count: 0, 
            gpu2_count: 0,
            prestige_level: 0 
          }])
          .select().single();
        return res.status(200).json(newP);
      }
      return res.status(200).json(player);
    }

    // МЕТОД 3: Сохранение текущего прогресса (баланс, асики, престиж)
    if (method === 'POST') {
      await supabase
        .from('players')
        .update({
          balance: data.balance,
          gpu1_count: data.gpu1,
          gpu2_count: data.gpu2,
          prestige_level: data.prestige,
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
