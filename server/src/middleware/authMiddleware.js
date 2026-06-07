import jwt from "jsonwebtoken";

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  } else if (req.query.token) {
    // Fallback for SSE connections (EventSource doesn't support custom headers)
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "请先登录"
    });
  }
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    return res.status(500).json({
      success: false,
      message: "服务器 JWT_SECRET 未配置"
    });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);

    req.user = {
      user_id: decoded.user_id,
      username: decoded.username
    };

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Token 无效或已过期"
    });
  }
};

export default authMiddleware;
