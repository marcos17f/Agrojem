/**
 * Logo oficial da Agrojem. O arquivo tem fundo branco e letras escuras, então fica sempre sobre uma placa branca
 * (cabeçalho, rodapé e painel são verde-escuros).
 */
export function Logo() {
  return (
    // <img> e não next/image: o loader do site só gera as versões das fotos, e o logo é pequeno
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/img/logo-agrojem.webp"
      alt="Agrojem Gurguéia Vale"
      width={900}
      height={266}
      className="h-11 w-auto rounded-lg bg-white px-2 py-1"
    />
  );
}
