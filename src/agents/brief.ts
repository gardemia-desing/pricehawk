/**
 * 📰 Brief: turns the raw events into a short "what happened and what to do" note.
 */
import type { EventType } from "../models.js";
import { type AgentContext, type AgentResult, LANGUAGE_NAMES, sellerContext } from "./context.js";

export async function runBrief(ctx: AgentContext, sinceIso?: string): Promise<AgentResult> {
  ctx.log("📰  Brief → summarising what changed");
  const lastBrief = ctx.db.events({ types: ["brief"], limit: 1 })[0];
  const since = sinceIso ?? lastBrief?.ts ?? new Date(Date.now() - 24 * 3600_000).toISOString();
  const events = ctx.db.events({ since, limit: 400 }).filter((e) => e.type !== "brief");
  if (!events.length) return { summary: "Nothing new since the last brief", events: 0 };

  const counts: Partial<Record<EventType, number>> = {};
  for (const e of events) counts[e.type] = (counts[e.type] ?? 0) + 1;
  const priority = ["supplier_unavailable", "margin_alert", "cost_change", "price_drop", "opportunity", "new_product", "out_of_stock", "price_rise", "back_in_stock", "fake_discount", "removed"];
  const top = [...events].sort((a, b) => priority.indexOf(a.type) - priority.indexOf(b.type)).slice(0, 25);

  let markdown: string;
  if (ctx.brain.enabled) {
    const lang = LANGUAGE_NAMES[ctx.settings.language] ?? ctx.settings.language;
    const prompt = [
      "You are Pricehawk, a calm, sharp analyst for an e-commerce seller.",
      sellerContext(ctx),
      `Write in ${lang}.`,
      "Write a brief for the seller from the events below: a one-line headline, then 3 to 5 short bullets on what",
      "matters most (money at risk first), then one line starting with '→' with the single most important action.",
      "Use plain markdown, no headings, under 120 words. Do not invent numbers that are not in the events.",
      "",
      JSON.stringify(top.map((e) => ({ type: e.type, title: e.title }))),
    ].join("\n");
    try {
      markdown = (await ctx.brain.ask(prompt)).trim();
    } catch (e) {
      ctx.log(`   brain unavailable (${e instanceof Error ? e.message : e}); writing a plain brief`);
      markdown = plainBrief(counts, top, ctx.settings.language);
    }
  } else {
    markdown = plainBrief(counts, top, ctx.settings.language);
  }

  ctx.db.addEvent({
    type: "brief",
    severity: "info",
    title: markdown.split("\n")[0].replace(/^[#*\s]+|[*]+$/g, "").slice(0, 160),
    detail: { markdown, counts, since },
  });
  ctx.db.save();
  return { summary: `Brief written from ${events.length} events`, events: 1 };
}

type Lang = "en" | "es";

const PHRASES: Record<Lang, Record<EventType, [string, string]>> = {
  en: {
    new_product: ["new competitor product", "new competitor products"],
    price_drop: ["competitor price cut", "competitor price cuts"],
    price_rise: ["competitor price rise", "competitor price rises"],
    out_of_stock: ["competitor sell-out", "competitor sell-outs"],
    back_in_stock: ["competitor restock", "competitor restocks"],
    removed: ["removed product", "removed products"],
    fake_discount: ["fake discount", "fake discounts"],
    cost_change: ["supplier cost change", "supplier cost changes"],
    margin_alert: ["margin alert", "margin alerts"],
    supplier_unavailable: ["supplier stock-out", "supplier stock-outs"],
    opportunity: ["new opportunity", "new opportunities"],
    brief: ["brief", "briefs"],
  },
  es: {
    new_product: ["producto nuevo de la competencia", "productos nuevos de la competencia"],
    price_drop: ["bajada de precio de la competencia", "bajadas de precio de la competencia"],
    price_rise: ["subida de precio de la competencia", "subidas de precio de la competencia"],
    out_of_stock: ["agotado en la competencia", "agotados en la competencia"],
    back_in_stock: ["reposición en la competencia", "reposiciones en la competencia"],
    removed: ["producto retirado", "productos retirados"],
    fake_discount: ["descuento falso", "descuentos falsos"],
    cost_change: ["cambio de costo del proveedor", "cambios de costo del proveedor"],
    margin_alert: ["alerta de margen", "alertas de margen"],
    supplier_unavailable: ["proveedor sin stock", "proveedores sin stock"],
    opportunity: ["oportunidad nueva", "oportunidades nuevas"],
    brief: ["resumen", "resúmenes"],
  },
};

/** One concrete next step per kind of problem: each one asks for a different action. */
const ACTIONS: Record<Lang, Partial<Record<EventType, string>> & { none: string; since: string; quiet: string }> = {
  en: {
    supplier_unavailable: "→ Pause ads for this product or switch supplier before orders pile up.",
    margin_alert: "→ Raise the price to the suggested one or find a cheaper supplier.",
    cost_change: "→ Check that this product still makes money at your current price.",
    price_drop: "→ Compare your price for this product with the competitor's new price.",
    none: "→ Nothing urgent. Review the new opportunities when you have a minute.",
    since: "Since the last brief",
    quiet: "nothing urgent",
  },
  es: {
    supplier_unavailable: "→ Pausa los anuncios de este producto o cambia de proveedor antes de que se acumulen pedidos.",
    margin_alert: "→ Sube el precio al sugerido o busca un proveedor más barato.",
    cost_change: "→ Revisa que este producto siga dejando ganancia a tu precio actual.",
    price_drop: "→ Compara tu precio de este producto con el nuevo precio de la competencia.",
    none: "→ Nada urgente. Revisa las oportunidades nuevas cuando tengas un momento.",
    since: "Desde el último resumen",
    quiet: "nada urgente",
  },
};

export function plainBrief(
  counts: Partial<Record<EventType, number>>,
  top: { type: EventType; title: string }[],
  language = "en",
): string {
  const lang: Lang = language === "es" ? "es" : "en";
  const parts = Object.entries(counts).map(([t, n]) => `${n} ${PHRASES[lang][t as EventType][n === 1 ? 0 : 1]}`);
  const urgent = top.find((e) => ["supplier_unavailable", "margin_alert", "cost_change", "price_drop"].includes(e.type));
  const headline = urgent ? urgent.title : `${parts[0] ?? "0"}, ${ACTIONS[lang].quiet}.`;
  const bullets = top.filter((e) => e !== urgent).slice(0, 4).map((e) => `- ${e.title}`);
  return [
    headline,
    `${ACTIONS[lang].since}: ${parts.join(", ")}.`,
    ...bullets,
    (urgent && ACTIONS[lang][urgent.type]) || ACTIONS[lang].none,
  ].join("\n");
}
