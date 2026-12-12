// Tempo real com Server-Sent Events: cada página aberta mantém uma conexão,
// e o servidor avisa todas quando o estoque muda.
const paginas = new Set();

export function assinar(req, res) {
  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache", "X-Accel-Buffering": "no" });
  res.flushHeaders();
  paginas.add(res);
  req.on("close", () => paginas.delete(res));
}

export function avisarMudanca() {
  for (const res of paginas) res.write("event: mudou\ndata: {}\n\n");
}

// Mantém as conexões vivas em servidores que derrubam conexões paradas
setInterval(() => { for (const res of paginas) res.write(": ping\n\n"); }, 25000).unref();
