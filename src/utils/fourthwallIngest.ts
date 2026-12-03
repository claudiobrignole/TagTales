import type { Firestore } from "firebase-admin/firestore";
import { fetchFourthwallOrder, indexShopProducts, loadProductFacts } from "./fourthwallCatalog.ts";
import { applyFourthwallPlan } from "./fourthwallApply.ts";
import { planFourthwallOrder, type FourthwallOrder } from "./fourthwallOrderPlan.ts";
import { eurRatesFor } from "./fourthwallFx.ts";
import type { ShopProductIndex } from "./fourthwallCatalog.ts";

export async function ingestFourthwallEvent(db: Firestore, event: {
  type?: string;
  testMode?: boolean;
  data?: { id?: string; orderId?: string } | string;
}): Promise<{ ignored?: string; orderId?: string; lines?: number; alerts?: number }> {
  if (event.testMode) return { ignored: "test" };
  if (event.type !== "ORDER_PLACED" && event.type !== "ORDER_UPDATED") {
    return { ignored: event.type || "unknown" };
  }

  const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
  const orderId = data?.id || data?.orderId;
  if (!orderId) return { ignored: "no-order" };

  const order = (await fetchFourthwallOrder(orderId)) as FourthwallOrder;
  const writers = await db.collection("scrittori").get();
  const writerUidBySlug: Record<string, string> = {};
  // Writers represented by an agent: the agent is paid (contratto di mostra, pagamento liberatorio).
  const agentUidBySlug: Record<string, string> = {};
  const slugs: string[] = [];
  writers.forEach((doc) => {
    const slug = String(doc.data().slug || "").trim().toLowerCase();
    const uid = doc.data().uid;
    if (!slug || !uid) return;
    writerUidBySlug[slug] = String(uid);
    const agentId = String(doc.data().agenteId || "").trim();
    if (agentId) agentUidBySlug[slug] = agentId;
    slugs.push(slug);
  });

  const cached = await indexShopProducts(slugs);
  const index: ShopProductIndex = { ...cached };
  for (const offer of order.offers || []) {
    const productId = offer.id;
    if (!productId || !index[productId]) continue;
    const facts = await loadProductFacts(productId);
    index[productId] = { ...index[productId], ...facts };
    // Per-product settings kept by Tag Tales (e.g. the book fee fixed in the exhibition contract).
    const config = await db.collection("fourthwall_product_config").doc(productId).get();
    if (config.exists) {
      const fee = Number(config.data()?.bookPlatformFeeEur);
      if (Number.isFinite(fee) && fee >= 0) index[productId].bookPlatformFeeEur = fee;
    }
  }

  const currencies = (order.offers || []).map((offer) =>
    String(offer.variant?.price?.currency || offer.variant?.unitPrice?.currency || "USD"),
  );
  // ECB rate of the order date, as the contracts require.
  const eurPerUnitByCurrency = await eurRatesFor(currencies, order.createdAt ?? null);
  const plan = planFourthwallOrder(order, index, writerUidBySlug, eurPerUnitByCurrency, agentUidBySlug);
  await applyFourthwallPlan(db, plan);
  return { orderId, lines: plan.lines.length, alerts: plan.alerts.length };
}
