/** Saída do adapter-cloudflare: existe só depois do `vite build`. */
declare module '*/_worker.js' {
  const kit: { fetch: (request: Request, env: never, ctx: ExecutionContext) => Promise<Response> };
  export default kit;
}
