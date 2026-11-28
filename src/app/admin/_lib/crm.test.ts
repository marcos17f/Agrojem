import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ehGestor, lerReais, telefone } from "./crm.ts";

describe("lerReais — parse de valores monetários em formato brasileiro", () => {
  it("converte valores com vírgula decimal e ponto de milhar", () => {
    assert.equal(lerReais("1.500,00"), 1500);
    assert.equal(lerReais("185.000,50"), 185000.5);
    assert.equal(lerReais("R$ 2.350,75"), 2350.75);
    assert.equal(lerReais("89,90"), 89.9);
  });

  it("converte milhares inteiros sem vírgula e decimais com ponto", () => {
    assert.equal(lerReais("185.000"), 185000);
    assert.equal(lerReais("1.200.000"), 1200000);
    assert.equal(lerReais("1500.50"), 1500.5);
    assert.equal(lerReais("500"), 500);
  });

  it("retorna NaN para texto vazio ou inválido", () => {
    assert.equal(Number.isNaN(lerReais("")), true);
    assert.equal(Number.isNaN(lerReais("abc")), true);
  });
});

describe("ehGestor — permissões gerenciais do CRM", () => {
  it("libera apenas ADMIN e GERENTE", () => {
    assert.equal(ehGestor("ADMIN"), true);
    assert.equal(ehGestor("GERENTE"), true);
    assert.equal(ehGestor("VENDEDOR"), false);
    assert.equal(ehGestor("FINANCEIRO"), false);
    assert.equal(ehGestor("EDITOR"), false);
    assert.equal(ehGestor(null), false);
  });
});

describe("telefone — formatação preservando DDD 55", () => {
  it("remove DDI 55 apenas quando o número tem 12+ dígitos", () => {
    assert.equal(telefone("5589981350004"), "(89) 98135-0004");
    assert.equal(telefone("558935621234"), "(89) 3562-1234");
    assert.equal(telefone("5555991234567"), "(55) 99123-4567");
    assert.equal(telefone("55991234567"), "(55) 99123-4567");
    assert.equal(telefone("5535621234"), "(55) 3562-1234");
  });
});
