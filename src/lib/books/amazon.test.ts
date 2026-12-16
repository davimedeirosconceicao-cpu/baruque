import { describe, expect, it } from "vitest";
import { isAmazonShortLink, isbn10to13, isValidIsbn10, parseAmazonUrl } from "./amazon";

describe("parseAmazonUrl", () => {
  it("extrai o ISBN de um link longo da Amazon Brasil", () => {
    const l = parseAmazonUrl(
      "https://www.amazon.com.br/Cr%C3%B4nicas-N%C3%A1rnia-C-S-Lewis/dp/857827069X/ref=sr_1_1?crid=XYZ&keywords=narnia",
    );
    expect(l?.asin).toBe("857827069X");
    expect(l?.isbn10).toBe("857827069X");
    expect(l?.isbn13).toBe("9788578270698");
    expect(l?.slugTitle).toBe("Crônicas Nárnia C S Lewis");
    expect(l?.canonical).toBe("https://www.amazon.com.br/dp/857827069X");
  });

  it("aceita /gp/product/ e domínio sem www", () => {
    const l = parseAmazonUrl("https://amazon.com/gp/product/0060652934?th=1");
    expect(l?.isbn10).toBe("0060652934");
    expect(l?.canonical).toBe("https://www.amazon.com/dp/0060652934");
  });

  it("reconhece ASIN de Kindle sem ISBN", () => {
    const l = parseAmazonUrl("https://www.amazon.com.br/Livro-Teste-ebook/dp/B0ABCDEF12");
    expect(l?.asin).toBe("B0ABCDEF12");
    expect(l?.isbn10).toBeNull();
    expect(l?.slugTitle).toBe("Livro Teste ebook");
  });

  it("recusa links que não são da Amazon ou sem produto", () => {
    expect(parseAmazonUrl("https://www.amazon.com.br/s?k=narnia")).toBeNull();
    expect(parseAmazonUrl("https://evil-amazon.com.br/dp/857827069X")).toBeNull();
    expect(parseAmazonUrl("não é link")).toBeNull();
  });
});

describe("ISBN", () => {
  it("valida ISBN-10 e converte para 13", () => {
    expect(isValidIsbn10("080442957X")).toBe(true);
    expect(isValidIsbn10("8578270699")).toBe(false);
    expect(isbn10to13("0060652934")).toBe("9780060652937");
  });
  it("identifica links curtos", () => {
    expect(isAmazonShortLink("https://amzn.to/3abcd")).toBe(true);
    expect(isAmazonShortLink("https://a.co/d/abc")).toBe(true);
    expect(isAmazonShortLink("https://www.amazon.com/dp/0060652934")).toBe(false);
  });
});

import { parsePrice } from "./price";
describe("parsePrice", () => {
  it("entende formatos brasileiros e internacionais", () => {
    expect(parsePrice("49,90")).toBe(49.9);
    expect(parsePrice("R$ 1.234,56")).toBe(1234.56);
    expect(parsePrice("39.90")).toBe(39.9);
    expect(parsePrice("")).toBeNull();
  });
});

describe("BrasilAPI", () => {
  it("converte a resposta da consulta de ISBN", async () => {
    const { parseBrasilApi } = await import("./amazon");
    const b = parseBrasilApi(
      { isbn: "9786552170057", title: "A Lâmina", subtitle: null, authors: ["Autora"], publisher: "Editora", synopsis: " Sinopse ", year: 2025, cover_url: null },
      "9786552170057",
    );
    expect(b).toMatchObject({ source: "brasil_api", title: "A Lâmina", authors: ["Autora"], year: "2025", description: "Sinopse" });
    expect(b?.cover_url).toContain("covers.openlibrary.org");
    expect(parseBrasilApi({}, "1")).toBeNull();
  });
});
