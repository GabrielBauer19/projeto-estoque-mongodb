import bcrypt from "bcryptjs";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import jwt from "jsonwebtoken";
import { Usuario } from "./modelos.js";

const COOKIE = "sessao";
const SETE_DIAS = 7 * 24 * 60 * 60; // em segundos

// httpOnly: o JavaScript da página não lê o cookie.
// sameSite strict: outros sites não conseguem usar a sessão.
const opcoesCookie = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
};

async function usuarioDaSessao(req) {
  const token = req.cookies[COOKIE];
  if (!token) return null;
  let dados;
  try {
    dados = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null; // expirado ou adulterado
  }
  // Consulta o banco para que um usuário removido perca o acesso na hora
  return Usuario.findById(dados.sub);
}

export async function exigirLogin(req, res, next) {
  req.usuario = await usuarioDaSessao(req);
  if (!req.usuario) return res.status(401).json({ erro: "Você precisa entrar para fazer alterações." });
  next();
}

const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { erro: "Muitas tentativas. Espere alguns minutos e tente de novo." },
});

export const rotasAuth = Router();

rotasAuth.get("/sessao", async (req, res) => {
  const usuario = await usuarioDaSessao(req);
  res.json({ usuario: usuario && { email: usuario.email } });
});

rotasAuth.post("/login", limiteLogin, async (req, res) => {
  const { email, senha } = req.body ?? {};
  // Só aceita texto: impede injeção de operadores do MongoDB, como {"$ne": null}
  if (typeof email !== "string" || typeof senha !== "string") {
    return res.status(400).json({ erro: "Informe e-mail e senha." });
  }
  const usuario = await Usuario.findOne({ email: email.trim().toLowerCase() });
  if (!usuario || !(await bcrypt.compare(senha, usuario.senhaHash))) {
    return res.status(401).json({ erro: "E-mail ou senha incorretos." });
  }
  const token = jwt.sign({ sub: usuario.id }, process.env.JWT_SECRET, { expiresIn: SETE_DIAS });
  res.cookie(COOKIE, token, { ...opcoesCookie, maxAge: SETE_DIAS * 1000 });
  res.json({ usuario: { email: usuario.email } });
});

rotasAuth.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE, opcoesCookie);
  res.status(204).end();
});
