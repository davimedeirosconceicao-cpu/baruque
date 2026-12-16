import { describe, expect, it } from "vitest";
import { isPinterestImage, largerImage, parseBoardRss, parseBoardUrl } from "./board";

describe("parseBoardUrl", () => {
  it("aceita pastas em vários domínios e com barra final", () => {
    expect(parseBoardUrl("https://br.pinterest.com/davi/fantasia-crista/")?.rss).toBe(
      "https://www.pinterest.com/davi/fantasia-crista.rss",
    );
    expect(parseBoardUrl("https://www.pinterest.com/davi/cenarios?invite_code=x")?.board).toBe("cenarios");
    expect(parseBoardUrl("https://pinterest.com/davi/cenarios.rss")?.username).toBe("davi");
  });
  it("recusa pins avulsos, buscas e outros sites", () => {
    expect(parseBoardUrl("https://br.pinterest.com/pin/123456/")).toBeNull();
    expect(parseBoardUrl("https://br.pinterest.com/search/pins/?q=castelo")).toBeNull();
    expect(parseBoardUrl("https://br.pinterest.com/davi/")?.rss).toBe("https://www.pinterest.com/davi/feed.rss");
    expect(parseBoardUrl("https://evilpinterest.com/davi/x/")).toBeNull();
  });
});

const sample = `<?xml version="1.0"?><rss><channel><title>Fantasia cristã</title><link>https://www.pinterest.com/davi/fantasia-crista/</link>
<item><title> </title><link>https://br.pinterest.com/pin/999/</link><description>&lt;a href=&quot;/pin/999/&quot;&gt;&lt;img src=&quot;https://i.pinimg.com/236x/bc/5b/36/real.jpg&quot;&gt;&lt;/a&gt;</description></item>
</channel></rss>`;
const sample2 = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>
<title>Fantasia cristã</title><link>https://www.pinterest.com/davi/fantasia-crista/</link>
<item><title>Castelo na névoa</title><link>https://www.pinterest.com/pin/111/</link>
<description>&lt;a href="/pin/111/"&gt;&lt;img src="https://i.pinimg.com/236x/aa/bb/cc/castelo.jpg"&gt;&lt;/a&gt;Castelo</description></item>
<item><title></title><link>https://www.pinterest.com/pin/222/</link>
<description><![CDATA[<a href="/pin/222/"><img src="https://i.pinimg.com/236x/dd/ee/ff/luz.png"></a>]]></description></item>
<item><title>Sem imagem</title><link>https://www.pinterest.com/pin/333/</link><description>texto</description></item>
<item><title>Fora</title><description>&lt;img src="https://evil.com/x.jpg"&gt;</description></item>
</channel></rss>`;

describe("parseBoardRss", () => {
  it("extrai imagens maiores, títulos e links dos pins", () => {
    const real = parseBoardRss(sample);
    expect(real.pins).toEqual([{ image: "https://i.pinimg.com/736x/bc/5b/36/real.jpg", title: null, link: "https://br.pinterest.com/pin/999/" }]);
    const r = parseBoardRss(sample2);
    expect(r.title).toBe("Fantasia cristã");
    expect(r.pins).toEqual([
      { image: "https://i.pinimg.com/736x/aa/bb/cc/castelo.jpg", title: "Castelo na névoa", link: "https://www.pinterest.com/pin/111/" },
      { image: "https://i.pinimg.com/736x/dd/ee/ff/luz.png", title: null, link: "https://www.pinterest.com/pin/222/" },
    ]);
  });
  it("só aceita imagens do servidor do Pinterest", () => {
    expect(isPinterestImage("https://i.pinimg.com/736x/a.jpg")).toBe(true);
    expect(isPinterestImage("http://i.pinimg.com/736x/a.jpg")).toBe(false);
    expect(isPinterestImage("https://i.pinimg.com.evil.com/a.jpg")).toBe(false);
    expect(largerImage("https://i.pinimg.com/236x/a/b.jpg")).toBe("https://i.pinimg.com/736x/a/b.jpg");
  });
});
