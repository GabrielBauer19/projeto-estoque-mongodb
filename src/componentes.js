import { Router } from "express";
import mongoose from "mongoose";
import { exigirLogin } from "./auth.js";
import { Componente } from "./modelos.js";
import { avisarMudanca } from "./tempo-real.js";

const CAMPOS = ["nome", "local", "categoria", "descricao", "quantidade", "minimo"];
const filtrarCampos = (corpo) => Object.fromEntries(CAMPOS.filter((c) => c in (corpo ?? {})).map((c) => [c, corpo[c]]));
const naoEncontrado = (res) => res.status(404).json({ erro: "Componente não encontrado. Talvez alguém já tenha excluído." });

export const rotasComponentes = Router();

rotasComponentes.param("id", (_req, res, next, id) => (mongoose.isObjectIdOrHexString(id) ? next() : naoEncontrado(res)));

// Consulta pública
rotasComponentes.get("/", async (_req, res) => {
  res.json(await Componente.find().sort("nome"));
});

// Daqui para baixo, só quem fez login
rotasComponentes.post("/", exigirLogin, async (req, res) => {
  const item = await Componente.create(filtrarCampos(req.body));
  avisarMudanca();
  res.status(201).json(item);
});

rotasComponentes.put("/:id", exigirLogin, async (req, res) => {
  const item = await Componente.findById(req.params.id);
  if (!item) return naoEncontrado(res);
  await item.set(filtrarCampos(req.body)).save();
  avisarMudanca();
  res.json(item);
});

// Botões + e −. O $inc é atômico: duas pessoas clicando ao mesmo tempo não
// sobrescrevem uma à outra, e o filtro impede a quantidade de ficar negativa.
rotasComponentes.patch("/:id/quantidade", exigirLogin, async (req, res) => {
  const delta = req.body?.delta;
  if (!Number.isSafeInteger(delta)) return res.status(400).json({ erro: "Ajuste de quantidade inválido." });
  const item = await Componente.findOneAndUpdate(
    { _id: req.params.id, quantidade: { $gte: -delta } },
    { $inc: { quantidade: delta } },
    { returnDocument: "after" },
  );
  if (!item) {
    if (!(await Componente.exists({ _id: req.params.id }))) return naoEncontrado(res);
    return res.status(409).json({ erro: "A quantidade não pode ficar negativa." });
  }
  avisarMudanca();
  res.json(item);
});

rotasComponentes.delete("/:id", exigirLogin, async (req, res) => {
  if (!(await Componente.findByIdAndDelete(req.params.id))) return naoEncontrado(res);
  avisarMudanca();
  res.status(204).end();
});
