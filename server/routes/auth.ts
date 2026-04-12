import { RequestHandler } from "express";

export const handleLogin: RequestHandler = (req, res) => {
  const { email, password } = req.body;
  // Пример: простая проверка (замени на свою логику)
  if (email === "test@test.com" && password === "123456") {
    return res.json({
      success: true,
      message: "Login successful",
      data: {
        access_token: "demo-token",
        refresh_token: "demo-refresh-token",
        token_type: "bearer",
        expires_in: 3600,
      },
    });
  }
  res.status(401).json({
    success: false,
    message: "Invalid email or password",
  });
};
