import pool from "../config/db.js";

export const getDailyGoal = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      "SELECT setting_value FROM user_settings WHERE user_id = ? AND setting_key = 'daily_goal'",
      [req.user.user_id]
    );
    const minutes = rows.length > 0 ? parseInt(rows[0].setting_value, 10) : 240;
    res.json({ success: true, data: { daily_goal_minutes: minutes } });
  } catch (error) {
    next(error);
  }
};

export const setDailyGoal = async (req, res, next) => {
  try {
    const { minutes } = req.body;
    if (!Number.isInteger(minutes) || minutes < 30 || minutes > 960) {
      return res.status(400).json({
        success: false,
        message: "目标时长需在 30-960 分钟（0.5h-16h）之间"
      });
    }
    await pool.execute(
      `INSERT INTO user_settings (user_id, setting_key, setting_value)
       VALUES (?, 'daily_goal', ?)
       ON DUPLICATE KEY UPDATE setting_value = ?`,
      [req.user.user_id, String(minutes), String(minutes)]
    );
    res.json({ success: true, data: { daily_goal_minutes: minutes } });
  } catch (error) {
    next(error);
  }
};
