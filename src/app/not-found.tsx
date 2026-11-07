import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <section className="grid min-h-[80svh] place-items-center bg-mata px-5 pt-24 text-center text-white">
      <div className="space-y-6">
        <p className="titulo text-8xl text-broto">404</p>
        <h1 className="titulo text-4xl">Essa página saiu da rota</h1>
        <p className="text-white/70">Parece que o drone desviou. Volte para o início ou veja o catálogo.</p>
        <div className="flex justify-center gap-3">
          <Link href="/" className="btn-broto">Início</Link>
          <Link href="/produtos/" className="btn-claro">Produtos</Link>
        </div>
      </div>
    </section>
  );
}
