import pool from "../config/db.js";

const ACHIEVEMENTS = [
  { key: "first_session",   title: "初入深时",   desc: "完成第一次自习",                  icon: "🌑", check: (s) => s.totalSessions >= 1 },
  { key: "streak_3",        title: "三日之约",   desc: "连续自习 3 天",                   icon: "🌒", check: (s) => s.streak >= 3 },
  { key: "streak_7",        title: "七日修行",   desc: "连续自习 7 天",                   icon: "🌓", check: (s) => s.streak >= 7 },
  { key: "streak_30",       title: "月之恒",     desc: "连续自习 30 天",                  icon: "🌕", check: (s) => s.streak >= 30 },
  { key: "total_10h",       title: "十时行者",   desc: "累计自习 10 小时",                icon: "⏳", check: (s) => s.totalMinutes >= 600 },
  { key: "total_100h",      title: "百时行者",   desc: "累计自习 100 小时",               icon: "⌛", check: (s) => s.totalMinutes >= 6000 },
  { key: "total_1000h",     title: "千时之海",   desc: "累计自习 1000 小时",              icon: "🌊", check: (s) => s.totalMinutes >= 60000 },
  { key: "single_2h",       title: "深潜",       desc: "单次自习超过 2 小时",             icon: "🕳️", check: (s) => s.maxSingleDuration >= 120 },
  { key: "single_4h",       title: "深渊潜航",   desc: "单次自习超过 4 小时",             icon: "🌌", check: (s) => s.maxSingleDuration >= 240 },
  { key: "night_owl",       title: "夜猫子",     desc: "在深夜（22:00-06:00）完成自习",   icon: "🦉", check: (s) => s.nightSession },
  { key: "dawn_patrol",     title: "破晓者",     desc: "在清晨（05:00-08:00）开始自习",   icon: "🌅", check: (s) => s.dawnSession },
  { key: "three_subjects",  title: "三门通",     desc: "学习过 3 个不同科目",             icon: "📐", check: (s) => s.subjectCount >= 3 },
  { key: "seven_subjects",  title: "七艺",       desc: "学习过 7 个不同科目",             icon: "🎨", check: (s) => s.subjectCount >= 7 },
  { key: "goal_crusher",    title: "目标粉碎者", desc: "单日超过每日目标的 150%",         icon: "💪", check: (s) => s.goalCrusher },
  { key: "fifty_sessions",  title: "五十封存",   desc: "完成 50 次自习封存",             icon: "📦", check: (s) => s.totalSessions >= 50 },
  { key: "hundred_sessions",title: "百封不倦",   desc: "完成 100 次自习封存",            icon: "🏆", check: (s) => s.totalSessions >= 100 }
];

export const getAchievements = async (req, res, next) => {
  try {
    // Gather user stats
    const [[{ total_sessions }]] = await pool.execute(
      "SELECT COUNT(*) AS total_sessions FROM study_logs WHERE user_id = ?", [req.user.user_id]
    );
    const [[{ total_minutes }]] = await pool.execute(
      "SELECT COALESCE(SUM(duration), 0) AS total_minutes FROM study_logs WHERE user_id = ?", [req.user.user_id]
    );
    const [[{ max_duration }]] = await pool.execute(
      "SELECT COALESCE(MAX(duration), 0) AS max_duration FROM study_logs WHERE user_id = ?", [req.user.user_id]
    );
    const [[{ subject_count }]] = await pool.execute(
      "SELECT COUNT(DISTINCT subject_name) AS subject_count FROM study_logs WHERE user_id = ?", [req.user.user_id]
    );

    // Check night/dawn session
    const [[{ night_count }]] = await pool.execute(
      "SELECT COUNT(*) AS night_count FROM study_logs WHERE user_id = ? AND (HOUR(created_at) >= 22 OR HOUR(created_at) < 6)", [req.user.user_id]
    );
    const [[{ dawn_count }]] = await pool.execute(
      "SELECT COUNT(*) AS dawn_count FROM study_logs WHERE user_id = ? AND HOUR(created_at) >= 5 AND HOUR(created_at) < 8", [req.user.user_id]
    );

    // Check streak (reuse logic)
    const [streakRows] = await pool.execute(
      "SELECT DISTINCT DATE(created_at) AS study_date FROM study_logs WHERE user_id = ? ORDER BY study_date DESC LIMIT 400",
      [req.user.user_id]
    );
    let streak = 0;
    if (streakRows.length > 0) {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const dates = streakRows.map(r => { const d = new Date(r.study_date); d.setHours(0, 0, 0, 0); return d.getTime(); });
      let cursor = dates[0];
      if (cursor >= today.getTime() - 86400000) {
        for (const ts of dates) {
          if (ts === cursor) { streak++; cursor -= 86400000; }
          else if (ts < cursor) break;
        }
      }
    }

    // Check goal crusher (today)
    const [[{ today_minutes }]] = await pool.execute(
      "SELECT COALESCE(SUM(duration), 0) AS today_minutes FROM study_logs WHERE user_id = ? AND DATE(created_at) = CURDATE()", [req.user.user_id]
    );
    const [goalRows] = await pool.execute(
      "SELECT setting_value FROM user_settings WHERE user_id = ? AND setting_key = 'daily_goal'", [req.user.user_id]
    );
    const dailyGoal = goalRows.length > 0 ? parseInt(goalRows[0].setting_value, 10) : 240;

    const stats = {
      totalSessions: Number(total_sessions),
      totalMinutes: Number(total_minutes),
      maxSingleDuration: Number(max_duration),
      subjectCount: Number(subject_count),
      streak,
      nightSession: night_count > 0,
      dawnSession: dawn_count > 0,
      goalCrusher: dailyGoal > 0 && today_minutes >= dailyGoal * 1.5
    };

    // Get unlocked achievements
    const [unlockedRows] = await pool.execute(
      "SELECT achievement_key FROM user_achievements WHERE user_id = ?", [req.user.user_id]
    );
    const unlocked = new Set(unlockedRows.map(r => r.achievement_key));

    // Build achievement list with progress
    const achievements = ACHIEVEMENTS.map(a => ({
      key: a.key,
      title: a.title,
      desc: a.desc,
      icon: a.icon,
      unlocked: unlocked.has(a.key),
      stats // all stats available for frontend progress display
    }));

    res.json({ success: true, data: { achievements, stats } });
  } catch (error) {
    next(error);
  }
};

