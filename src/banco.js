import dns from "node:dns";
import mongoose from "mongoose";

// Em alguns PCs com Windows, o Node não reconhece o DNS da rede e tenta usar
// 127.0.0.1, o que impede achar o endereço mongodb+srv:// do Atlas.
// Só nesse caso, usa servidores DNS públicos.
function corrigirDns() {
  const servidores = dns.getServers();
  if (process.platform === "win32" && servidores.every((s) => s === "127.0.0.1")) {
    dns.setServers(["1.1.1.1", "8.8.8.8"]);
  }
}

export async function conectar() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Falta MONGODB_URI. Copie .env.example para .env e preencha.");
  if (uri.startsWith("mongodb+srv://")) corrigirDns();
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
}
