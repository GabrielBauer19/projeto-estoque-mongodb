// Cria um usuário que pode editar o estoque (ou troca a senha, se já existir).
// Uso: npm run criar-usuario
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { createInterface } from "node:readline/promises";
import { conectar } from "../src/banco.js";
import { Usuario } from "../src/modelos.js";

let [email, senha] = process.argv.slice(2);
if (!email || !senha) {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  email ||= await terminal.question("E-mail: ");
  senha ||= await terminal.question("Senha (mínimo 8 caracteres): ");
  terminal.close();
}
email = email.trim().toLowerCase();

try {
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("E-mail inválido.");
  if (senha.length < 8) throw new Error("A senha precisa ter pelo menos 8 caracteres.");
  if (Buffer.byteLength(senha) > 72) throw new Error("A senha pode ter no máximo 72 caracteres.");
  await conectar();
  await Usuario.init(); // garante o índice de e-mail único
  const jaExiste = await Usuario.exists({ email });
  await Usuario.updateOne({ email }, { senhaHash: await bcrypt.hash(senha, 12) }, { upsert: true });
  console.log(jaExiste ? `Senha de ${email} atualizada.` : `Usuário ${email} criado.`);
} catch (err) {
  console.error("Erro:", err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
