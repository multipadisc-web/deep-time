import pool from "../config/db.js";

export const getToday = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      "SELECT COALESCE(SUM(duration), 0) AS total FROM study_logs WHERE user_id = ? AND DATE(created_at) = CURDATE()",
      [req.user.user_id]
    );
    res.json({ success: true, data: { today_minutes: Number(rows[0].total) || 0 } });
  } catch (error) {
    next(error);
  }
};

export const getStreak = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      "SELECT DISTINCT DATE(created_at) AS study_date FROM study_logs WHERE user_id = ? ORDER BY study_date DESC LIMIT 400",
      [req.user.user_id]
    );

    if (rows.length === 0) {
      return res.json({ success: true, data: { streak: 0 } });
    }

    // Normalize today to midnight
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dates = rows.map(r => {
      const d = new Date(r.study_date);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    });

    // Streak starts from the most recent study date (today or yesterday)
    let cursor = dates[0];
    if (cursor < today.getTime() - 86400000) {
      // Most recent study is older than yesterday — streak is 0
      return res.json({ success: true, data: { streak: 0 } });
    }

    let streak = 0;
    for (const ts of dates) {
      if (ts === cursor) {
        streak++;
        cursor -= 86400000; // step back one day
      } else if (ts < cursor) {
        break; // gap found
      }
      // If ts > cursor, it's a duplicate day — skip
    }

    res.json({ success: true, data: { streak } });
  } catch (error) {
    next(error);
  }
};

export const getWeekly = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT DATE(created_at) AS study_date, COALESCE(SUM(duration), 0) AS total_minutes
       FROM study_logs
       WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       GROUP BY DATE(created_at)
       ORDER BY study_date`,
      [req.user.user_id]
    );

    const result = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const found = rows.find(r => {
        const rd = new Date(r.study_date);
        return rd.toISOString().slice(0, 10) === dateStr;
      });
      result.push({
        date: dateStr,
        total_minutes: found ? Number(found.total_minutes) || 0 : 0,
        day_label: ["日", "一", "二", "三", "四", "五", "六"][d.getDay()]
      });
    }

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const getOverview = async (req, res, next) => {
  try {
    const [totalRows] = await pool.execute(
      "SELECT COALESCE(SUM(duration), 0) AS total FROM study_logs WHERE user_id = ?",
      [req.user.user_id]
    );
    const [subjectRows] = await pool.execute(
      "SELECT subject_name, SUM(duration) AS minutes FROM study_logs WHERE user_id = ? GROUP BY subject_name ORDER BY minutes DESC",
      [req.user.user_id]
    );

    res.json({
      success: true,
      data: {
        total_minutes: Number(totalRows[0].total) || 0,
        subjects: subjectRows.map(r => ({ name: r.subject_name, minutes: Number(r.minutes) || 0 }))
      }
    });
  } catch (error) {
    next(error);
  }
};
