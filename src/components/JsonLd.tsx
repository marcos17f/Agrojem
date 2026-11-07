/** Injeta dados estruturados (Schema.org) para o Google entender a página. */
export function JsonLd({ dados }: { dados: object }) {
  return (
    <script
      type="application/ld+json"
      // JSON gerado no build a partir de dados nossos (não vem do usuário).
      dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, "\\u003c") }}
    />
  );
}
