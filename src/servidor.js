import cookieParser from "cookie-parser";
import express from "express";
import { fileURLToPath } from "node:url";
import { rotasAuth } from "./auth.js";
import { conectar } from "./banco.js";
import { rotasComponentes } from "./componentes.js";
import { assinar } from "./tempo-real.js";

const app = express();
app.disable("x-powered-by");
// Em hospedagens como o Render há um proxy na frente do servidor
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());

app.get("/api/eventos", assinar);
app.use("/api/componentes", rotasComponentes);
app.use("/api", rotasAuth);
app.use("/api", (_req, res) => res.status(404).json({ erro: "Rota não encontrada." }));
app.use(express.static(fileURLToPath(new URL("../public", import.meta.url))));

// Erros: validação vira mensagem amigável; o resto vai só para o terminal
app.use((err, _req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.name === "ValidationError") {
    const erro = Object.values(err.errors).map((e) => (e.name === "CastError" ? `Valor inválido em "${e.path}".` : e.message)).join(" ");
    return res.status(400).json({ erro });
  }
  if (err.name === "DocumentNotFoundError") return res.status(404).json({ erro: "Componente não encontrado." });
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ erro: "Pedido inválido." });
  console.error(err);
  res.status(500).json({ erro: "Erro no servidor. Tente de novo." });
});

try {
  if (!process.env.JWT_SECRET) throw new Error("Falta JWT_SECRET. Veja o arquivo .env.example.");
  await conectar();
} catch (err) {
  console.error("Não foi possível iniciar:", err.message);
  process.exit(1);
}

const porta = process.env.PORT || 3000;
app.listen(porta, (err) => {
  if (err) {
    console.error("Não foi possível iniciar:", err.message);
    process.exit(1);
  }
  console.log(`MongoDB conectado. Abra http://localhost:${porta}`);
});