export const checkAchievements = async (req, res, next) => {
  try {
    // Re-compute stats and unlock any newly earned achievements
    const [[{ total_sessions }]] = await pool.execute(
      "SELECT COUNT(*) AS total_sessions FROM study_logs WHERE user_id = ?", [req.user.user_id]
    );
    const [[{ total_minutes }]] = await pool.execute(
      "SELECT COALESCE(SUM(duration), 0) AS total_minutes FROM study_logs WHERE user_id = ?", [req.user.user_id]
    );
    const [[{ max_duration }]] = await pool.execute(
      "SELECT COALESCE(MAX(duration), 0) AS max_duration FROM study_logs WHERE user_id = ?", [req.user.user_id]
    );
    const [[{ subject_count }]] = await pool.execute(
      "SELECT COUNT(DISTINCT subject_name) AS subject_count FROM study_logs WHERE user_id = ?", [req.user.user_id]
    );
    const [[{ night_count }]] = await pool.execute(
      "SELECT COUNT(*) AS night_count FROM study_logs WHERE user_id = ? AND (HOUR(created_at) >= 22 OR HOUR(created_at) < 6)", [req.user.user_id]
    );
    const [[{ dawn_count }]] = await pool.execute(
      "SELECT COUNT(*) AS dawn_count FROM study_logs WHERE user_id = ? AND HOUR(created_at) >= 5 AND HOUR(created_at) < 8", [req.user.user_id]
    );

    const [streakRows] = await pool.execute(
      "SELECT DISTINCT DATE(created_at) AS study_date FROM study_logs WHERE user_id = ? ORDER BY study_date DESC LIMIT 400",
      [req.user.user_id]
    );
    let streak = 0;
    if (streakRows.length > 0) {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const dates = streakRows.map(r => { const d = new Date(r.study_date); d.setHours(0, 0, 0, 0); return d.getTime(); });
      let cursor = dates[0];
      if (cursor >= today.getTime() - 86400000) {
        for (const ts of dates) {
          if (ts === cursor) { streak++; cursor -= 86400000; }
          else if (ts < cursor) break;
        }
      }
    }

    const [[{ today_minutes }]] = await pool.execute(
      "SELECT COALESCE(SUM(duration), 0) AS today_minutes FROM study_logs WHERE user_id = ? AND DATE(created_at) = CURDATE()", [req.user.user_id]
    );
    const [goalRows] = await pool.execute(
      "SELECT setting_value FROM user_settings WHERE user_id = ? AND setting_key = 'daily_goal'", [req.user.user_id]
    );
    const dailyGoal = goalRows.length > 0 ? parseInt(goalRows[0].setting_value, 10) : 240;

    const stats = {
      totalSessions: Number(total_sessions),
      totalMinutes: Number(total_minutes),
      maxSingleDuration: Number(max_duration),
      subjectCount: Number(subject_count),
      streak,
      nightSession: night_count > 0,
      dawnSession: dawn_count > 0,
      goalCrusher: dailyGoal > 0 && today_minutes >= dailyGoal * 1.5
    };

    // Find newly unlocked
    const [unlockedRows] = await pool.execute(
      "SELECT achievement_key FROM user_achievements WHERE user_id = ?", [req.user.user_id]
    );
    const unlockedSet = new Set(unlockedRows.map(r => r.achievement_key));

    const newlyUnlocked = [];
    for (const a of ACHIEVEMENTS) {
      if (!unlockedSet.has(a.key) && a.check(stats)) {
        await pool.execute(
          "INSERT INTO user_achievements (user_id, achievement_key) VALUES (?, ?)",
          [req.user.user_id, a.key]
        );
        newlyUnlocked.push({ key: a.key, title: a.title, desc: a.desc, icon: a.icon });
        unlockedSet.add(a.key);
      }
    }

    res.json({ success: true, data: { newlyUnlocked } });
  } catch (error) {
    next(error);
  }
};