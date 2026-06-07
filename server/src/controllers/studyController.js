import pool from "../config/db.js";
import { generateZenText } from "../services/llmService.js";

export const finishStudy = async (req, res, next) => {
  try {
    const { duration, subject_name, intention, zen_style } = req.body;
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
    const intentionText = typeof intention === "string" ? intention.trim().slice(0, 200) : "";
    const style = typeof zen_style === "string" ? zen_style : "zen";

    let zenText;
    let llmUnavailable = false;

    try {
      zenText = await generateZenText({
        duration: parsedDuration,
        subjectName,
        style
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
      const fallbacks = {
        zen: [
          `${subjectName}，${durStr}。时间从不说话，但它记住了你低头的样子。`,
          `${durStr}的${subjectName}，像一滴墨落入水面，看不见了，但水已经不是原来的水。`,
          `你在${subjectName}上花了${durStr}，这个世界又多了一点点普通人看不见的厚度。`,
          `${subjectName}，${durStr}。专注不是对抗分心，是回到自己。`,
          `${durStr}过去了，你坐在${subjectName}旁边，像坐在一条河边。河什么都没说，你也是。`
        ],
        inspire: [
          `${durStr}的${subjectName}，你比想象中更坚韧。`,
          `${subjectName}，${durStr}。你今天的努力，是未来的伏笔。`,
          `${durStr}，你把时间变成了燃料，而不是消遣。`
        ],
        heal: [
          `${subjectName}，${durStr}。辛苦了，你已经做得很好了。`,
          `${durStr}的专注之后，请允许自己休息一会儿。`,
          `${subjectName}，${durStr}。你在对自己好，这很重要。`
        ],
        minimal: [
          `${subjectName}，${durStr}。`,
          `${subjectName} · ${durStr}。完成了。`,
          `${durStr}，${subjectName}。一笔。`
        ],
        humor: [
          `${subjectName}，${durStr}。你的大脑此刻可能在冒烟，但这是进步的焦香。`,
          `${durStr}的${subjectName}，看吧，拖延症今天没赢。`,
          `${subjectName}，${durStr}。现在你有资格点一杯奶茶了。`
        ]
      };
      const list = fallbacks[style] || fallbacks.zen;
      zenText = list[Math.floor(Math.random() * list.length)];
    }

    const [result] = await pool.execute(
      "INSERT INTO study_logs (user_id, duration, subject_name, intention, zen_text) VALUES (?, ?, ?, ?, ?)",
      [req.user.user_id, parsedDuration, subjectName, intentionText, zenText]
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
        intention,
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

export const exportStudyHistory = async (req, res, next) => {
  try {
    const format = req.query.format || "json";
    const [rows] = await pool.execute(
      `SELECT
        subject_name, intention, duration,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS created_at,
        zen_text
      FROM study_logs
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC`,
      [req.user.user_id]
    );

    if (format === "csv") {
      const header = "科目,宣言,时长(分钟),时间,禅语\n";
      const csvRows = rows.map(r =>
        `"${(r.subject_name || "").replace(/"/g, '""')}","${(r.intention || "").replace(/"/g, '""')}",${r.duration},"${r.created_at}","${(r.zen_text || "").replace(/"/g, '""')}"`
      ).join("\n");
      const bom = "﻿";
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", "attachment; filename=deep-time-export.csv");
      return res.send(bom + header + csvRows);
    }

    return res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    return next(error);
  }
};
