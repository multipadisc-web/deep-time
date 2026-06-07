import pool from "../config/db.js";

const DEFAULT_PREFERENCES = {
  theme: "deep-time",
  font: "mono",
  particles: { density: 0.5, speed: 0.5, glowIntensity: 0.5, hue: 217 },
  weekStart: 1,
  zenStyle: "zen",
  zenTemplate: "",
  pomodoro: { focusMinutes: 25, breakMinutes: 5, longBreakMinutes: 15, cyclesBeforeLongBreak: 4 },
  breakReminder: 0
};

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

// ── Preferences ──

export const getPreferences = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      "SELECT setting_value FROM user_settings WHERE user_id = ? AND setting_key = 'preferences'",
      [req.user.user_id]
    );
    let prefs = { ...DEFAULT_PREFERENCES };
    if (rows.length > 0) {
      try {
        const stored = JSON.parse(rows[0].setting_value);
        prefs = { ...DEFAULT_PREFERENCES, ...stored };
      } catch {
        // corrupted JSON — return defaults
      }
    }
    res.json({ success: true, data: prefs });
  } catch (error) {
    next(error);
  }
};

export const setPreferences = async (req, res, next) => {
  try {
    const prefs = req.body;
    if (typeof prefs !== "object" || prefs === null) {
      return res.status(400).json({ success: false, message: "preferences 必须是一个对象" });
    }
    const value = JSON.stringify(prefs);
    await pool.execute(
      `INSERT INTO user_settings (user_id, setting_key, setting_value)
       VALUES (?, 'preferences', ?)
       ON DUPLICATE KEY UPDATE setting_value = ?`,
      [req.user.user_id, value, value]
    );
    res.json({ success: true, data: { saved: true } });
  } catch (error) {
    next(error);
  }
};

// ── Subjects CRUD ──

export const getSubjects = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      "SELECT id, name, emoji, color, sort_order FROM user_subjects WHERE user_id = ? ORDER BY sort_order, id",
      [req.user.user_id]
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

export const createSubject = async (req, res, next) => {
  try {
    const { name, emoji, color } = req.body;
    if (typeof name !== "string" || name.trim().length === 0 || name.trim().length > 100) {
      return res.status(400).json({ success: false, message: "科目名需为 1-100 个字符" });
    }
    const subjectName = name.trim();
    const subjectEmoji = (typeof emoji === "string" ? emoji : "📚").slice(0, 10);
    const subjectColor = (typeof color === "string" ? color : "#60a5fa").slice(0, 20);

    // Get next sort_order
    const [maxRows] = await pool.execute(
      "SELECT COALESCE(MAX(sort_order), -1) AS max_sort FROM user_subjects WHERE user_id = ?",
      [req.user.user_id]
    );

    const [result] = await pool.execute(
      "INSERT INTO user_subjects (user_id, name, emoji, color, sort_order) VALUES (?, ?, ?, ?, ?)",
      [req.user.user_id, subjectName, subjectEmoji, subjectColor, maxRows[0].max_sort + 1]
    );
    res.status(201).json({
      success: true,
      data: { id: result.insertId, name: subjectName, emoji: subjectEmoji, color: subjectColor, sort_order: maxRows[0].max_sort + 1 }
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ success: false, message: "该科目已存在" });
    }
    next(error);
  }
};

export const updateSubject = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { name, emoji, color, sort_order } = req.body;

    const updates = [];
    const values = [];
    if (name !== undefined) { updates.push("name = ?"); values.push(name.trim().slice(0, 100)); }
    if (emoji !== undefined) { updates.push("emoji = ?"); values.push(emoji.slice(0, 10)); }
    if (color !== undefined) { updates.push("color = ?"); values.push(color.slice(0, 20)); }
    if (sort_order !== undefined) { updates.push("sort_order = ?"); values.push(Number(sort_order)); }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: "无更新字段" });
    }

    values.push(req.user.user_id, id);
    await pool.execute(
      `UPDATE user_subjects SET ${updates.join(", ")} WHERE user_id = ? AND id = ?`,
      values
    );
    res.json({ success: true, data: { updated: true } });
  } catch (error) {
    next(error);
  }
};

export const deleteSubject = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    await pool.execute(
      "DELETE FROM user_subjects WHERE user_id = ? AND id = ?",
      [req.user.user_id, id]
    );
    res.json({ success: true, data: { deleted: true } });
  } catch (error) {
    next(error);
  }
};
