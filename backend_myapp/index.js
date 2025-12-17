const express = require("express");
const pool = require("./db");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
require("dotenv").config();

const app = express();
app.use(express.json());

const port = process.env.SERVER_PORT || 5137;


app.get("/", (req, res) => {
  res.send("OAuth demo backend is running");
});


app.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({ now: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "DB error" });
  }
});


app.post("/authorize", async (req, res) => {
  try {
    const { email, password } = req.body;

    const userResult = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = userResult.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);

    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const code = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await pool.query(
      "INSERT INTO oauth_codes (user_id, code, expires_at) VALUES ($1, $2, $3)",
      [user.id, code, expiresAt]
    );

    return res.json({ code });
  } catch (err) {
    console.error("AUTHORIZE ERROR:", err);
    return res.status(500).json({ error: "Server error" });
  }
});


app.post("/token", async (req, res) => {
  try {
    const { code } = req.body;

    const result = await pool.query(
      "SELECT * FROM oauth_codes WHERE code = $1",
      [code]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: "Invalid authorization code" });
    }

    const authCode = result.rows[0];

    if (new Date(authCode.expires_at) < new Date()) {
      return res.status(400).json({ error: "Authorization code expired" });
    }

    const accessToken = crypto.randomBytes(32).toString("hex");
    const refreshToken = crypto.randomBytes(32).toString("hex");

    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await pool.query(
      "INSERT INTO oauth_tokens (user_id, access_token, refresh_token, expires_at) VALUES ($1, $2, $3, $4)",
      [authCode.user_id, accessToken, refreshToken, expiresAt]
    );

    await pool.query("DELETE FROM oauth_codes WHERE id = $1", [
      authCode.id,
    ]);

    return res.json({
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: "Bearer",
      expires_in: 3600,
    });
  } catch (err) {
    console.error("TOKEN ERROR:", err);
    return res.status(500).json({ error: "Server error" });
  }
});


app.post("/refresh", async (req, res) => {
  try {
    const { refresh_token } = req.body;

    if (!refresh_token) {
      return res.status(400).json({ error: "Missing refresh token" });
    }

    const result = await pool.query(
      "SELECT * FROM oauth_tokens WHERE refresh_token = $1",
      [refresh_token]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: "Invalid refresh token" });
    }

    const tokenRow = result.rows[0];


    if (new Date(tokenRow.expires_at) < new Date()) {
      return res.status(400).json({ error: "Refresh token expired" });
    }


    const newAccessToken = crypto.randomBytes(32).toString("hex");

    const newExpiresAt = new Date(Date.now() + 60 * 60 * 1000); 


    await pool.query(
      "UPDATE oauth_tokens SET access_token = $1, expires_at = $2 WHERE id = $3",
      [newAccessToken, newExpiresAt, tokenRow.id]
    );

    return res.json({
      access_token: newAccessToken,
      token_type: "Bearer",
      expires_in: 3600
    });

  } catch (err) {
    console.error("REFRESH TOKEN ERROR:", err);
    return res.status(500).json({ error: "Server error" });
  }
});




app.listen(port, () => {
  console.log("Server started on port", port);
});
