import { Router } from "express";
import { RegisterRequest } from "../dto/register_request";
import { LoginRequest } from "../dto/login_request";
import argon2 from "argon2";
import { db } from "../config/database";
import jwt from "jsonwebtoken";
import { authenticate } from "../middleware/authenticate";
import { env } from "../config/env";

const router = Router();

router.post("/register", async (req, res) => {
  const registerRequest = RegisterRequest.from(req.body);

  if (
    !registerRequest.name ||
    !registerRequest.phone ||
    !registerRequest.email ||
    !registerRequest.password
  ) {
    return res
      .status(400)
      .json({ error: "Name, phone, email and password are required." });
  }

  try {
    // hash password!
    const passwordHash = await argon2.hash(registerRequest.password);
    // insert a record
    await db.query(
      "INSERT INTO users (name, phone, email, password_hash) VALUES ($1, $2, $3, $4)",
      [
        registerRequest.name,
        registerRequest.phone,
        registerRequest.email,
        passwordHash,
      ],
    );
    res.status(201).json({ message: "Account created." });
  } catch (error) {
    // 23505 = unique violation (email already exists)
    if ((error as { code?: string }).code === "23505") {
      return res.status(409).json({ error: "Email is already registered." });
    }
    console.error(error);
    res.status(500).json({ error: "Could not register." });
  }
});

router.post("/login", async (req, res) => {
  const loginRequest = LoginRequest.from(req.body);

  if (!loginRequest.email || !loginRequest.password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  try {
    const result = await db.query(
      "SELECT id, name, phone, email, role, password_hash FROM users WHERE email = $1",
      [loginRequest.email],
    );

    const user = result.rows[0];
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    const match = await argon2.verify(
      user.password_hash,
      loginRequest.password,
    );
    if (!match) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const secret = process.env.JWT_SECRET!;
    const token = jwt.sign({ userId: user.id }, env.jwt.secret, {
      expiresIn: env.jwt.expiresIn as jwt.SignOptions["expiresIn"],
      algorithm: "HS256",
    });

    const { exp } = jwt.decode(token) as { exp: number };

    res.cookie("session", token, {
      httpOnly: true,
      secure: env.nodeEnv === "production",
      sameSite: "lax",
      maxAge: exp * 1000 - Date.now(),
    });
    res.json({
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not log in." });
  }
});

router.get("/me", authenticate, async (req, res) => {
  const result = await db.query(
    "SELECT id, name, phone, email, role FROM users WHERE id = $1",
    [req.userId!],
  );

  res.json({ user: result.rows[0] });
});

router.post("/logout", authenticate, async (req, res) => {
  res.clearCookie("session");
  res.json({ message: "Logged out." });
});

export default router;
