import pool from "../config/db.js";
import { generateZenText } from "../services/llmService.js";

export const finishStudy = async (req, res, next) => {
  try {
    const { duration, subject_name } = req.body;
    const parsedDuration = Number(duration);

    if (!Number.isInteger(parsedDuration) || parsedDuration <= 0 || parsedDuration > 1440) {
      return res.status(400).json({
        success: false,
        message: "duration 必须为 1-1440 之间的整数分钟"
      });
    }

    if (typeof subject_name !== "string" || subject_name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "subject_name 不能为空"
      });
    }

    const subjectName = subject_name.trim().slice(0, 100);

    let zenText;
    let llmUnavailable = false;

    try {
      zenText = await generateZenText({
        duration: parsedDuration,
        subjectName
      });
    } catch (llmError) {
      llmUnavailable = true;
      // Graceful fallback — the session always gets saved
      const hourPart = Math.floor(parsedDuration / 60) > 0
        ? `${Math.floor(parsedDuration / 60)}小时`
        : "";
      const minPart = parsedDuration % 60 > 0
        ? `${parsedDuration % 60}分钟`
        : "";
      const durStr = hourPart + minPart;
      const fallbacks = [
        `${subjectName}，${durStr}。时间从不说话，但它记住了你低头的样子。`,
        `${durStr}的${subjectName}，像一滴墨落入水面，看不见了，但水已经不是原来的水。`,
        `你在${subjectName}上花了${durStr}，这个世界又多了一点点普通人看不见的厚度。`,
        `${subjectName}，${durStr}。专注不是对抗分心，是回到自己。`,
        `${durStr}过去了，你坐在${subjectName}旁边，像坐在一条河边。河什么都没说，你也是。`
      ];
      zenText = fallbacks[Math.floor(Math.random() * fallbacks.length)];
    }

    const [result] = await pool.execute(
      "INSERT INTO study_logs (user_id, duration, subject_name, zen_text) VALUES (?, ?, ?, ?)",
      [req.user.user_id, parsedDuration, subjectName, zenText]
    );

    return res.status(201).json({
      success: true,
      data: {
        log_id: result.insertId,
        zen_text: zenText,
        llm_unavailable: llmUnavailable
      }
    });
  } catch (error) {
    return next(error);
  }
};

export const getStudyHistory = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT
        id,
        duration,
        subject_name,
        zen_text,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS created_at
      FROM study_logs
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC`,
      [req.user.user_id]
    );

    return res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    return next(error);
  }
};
