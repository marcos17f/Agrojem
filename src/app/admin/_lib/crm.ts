/** Valores do CRM com os MESMOS nomes dos enums da API (se a tela mandar um valor que a API não conhece, ela recusa). */

export const FRENTES = { GURGUEIA: "Gurguéia (insumos)", DRONES: "Drones", IRRIGACAO: "Irrigação" } as const;
export type Frente = keyof typeof FRENTES;
export const LISTA_FRENTES = Object.keys(FRENTES) as Frente[];

export const PERFIS = { ADMIN: "Administrador", EDITOR: "Editor", VENDEDOR: "Vendedor" } as const;
