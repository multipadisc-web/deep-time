import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";

const USERNAME_PATTERN = /^[a-zA-Z0-9_\u4e00-\u9fa5]{3,32}$/;

export const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({
        success: false,
        message: "username 和 password 必须为字符串"
      });
    }

    const normalizedUsername = username.trim();

    if (!USERNAME_PATTERN.test(normalizedUsername)) {
      return res.status(400).json({
        success: false,
        message: "用户名需为 3-32 位中文、英文、数字或下划线"
      });
    }

    if (password.length < 6 || password.length > 64) {
      return res.status(400).json({
        success: false,
        message: "密码长度需为 6-64 位"
      });
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      return res.status(500).json({
        success: false,
        message: "服务器 JWT_SECRET 未配置"
      });
    }

    const [users] = await pool.execute(
      "SELECT id, username, password_hash FROM users WHERE username = ? LIMIT 1",
      [normalizedUsername]
    );

    const user = users[0];

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "用户不存在"
      });
    }

    const isPasswordMatched = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordMatched) {
      return res.status(401).json({
        success: false,
        message: "密码错误"
      });
    }

    const token = jwt.sign(
      {
        user_id: user.id,
        username: user.username
      },
      jwtSecret,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "7d"
      }
    );

    return res.json({
      success: true,
      token,
      username: user.username
    });
  } catch (error) {
    return next(error);
  }
};

export const register = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({
        success: false,
        message: "username 和 password 必须为字符串"
      });
    }

    const normalizedUsername = username.trim();

    if (!USERNAME_PATTERN.test(normalizedUsername)) {
      return res.status(400).json({
        success: false,
        message: "用户名需为 3-32 位中文、英文、数字或下划线"
      });
    }

    if (password.length < 6 || password.length > 64) {
      return res.status(400).json({
        success: false,
        message: "密码长度需为 6-64 位"
      });
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      return res.status(500).json({
        success: false,
        message: "服务器 JWT_SECRET 未配置"
      });
    }

    const [existing] = await pool.execute(
      "SELECT id FROM users WHERE username = ? LIMIT 1",
      [normalizedUsername]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "该名号已被占用，请另择一名"
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      "INSERT INTO users (username, password_hash) VALUES (?, ?)",
      [normalizedUsername, passwordHash]
    );

    const token = jwt.sign(
      {
        user_id: result.insertId,
        username: normalizedUsername
      },
      jwtSecret,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "7d"
      }
    );

    return res.status(201).json({
      success: true,
      token,
      username: normalizedUsername
    });
  } catch (error) {
    return next(error);
  }
};

export const getCurrentUser = async (req, res) => {
  return res.json({
    success: true,
    data: {
      user_id: req.user.user_id,
      username: req.user.username
    }
  });
};
