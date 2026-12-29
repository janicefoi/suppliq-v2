/**
 * Second demo organisation: Caves Dumont SAS, a French wine and spirits
 * merchant with branches in Bordeaux and Lyon.
 *
 * Why a second tenant exists
 * --------------------------
 * Meridian Electronics demonstrates the ERP. It does not demonstrate that the
 * system is multi-tenant, and it exercises the AI layer over one demand shape:
 * steady industrial components with mild variation. A wine merchant is the
 * opposite in every way that the analytics care about.
 *
 *   - Revenue is violently top-heavy. A handful of classed-growth Bordeaux
 *     earn more than a hundred cases of table wine, so the Pareto curve that
 *     drives ABC classification is far steeper than Meridian's.
 *   - Demand is seasonal in several independent directions at once. Champagne
 *     triples in December, rosé collapses in winter and peaks in July,
 *     Beaujolais Nouveau sells for three weeks a year and never again.
 *   - Rare vintages sell in ones and twos at unpredictable intervals, which is
 *     exactly the sporadic pattern the XYZ axis is meant to isolate.
 *
 * Together those produce genuinely different output on the same pages rather
 * than the same shapes with new labels.
 *
 * Anchoring
 * ---------
 * The daily demo refresh (lib/demo/refresh-demo-data.ts) is NOT org-scoped: it
 * shifts every date column in every table by a single offset computed from the
 * newest sale in the whole database. An organisation whose history ends before
 * that newest sale therefore stays permanently behind, and no later refresh
 * can rescue it.
 *
 * So this seed ends its history on the existing maximum sale date rather than
 * on today. Both organisations then move together forever after. With an empty
 * database it falls back to today, which is the same thing.
 *
 * Receipt numbers use RCP-YYYYMMDD-NNNN because the refresh regenerates every
 * sale into that format regardless of what it finds. A different prefix would
 * survive exactly until the first refresh.
 *
 * Determinism
 * -----------
 * All randomness comes from a seeded generator, so re-running produces
 * byte-identical data and the script is safe to re-run.
 */

import { PrismaClient, Role, SaleType, PaymentStatus, StockMovementReason, ExpenseCategory, OrgPlan } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// Target selection mirrors scripts/seed-prod.ts: PROD_DATABASE_URL wins when
// set, so seeding a remote database never requires editing .env and then
// remembering to put it back. Prisma reads DATABASE_URL otherwise.
const target = process.env.PROD_DATABASE_URL?.trim().replace(/^=+/, "").replace(/^["']|["']$/g, "");

if (target && /@(localhost|127\.0\.0\.1)[:/]/.test(target)) {
  console.error("PROD_DATABASE_URL points at localhost. Unset it to seed locally.");
  process.exit(1);
}

const prisma = new PrismaClient(
  target ? { datasources: { db: { url: target } } } : undefined
);

if (target) {
  const host = target.replace(/\/\/[^@]*@/, "//***@").replace(/\?.*$/, "");
  console.log(`Target: ${host}`);
}

const ORG_ID = "caves-org";
const HISTORY_DAYS = 270;          // ~9 months, matching Meridian's depth
const VAT_RATE = 20;               // French TVA on wine and spirits
const VAT_FRACTION = VAT_RATE / (100 + VAT_RATE);

const hash = (p: string) => bcrypt.hash(p, 10);
const money = (n: number) => Math.round(n * 100) / 100;
const vatOf = (gross: number) => money(gross * VAT_FRACTION);

/** Deterministic PRNG so repeated runs produce identical data. */
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(0x0a7e51);
const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
const between = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));

// ── Catalogue ───────────────────────────────────────────────────────────────
// pop     : baseline units sold per day across both branches
// vol     : 0 steady, 1 sporadic. Drives how bursty the demand series is.
// season  : which seasonal curve the line follows
type Season = "none" | "stable" | "fetes" | "ete" | "nouveau" | "cadeau";
type Row = {
  sku: string; name: string; cat: string; retail: number; cost: number;
  lead: number; pop: number; vol: number; season: Season;
};

const CATALOGUE: Row[] = [
  // Grands crus and classed growths: enormous revenue, tiny erratic volume.
  { sku: "BDX-001", name: "Château Margaux 2015",               cat: "Bordeaux", retail: 520, cost: 390, lead: 21, pop: 1.568, vol: 1.0, season: "fetes" },
  { sku: "BDX-002", name: "Château Lafite Rothschild 2016",     cat: "Bordeaux", retail: 680, cost: 510, lead: 21, pop: 0.763, vol: 1.0, season: "fetes" },
  { sku: "BDX-003", name: "Château Pichon Baron 2018",          cat: "Bordeaux", retail: 145, cost: 104, lead: 18, pop: 4.4, vol: 0.9, season: "fetes" },
  { sku: "BDX-004", name: "Saint-Émilion Grand Cru 2019",       cat: "Bordeaux", retail:  68, cost:  47, lead: 14, pop: 10.01,  vol: 0.6, season: "stable" },
  { sku: "BDX-005", name: "Pauillac 2017",                      cat: "Bordeaux", retail:  92, cost:  66, lead: 18, pop: 4.53, vol: 0.8, season: "fetes" },
  { sku: "BDX-006", name: "Haut-Médoc Cru Bourgeois 2019",      cat: "Bordeaux", retail:  32, cost:  21, lead: 12, pop: 0.532,  vol: 0.4, season: "stable" },
  { sku: "BDX-007", name: "Médoc 2020",                         cat: "Bordeaux", retail:  24, cost:  15, lead: 12, pop: 0.258,  vol: 0.3, season: "stable" },
  { sku: "BDX-008", name: "Graves Rouge 2020",                  cat: "Bordeaux", retail:  27, cost:  18, lead: 12, pop: 0.306,  vol: 0.4, season: "stable" },
  { sku: "BDX-009", name: "Sauternes 37,5cl 2017",              cat: "Bordeaux", retail:  42, cost:  29, lead: 16, pop: 2.454, vol: 0.9, season: "fetes" },

  // Burgundy: mid to high value, steadier than Bordeaux.
  { sku: "BGN-001", name: "Gevrey-Chambertin 2019",             cat: "Bourgogne", retail:  85, cost: 62, lead: 18, pop: 6.246, vol: 0.7, season: "fetes" },
  { sku: "BGN-002", name: "Chablis Premier Cru 2021",           cat: "Bourgogne", retail:  42, cost: 29, lead: 14, pop: 1.619,  vol: 0.4, season: "stable" },
  { sku: "BGN-003", name: "Pouilly-Fuissé 2021",                cat: "Bourgogne", retail:  28, cost: 19, lead: 14, pop: 0.348,  vol: 0.4, season: "none" },
  { sku: "BGN-004", name: "Mâcon-Villages 2022",                cat: "Bourgogne", retail:  14, cost:  9, lead: 10, pop: 0.212,  vol: 0.3, season: "stable" },
  { sku: "BGN-005", name: "Meursault 2020",                     cat: "Bourgogne", retail: 110, cost: 82, lead: 18, pop: 3.094, vol: 0.9, season: "fetes" },
  { sku: "BGN-006", name: "Beaujolais-Villages 2022",           cat: "Bourgogne", retail:  10, cost:  6, lead:  9, pop: 0.242,  vol: 0.3, season: "stable" },
  { sku: "BGN-007", name: "Beaujolais Nouveau",                 cat: "Bourgogne", retail:   8, cost:  5, lead:  7, pop: 0.461,  vol: 0.5, season: "nouveau" },

  // Champagne and sparkling: the sharpest December curve in the catalogue.
  { sku: "CHM-001", name: "Dom Pérignon 2013",                  cat: "Champagne", retail: 210, cost: 158, lead: 16, pop: 5.53, vol: 0.9, season: "fetes" },
  { sku: "CHM-002", name: "Veuve Clicquot Brut",                cat: "Champagne", retail:  48, cost:  34, lead: 12, pop: 4.33,  vol: 0.6, season: "fetes" },
  { sku: "CHM-003", name: "Moët & Chandon Impérial",            cat: "Champagne", retail:  42, cost:  30, lead: 12, pop: 3.712,  vol: 0.6, season: "fetes" },
  { sku: "CHM-004", name: "Champagne Brut Tradition",           cat: "Champagne", retail:  26, cost:  17, lead: 12, pop: 2.875,  vol: 0.5, season: "fetes" },
  { sku: "CHM-005", name: "Champagne Rosé Brut",                cat: "Champagne", retail:  34, cost:  23, lead: 12, pop: 0.724,  vol: 0.7, season: "fetes" },
  { sku: "CHM-006", name: "Crémant de Bourgogne",               cat: "Champagne", retail:  12, cost:   7, lead:  9, pop: 0.225,  vol: 0.4, season: "fetes" },

  // Rhône and south west.
  { sku: "RHN-001", name: "Châteauneuf-du-Pape 2019",           cat: "Rhône", retail: 55, cost: 39, lead: 16, pop: 4.409, vol: 0.6, season: "stable" },
  { sku: "RHN-002", name: "Gigondas 2020",                      cat: "Rhône", retail: 29, cost: 20, lead: 14, pop: 0.415,  vol: 0.5, season: "none" },
  { sku: "RHN-003", name: "Crozes-Hermitage 2021",              cat: "Rhône", retail: 23, cost: 15, lead: 14, pop: 0.244,  vol: 0.4, season: "stable" },
  { sku: "RHN-004", name: "Saint-Joseph 2020",                  cat: "Rhône", retail: 31, cost: 21, lead: 14, pop: 0.433,  vol: 0.5, season: "none" },
  { sku: "RHN-005", name: "Côtes du Rhône 2021",                cat: "Rhône", retail: 11, cost:  7, lead: 10, pop: 0.228,  vol: 0.2, season: "stable" },
  { sku: "SDO-001", name: "Cahors Malbec 2020",                 cat: "Sud-Ouest", retail: 13, cost:  8, lead: 11, pop: 0.225, vol: 0.4, season: "none" },
  { sku: "SDO-002", name: "Madiran 2019",                       cat: "Sud-Ouest", retail: 15, cost: 10, lead: 11, pop: 0.227, vol: 0.5, season: "none" },
  { sku: "SDO-003", name: "Bandol Rouge 2018",                  cat: "Sud-Ouest", retail: 38, cost: 27, lead: 15, pop: 2.419, vol: 0.8, season: "none" },
  { sku: "SDO-004", name: "Monbazillac 50cl 2019",              cat: "Sud-Ouest", retail: 18, cost: 12, lead: 13, pop: 0.264, vol: 0.9, season: "fetes" },

  // Loire, Alsace and whites.
  { sku: "BLC-001", name: "Sancerre 2022",                      cat: "Vins Blancs", retail: 22, cost: 15, lead: 12, pop: 0.214, vol: 0.4, season: "stable" },
  { sku: "BLC-002", name: "Pouilly-Fumé 2022",                  cat: "Vins Blancs", retail: 24, cost: 16, lead: 12, pop: 0.219, vol: 0.4, season: "ete" },
  { sku: "BLC-003", name: "Muscadet Sèvre-et-Maine 2022",       cat: "Vins Blancs", retail:  9, cost:  6, lead: 10, pop: 0.231, vol: 0.3, season: "stable" },
  { sku: "BLC-004", name: "Vouvray Demi-Sec 2021",              cat: "Vins Blancs", retail: 16, cost: 11, lead: 12, pop: 0.237, vol: 0.5, season: "stable" },
  { sku: "BLC-005", name: "Alsace Riesling 2021",               cat: "Vins Blancs", retail: 17, cost: 11, lead: 13, pop: 0.228, vol: 0.4, season: "stable" },
  { sku: "BLC-006", name: "Gewurztraminer 2021",                cat: "Vins Blancs", retail: 19, cost: 13, lead: 13, pop: 0.258, vol: 0.5, season: "none" },
  { sku: "BLC-007", name: "Picpoul de Pinet 2022",              cat: "Vins Blancs", retail: 11, cost:  7, lead: 10, pop: 0.203, vol: 0.4, season: "ete" },

  // Rosé: the summer curve, near dead in winter.
  { sku: "ROS-001", name: "Côtes de Provence Rosé 2023",        cat: "Rosés", retail: 13, cost:  8, lead: 10, pop: 0.197, vol: 0.5, season: "ete" },
  { sku: "ROS-002", name: "Tavel Rosé 2022",                    cat: "Rosés", retail: 16, cost: 11, lead: 12, pop: 0.206, vol: 0.6, season: "ete" },
  { sku: "ROS-003", name: "Bandol Rosé 2022",                   cat: "Rosés", retail: 27, cost: 19, lead: 13, pop: 0.267, vol: 0.7, season: "ete" },

  // Spirits: high value, mild December lift, steady baseline.
  { sku: "SPR-001", name: "Cognac Hennessy VS 70cl",            cat: "Spiritueux", retail:  38, cost: 27, lead: 14, pop: 0.975,  vol: 0.4, season: "fetes" },
  { sku: "SPR-002", name: "Cognac Rémy Martin XO 70cl",         cat: "Spiritueux", retail: 175, cost: 131, lead: 18, pop: 2.654, vol: 0.9, season: "fetes" },
  { sku: "SPR-003", name: "Armagnac 10 ans 70cl",               cat: "Spiritueux", retail:  45, cost:  32, lead: 16, pop: 1.413, vol: 0.7, season: "fetes" },
  { sku: "SPR-004", name: "Calvados Pays d'Auge 70cl",          cat: "Spiritueux", retail:  32, cost:  22, lead: 15, pop: 0.492, vol: 0.7, season: "none" },
  { sku: "SPR-005", name: "Pastis 51 1L",                       cat: "Spiritueux", retail:  18, cost:  12, lead: 10, pop: 0.203,  vol: 0.3, season: "stable" },
  { sku: "SPR-006", name: "Ricard 1L",                          cat: "Spiritueux", retail:  19, cost:  13, lead: 10, pop: 0.21,  vol: 0.3, season: "stable" },
  { sku: "SPR-007", name: "Gin Citadelle 70cl",                 cat: "Spiritueux", retail:  29, cost:  20, lead: 12, pop: 0.368,  vol: 0.4, season: "none" },
  { sku: "SPR-008", name: "Vodka Grey Goose 70cl",              cat: "Spiritueux", retail:  42, cost:  30, lead: 12, pop: 1.995, vol: 0.5, season: "fetes" },
  { sku: "SPR-009", name: "Whisky Glenfiddich 12 ans 70cl",     cat: "Spiritueux", retail:  39, cost:  28, lead: 14, pop: 1.322,  vol: 0.4, season: "fetes" },
  { sku: "SPR-010", name: "Rhum Agricole Martinique 70cl",      cat: "Spiritueux", retail:  34, cost:  24, lead: 16, pop: 0.595, vol: 0.5, season: "none" },
  { sku: "SPR-011", name: "Chartreuse Verte 70cl",              cat: "Spiritueux", retail:  58, cost:  43, lead: 20, pop: 3.617, vol: 1.0, season: "none" },
  { sku: "SPR-012", name: "Grand Marnier 70cl",                 cat: "Spiritueux", retail:  26, cost:  18, lead: 12, pop: 0.258, vol: 0.5, season: "fetes" },
  { sku: "SPR-013", name: "Porto Tawny 10 ans 75cl",            cat: "Spiritueux", retail:  27, cost:  18, lead: 15, pop: 0.27, vol: 0.6, season: "fetes" },
  { sku: "SPR-014", name: "Vermouth de Chambéry 1L",            cat: "Spiritueux", retail:  21, cost:  14, lead: 12, pop: 0.221, vol: 0.6, season: "ete" },

  // Everyday volume lines: the steady spine of the business.
  { sku: "VRC-001", name: "Vin de Table Rouge BIB 5L",          cat: "Vrac", retail: 16, cost: 10, lead: 8, pop: 0.208, vol: 0.2, season: "stable" },
  { sku: "VRC-002", name: "Vin de Table Blanc BIB 5L",          cat: "Vrac", retail: 15, cost:  9, lead: 8, pop: 0.207, vol: 0.2, season: "stable" },
  { sku: "VRC-003", name: "Vin de Pays d'Oc Rouge",             cat: "Vrac", retail:  7, cost:  4, lead: 8, pop: 0.306, vol: 0.2, season: "stable" },
  { sku: "VRC-004", name: "Vin de Pays d'Oc Blanc",             cat: "Vrac", retail:  7, cost:  4, lead: 8, pop: 0.299, vol: 0.2, season: "stable" },
  { sku: "VRC-005", name: "Cidre Brut Breton 75cl",             cat: "Vrac", retail:  6, cost:  3, lead: 9, pop: 0.345, vol: 0.4, season: "stable" },

  // Accessories: cheap, gift-driven, the long tail the C class is made of.
  { sku: "ACC-001", name: "Tire-bouchon Sommelier",             cat: "Accessoires", retail: 12, cost: 6, lead: 20, pop: 0.266,  vol: 0.6, season: "cadeau" },
  { sku: "ACC-002", name: "Verres INAO x6",                     cat: "Accessoires", retail: 18, cost: 10, lead: 20, pop: 0.273, vol: 0.7, season: "cadeau" },
  { sku: "ACC-003", name: "Carafe à Décanter",                  cat: "Accessoires", retail: 35, cost: 20, lead: 24, pop: 1.06, vol: 0.9, season: "cadeau" },
  { sku: "ACC-004", name: "Bouchon Hermétique x2",              cat: "Accessoires", retail:  7, cost: 3, lead: 20, pop: 0.308,  vol: 0.5, season: "stable" },
  { sku: "ACC-005", name: "Seau à Champagne",                   cat: "Accessoires", retail: 28, cost: 16, lead: 24, pop: 0.414, vol: 1.0, season: "cadeau" },
  { sku: "ACC-006", name: "Thermomètre à Vin",                  cat: "Accessoires", retail: 15, cost:  8, lead: 22, pop: 0.264, vol: 0.9, season: "cadeau" },
  { sku: "ACC-007", name: "Coffret Cadeau 3 Bouteilles",        cat: "Accessoires", retail:  9, cost:  4, lead: 18, pop: 0.323, vol: 0.8, season: "cadeau" },
  { sku: "ACC-008", name: "Étiquettes Millésime x50",           cat: "Accessoires", retail:  4, cost:  2, lead: 25, pop: 0.57, vol: 1.0, season: "none" },
];

/** Month-of-year trade multiplier for a French wine merchant. */
const MONTH_MULT = [0.70, 0.85, 0.95, 1.00, 1.10, 1.15, 1.10, 0.78, 1.05, 1.15, 1.35, 2.40];

/**
 * Per-line seasonal response, layered on top of the month multiplier.
 *
 * "stable" exists because the month multiplier lifts the whole shop in
 * December, which is true of champagne and fine wine and false of a five-litre
 * box of table wine: people drink that at the same rate all year. Without a
 * line type that cancels the curve, every item inherits the festive spike and
 * nothing in the catalogue is ever classified as stable demand, which makes
 * the X row of the matrix empty and misrepresents the business.
 */
function seasonFactor(season: Season, date: Date, monthMult: number): number {
  const m = date.getMonth();            // 0 = January
  switch (season) {
    case "stable":
      return Math.pow(monthMult, -0.8);
    case "fetes":                       // festive: gifts and celebration
      return m === 11 ? 3.0 : m === 10 ? 1.5 : m === 0 ? 0.55 : 0.80;
    case "ete":                         // terrace drinking
      return m >= 5 && m <= 7 ? 2.6 : m >= 3 && m <= 8 ? 1.3 : 0.30;
    case "nouveau":                     // third Thursday of November, then gone
      return m === 10 ? 7.0 : 0.05;
    case "cadeau":                      // gifting season only
      return m === 11 ? 2.6 : m === 10 ? 1.3 : 0.65;
    default:
      return 1.0;
  }
}

async function main() {
  console.log("\nSeeding Caves Dumont SAS (France, EUR)\n");

  // ── Anchor to the newest existing sale ────────────────────────────────────
  // The demo refresh shifts every organisation by one global offset taken from
  // the newest sale anywhere. Ending earlier than that would leave this org
  // permanently stale, and no later refresh could fix it.
  const [{ anchor }] = await prisma.$queryRawUnsafe<{ anchor: Date | null }[]>(
    `SELECT MAX("createdAt") AS anchor FROM sales`
  );
  const end = anchor ? new Date(anchor) : new Date();
  end.setHours(18, 0, 0, 0);
  const start = new Date(end);
  start.setDate(start.getDate() - HISTORY_DAYS);

  console.log(`  History window: ${start.toISOString().slice(0, 10)} to ${end.toISOString().slice(0, 10)}`);
  if (!anchor) console.log("  (no existing sales found, anchored to today)");

  // ── Organisation ──────────────────────────────────────────────────────────
  // ENTERPRISE so every AI page is reachable: the point of this tenant is to
  // show the analytics against a different demand shape.
  const org = await prisma.organization.upsert({
    where: { id: ORG_ID },
    update: { isActive: true, plan: OrgPlan.ENTERPRISE },
    create: {
      id: ORG_ID,
      name: "Caves Dumont SAS",
      slug: "caves-dumont",
      industry: "Wine & Spirits Merchant",
      phone: "+33 5 56 44 12 90",
      email: "contact@cavesdumont.fr",
      address: "18 Quai des Chartrons, 33000 Bordeaux, France",
      website: "https://cavesdumont.fr",
      taxId: "FR 42 814 229 571",
      country: "FR",
      currency: "EUR",
      timezone: "Europe/Paris",
      vatRate: VAT_RATE,
      plan: OrgPlan.ENTERPRISE,
      isActive: true,
    },
  });

  const branches = [
    { id: "caves-b1", name: "Bordeaux Chartrons", address: "18 Quai des Chartrons, 33000 Bordeaux", phone: "+33 5 56 44 12 90" },
    { id: "caves-b2", name: "Lyon Part-Dieu",     address: "44 Rue Garibaldi, 69003 Lyon",          phone: "+33 4 72 61 08 33" },
  ];
  for (const b of branches) {
    await prisma.branch.upsert({
      where: { id: b.id },
      update: {},
      create: { ...b, organizationId: org.id, isActive: true },
    });
  }
  const [B1, B2] = branches.map(b => b.id);

  // ── People ────────────────────────────────────────────────────────────────
  // This organisation is deliberately NOT read-only. isDemo is keyed to
  // demo@suppliq.com alone, so every account below can sell, receive stock and
  // record expenses, which is the whole point: the owner operates it as a real
  // business and watches the AI respond.
  //
  // That is exactly why no password appears in this file. The repository is
  // public, so a committed password would hand write access to the tenant to
  // anyone who read it. Passwords are generated here and written to a
  // gitignored file that stays on the machine that ran the seed.
  //
  // The file is also read back on re-run, so passwords survive reseeding. User
  // records are upserted without touching passwordHash, so an existing account
  // keeps whatever it already had regardless.
  const roster = [
    { id: "caves-u-dir",  name: "Antoine Dumont",   email: "antoine.dumont@cavesdumont.fr",   role: Role.ADMIN,   branchId: B1, note: "Owner. Full access, every branch." },
    { id: "caves-u-mgr1", name: "Camille Rousseau", email: "camille.rousseau@cavesdumont.fr", role: Role.MANAGER, branchId: B1, note: "Manager, Bordeaux Chartrons." },
    { id: "caves-u-mgr2", name: "Julien Mercier",   email: "julien.mercier@cavesdumont.fr",   role: Role.MANAGER, branchId: B2, note: "Manager, Lyon Part-Dieu." },
    { id: "caves-u-cs1",  name: "Élodie Bernard",   email: "elodie.bernard@cavesdumont.fr",   role: Role.CASHIER, branchId: B1, note: "Till, Bordeaux." },
    { id: "caves-u-cs2",  name: "Mathieu Garnier",  email: "mathieu.garnier@cavesdumont.fr",  role: Role.CASHIER, branchId: B1, note: "Till, Bordeaux." },
    { id: "caves-u-cs3",  name: "Léa Fontaine",     email: "lea.fontaine@cavesdumont.fr",     role: Role.CASHIER, branchId: B2, note: "Till, Lyon." },
    { id: "caves-u-cs4",  name: "Hugo Lefèvre",     email: "hugo.lefevre@cavesdumont.fr",     role: Role.CASHIER, branchId: B2, note: "Till, Lyon." },
  ];

  const credsPath = path.resolve(process.cwd(), "caves-dumont-credentials.local.txt");
  const existingCreds: Record<string, string> = {};
  if (fs.existsSync(credsPath)) {
    for (const line of fs.readFileSync(credsPath, "utf8").split("\n")) {
      const m = line.match(/^\s*([^\s|]+@[^\s|]+)\s*\|\s*(\S+)/);
      if (m) existingCreds[m[1]] = m[2];
    }
  }

  // Avoid characters that are ambiguous when read off a screen and typed.
  const makePassword = () =>
    Array.from(crypto.randomBytes(18))
      .map(b => "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 56])
      .join("");

  // CAVES_PASSWORD lets the operator choose one password across all seven
  // accounts. Eighteen random characters are fine for a password you paste
  // once and unusable for one you type repeatedly while switching between an
  // admin, a manager and a till to check what each role can see. Nothing is
  // published either way, which is the property that actually matters here.
  const chosen = process.env.CAVES_PASSWORD?.trim();
  const staff = roster.map(r => ({ ...r, pw: chosen || existingCreds[r.email] || makePassword() }));
  for (const u of staff) {
    // A chosen password is applied to accounts that already exist too.
    // Otherwise setting CAVES_PASSWORD would appear to work and silently
    // leave the old hash in place on every reseed.
    const update = chosen ? { passwordHash: await hash(u.pw) } : {};
    await prisma.user.upsert({
      where: { email: u.email },
      update,
      create: {
        id: u.id, name: u.name, email: u.email, passwordHash: await hash(u.pw),
        role: u.role, organizationId: org.id, branchId: u.branchId, isActive: true,
      },
    });
  }
  // Written after the accounts exist, so the file never describes a login that
  // was not created. Values are deliberately not echoed to the console: the
  // terminal scrolls into logs and screen shares, the file does not.
  const header = [
    "Caves Dumont SAS - Suppliq logins",
    "",
    "Generated by prisma/seed-caves.ts. This file is gitignored and is the only",
    "record of these passwords: nothing is stored in the repository and the",
    "hashes in the database cannot be reversed. Keep it, or you will have to",
    "reset the accounts from the admin screen. Set CAVES_PASSWORD to choose",
    "one password for every account instead, including existing ones.",
    "reset the accounts from the admin screen.",
    "",
    "This organisation is NOT the read-only demo. These accounts can sell,",
    "receive stock, and record expenses against live data.",
    "",
    `Seeded: ${new Date().toISOString()}`,
    target ? "Target: remote database" : "Target: local database",
    "",
    "email | password | role | notes",
    "------------------------------------------------------------------",
  ];
  const body = staff.map(u => `${u.email} | ${u.pw} | ${u.role} | ${u.note}`);
  fs.writeFileSync(credsPath, header.concat(body).join("\n") + "\n", { encoding: "utf8", mode: 0o600 });
  console.log(`  ${staff.length} accounts. Credentials written to:\n    ${credsPath}`);

  const tillB1 = ["caves-u-cs1", "caves-u-cs2", "caves-u-mgr1"];
  const tillB2 = ["caves-u-cs3", "caves-u-cs4", "caves-u-mgr2"];

  // ── Categories ────────────────────────────────────────────────────────────
  const catNames = [...new Set(CATALOGUE.map(r => r.cat))];
  const catIds: Record<string, string> = {};
  for (const name of catNames) {
    const c = await prisma.category.upsert({
      where: { name_organizationId: { name, organizationId: org.id } },
      update: {},
      create: { name, organizationId: org.id },
    });
    catIds[name] = c.id;
  }

  // ── Suppliers ─────────────────────────────────────────────────────────────
  const suppliers = [
    { id: "caves-sup-1", name: "Négoce Bordelais SA",        phone: "+33 5 57 88 21 40", email: "commandes@negoce-bordelais.fr", address: "12 Cours du Médoc, 33300 Bordeaux",        notes: "Grands crus et bordeaux classés. Allocation annuelle, paiement 45 jours.", cats: ["Bordeaux"] },
    { id: "caves-sup-2", name: "Maison Burgondie",           phone: "+33 3 80 24 55 12", email: "ventes@maison-burgondie.fr",    address: "7 Rue Monge, 21200 Beaune",                 notes: "Bourgogne et Beaujolais. Livraison hebdomadaire.",                        cats: ["Bourgogne"] },
    { id: "caves-sup-3", name: "Champagne Diffusion SARL",   phone: "+33 3 26 51 09 77", email: "contact@champagne-diffusion.fr", address: "22 Avenue de Champagne, 51200 Épernay",     notes: "Champagnes de maison et crémants. Tension forte en décembre.",            cats: ["Champagne"] },
    { id: "caves-sup-4", name: "Rhône & Sud Distribution",   phone: "+33 4 90 83 17 55", email: "orders@rhonesud.fr",            address: "5 Route d'Orange, 84230 Châteauneuf-du-Pape", notes: "Rhône, Provence, Sud-Ouest, rosés.",                                     cats: ["Rhône", "Sud-Ouest", "Rosés", "Vrac"] },
    { id: "caves-sup-5", name: "Spiritueux de France SAS",   phone: "+33 1 44 76 30 18", email: "pro@spiritueuxdefrance.fr",     address: "90 Rue de Rivoli, 75004 Paris",             notes: "Cognacs, whiskies, gins et accessoires. Délais longs sur le matériel.",   cats: ["Spiritueux", "Vins Blancs", "Accessoires"] },
  ];
  for (const s of suppliers) {
    const { cats, ...data } = s;
    await prisma.supplier.upsert({ where: { id: s.id }, update: {}, create: { ...data, organizationId: org.id } });
  }
  const supplierFor = (cat: string) => suppliers.find(s => s.cats.includes(cat))?.id ?? suppliers[4].id;

  // ── Items and opening stock ───────────────────────────────────────────────
  const itemIds: Record<string, string> = {};
  const itemRow: Record<string, Row> = {};
  for (const r of CATALOGUE) {
    itemRow[r.sku] = r;
    // Reorder point from the same logic the AI service uses, so the seeded
    // value is plausible before the first forecast run rewrites it.
    const reorderPoint = Math.max(3, Math.ceil(r.pop * r.lead * 1.5));
    const item = await prisma.item.upsert({
      where: { sku_organizationId: { sku: r.sku, organizationId: org.id } },
      update: {},
      create: {
        sku: r.sku,
        name: r.name,
        categoryId: catIds[r.cat],
        unit: r.cat === "Accessoires" ? "pcs" : "btl",
        retailPrice: r.retail,
        wholesalePrice: money(r.retail * 0.82),
        specialPrice: money(r.retail * 0.75),
        costPrice: r.cost,
        leadTimeDays: r.lead,
        reorderPoint,
        supplierId: supplierFor(r.cat),
        organizationId: org.id,
        isActive: true,
      },
    });
    itemIds[r.sku] = item.id;

    // Roughly 7 weeks of cover, with a deliberate slice left short so the
    // reorder and low-stock pages have something real to report.
    for (const [bid, share] of [[B1, 0.6], [B2, 0.4]] as const) {
      const cover = rnd() < 0.18 ? 0.35 : 1.0;
      const qty = Math.max(0, Math.round(r.pop * share * 49 * cover));
      await prisma.branchStock.upsert({
        where: { itemId_branchId: { itemId: item.id, branchId: bid } },
        update: {},
        create: {
          itemId: item.id,
          branchId: bid,
          stockQty: qty,
          lowStockThreshold: Math.max(3, Math.ceil(reorderPoint * share * 0.5)),
        },
      });
    }
  }
  console.log(`  ${CATALOGUE.length} items across ${catNames.length} categories`);

  // ── Customers: trade accounts buy on credit, walk-ins pay ─────────────────
  const customers = [
    { id: "caves-c-01", name: "Restaurant Le Chapon Fin",  phone: "+33 5 56 79 10 10", branchId: B1, trade: true },
    { id: "caves-c-02", name: "Hôtel Mercure Bordeaux",    phone: "+33 5 56 56 43 43", branchId: B1, trade: true },
    { id: "caves-c-03", name: "Bistrot des Quinconces",    phone: "+33 5 56 44 71 02", branchId: B1, trade: true },
    { id: "caves-c-04", name: "Brasserie Georges Lyon",    phone: "+33 4 72 56 54 54", branchId: B2, trade: true },
    { id: "caves-c-05", name: "Le Bouchon Lyonnais",       phone: "+33 4 78 37 22 11", branchId: B2, trade: true },
    { id: "caves-c-06", name: "Traiteur Maison Pellet",    phone: "+33 4 78 42 09 36", branchId: B2, trade: true },
    { id: "caves-c-07", name: "Cave Associée Mérignac",    phone: "+33 5 56 97 33 48", branchId: B1, trade: true },
    { id: "caves-c-08", name: "Comité d'Entreprise Dassault", phone: "+33 5 57 92 44 00", branchId: B1, trade: true },
    { id: "caves-c-09", name: "Sophie Lambert",            phone: "+33 6 12 44 90 21", branchId: B1, trade: false },
    { id: "caves-c-10", name: "Pierre Vasseur",            phone: "+33 6 77 05 18 63", branchId: B2, trade: false },
    { id: "caves-c-11", name: "Nathalie Perrin",           phone: "+33 6 23 81 47 09", branchId: B2, trade: false },
    { id: "caves-c-12", name: "Olivier Caron",             phone: "+33 6 48 33 72 15", branchId: B1, trade: false },
  ];
  for (const c of customers) {
    const { trade, ...data } = c;
    await prisma.customer.upsert({
      where: { id: c.id },
      update: {},
      create: { ...data, creditBalance: 0, organizationId: org.id },
    });
  }
  const tradeB1 = customers.filter(c => c.trade && c.branchId === B1).map(c => c.id);
  const tradeB2 = customers.filter(c => c.trade && c.branchId === B2).map(c => c.id);

  // ── Sales ─────────────────────────────────────────────────────────────────
  const existing = await prisma.sale.count({ where: { organizationId: org.id } });
  if (existing > 50) {
    console.log(`  ${existing} sales already present, skipping sales generation`);
    await summarise(org.id);
    return;
  }

  type SaleRow = {
    id: string; receiptNumber: string; saleType: SaleType; paymentStatus: PaymentStatus;
    discountAmount: number; taxAmount: number; totalAmount: number; isVoid: boolean;
    customerId: string | null; employeeId: string; branchId: string;
    organizationId: string; createdAt: Date;
  };
  const sales: SaleRow[] = [];
  const lines: { id: string; saleId: string; itemId: string; quantity: number; unitPrice: number; subtotal: number }[] = [];
  const logs: { id: string; itemId: string; branchId: string; organizationId: string; quantity: number; reason: StockMovementReason; referenceId: string; recordedById: string; createdAt: Date }[] = [];

  const perDay: Record<string, number> = {};
  // Fractional demand carried between days. A line selling 0.3 units a day
  // rounds to zero every single day and would never sell at all, which is how
  // the slower steady lines silently vanished from the data. Accumulating the
  // remainder makes them sell one unit every few days, which is what actually
  // happens in a shop.
  const carry: Record<string, number> = {};
  let seq = 0;

  for (let d = 0; d <= HISTORY_DAYS; d++) {
    const day = new Date(start);
    day.setDate(day.getDate() + d);
    const dow = day.getDay();
    if (dow === 0) continue;                               // closed Sundays
    const monthMult = MONTH_MULT[day.getMonth()];
    const dowMult = dow === 1 ? 0.55 : dow === 6 ? 1.55 : dow === 5 ? 1.30 : 1.0;

    // Effective demand weight per line for this day. Steady lines are excluded
    // and sold through the routine basket below instead: drawn randomly, their
    // weekly totals carry enough sampling noise on their own to exceed the
    // stable threshold, so no item could ever classify as X no matter how flat
    // its underlying demand was.
    const weights = CATALOGUE.map(r => {
      if (r.season === "stable") return 0;
      // Sporadic lines take part on roughly a third of days, at triple weight.
      // Expected volume is unchanged; what changes is that it arrives in
      // clumps rather than evenly, which is the whole point of the Z class.
      if (r.vol >= 0.85) return rnd() < 0.3 ? r.pop * 3.33 * seasonFactor(r.season, day, monthMult) : 0;
      return r.pop * seasonFactor(r.season, day, monthMult);
    });
    const totalWeight = weights.reduce((a, b) => a + b, 0);

    for (const [branchId, share, tills, trade] of [
      [B1, 0.58, tillB1, tradeB1] as const,
      [B2, 0.42, tillB2, tradeB2] as const,
    ]) {
      // ── Routine trade ────────────────────────────────────────────────
      // A shop sells roughly the same number of five-litre boxes and bottles
      // of everyday red every week of the year. Reproducing that as a standing
      // daily basket, rather than as random draws, is what lets those lines
      // show up as genuinely stable demand.
      const steady = CATALOGUE.filter(r => r.season === "stable");
      for (let half = 0; half < 2; half++) {
        const slice = steady.filter((_, i) => i % 2 === half);
        const basketR: { sku: string; qty: number }[] = [];
        for (const row of slice) {
          const key = `${row.sku}:${branchId}`;
          carry[key] = (carry[key] ?? 0) + row.pop * share * 0.5 * (0.90 + 0.20 * rnd());
          const qty = Math.floor(carry[key]);
          if (qty >= 1) {
            carry[key] -= qty;
            basketR.push({ sku: row.sku, qty });
          }
        }
        if (!basketR.length) continue;

        const saleId = `caves-s-${String(++seq).padStart(6, "0")}`;
        const keyR = day.toISOString().slice(0, 10).replace(/-/g, "");
        perDay[keyR] = (perDay[keyR] ?? 0) + 1;
        const createdAtR = new Date(day);
        createdAtR.setHours(half === 0 ? between(9, 12) : between(15, 19), between(0, 59), between(0, 59), 0);

        let subR = 0;
        for (const b of basketR) {
          const row = itemRow[b.sku];
          const lineTotal = money(row.retail * b.qty);
          subR += lineTotal;
          lines.push({ id: `caves-l-${lines.length + 1}`, saleId, itemId: itemIds[b.sku], quantity: b.qty, unitPrice: row.retail, subtotal: lineTotal });
          logs.push({ id: `caves-sl-${logs.length + 1}`, itemId: itemIds[b.sku], branchId, organizationId: org.id, quantity: -b.qty, reason: StockMovementReason.SALE, referenceId: saleId, recordedById: pick(tills), createdAt: createdAtR });
        }
        const totalR = money(subR);
        sales.push({
          id: saleId,
          receiptNumber: `RCP-${keyR}-${String(perDay[keyR]).padStart(4, "0")}`,
          saleType: SaleType.RETAIL,
          paymentStatus: PaymentStatus.PAID,
          discountAmount: 0,
          taxAmount: vatOf(totalR),
          totalAmount: totalR,
          isVoid: false,
          customerId: null,
          employeeId: pick(tills),
          branchId,
          organizationId: org.id,
          createdAt: createdAtR,
        });
      }

      const txCount = Math.max(1, Math.round((5.5 * monthMult * dowMult * share) + (rnd() * 2 - 1)));

      for (let t = 0; t < txCount; t++) {
        const isTrade = rnd() < 0.26;
        const saleType = isTrade ? SaleType.WHOLESALE : SaleType.RETAIL;
        const customerId = isTrade ? pick(trade) : rnd() < 0.18 ? pick(customers.filter(c => !c.trade).map(c => c.id)) : null;
        const lineCount = isTrade ? between(2, 5) : between(1, 3);

        const chosen = new Set<string>();
        const basket: { sku: string; qty: number }[] = [];
        for (let l = 0; l < lineCount; l++) {
          // Weighted draw, so seasonal lines dominate their own season.
          let roll = rnd() * totalWeight;
          let idx = 0;
          while (idx < CATALOGUE.length - 1 && (roll -= weights[idx]) > 0) idx++;
          const row = CATALOGUE[idx];
          if (chosen.has(row.sku)) continue;
          chosen.add(row.sku);

          // Sporadic lines move in ones; everyday lines move in quantity, and
          // trade customers buy by the case.
          // Quantity by price band. Trade buys fine wine by the half-case and
        // everyday wine by the case; walk-ins buy a bottle or two of the good
        // stuff and several of the cheap.
        const base = isTrade
          ? (row.retail > 150 ? between(1, 3) : row.retail > 60 ? between(2, 6) : between(6, 18))
          : (row.retail > 150 ? 1 : row.retail > 60 ? between(1, 2) : between(1, 4));
          const qty = Math.max(1, Math.round(base * (1 - row.vol * 0.35 * rnd())));
          basket.push({ sku: row.sku, qty });
        }
        if (!basket.length) continue;

        const saleId = `caves-s-${String(++seq).padStart(6, "0")}`;
        const key = day.toISOString().slice(0, 10).replace(/-/g, "");
        perDay[key] = (perDay[key] ?? 0) + 1;
        const receiptNumber = `RCP-${key}-${String(perDay[key]).padStart(4, "0")}`;

        const createdAt = new Date(day);
        createdAt.setHours(between(9, 19), between(0, 59), between(0, 59), 0);

        let subtotal = 0;
        for (const b of basket) {
          const row = itemRow[b.sku];
          const unitPrice = isTrade ? money(row.retail * 0.82) : row.retail;
          const lineTotal = money(unitPrice * b.qty);
          subtotal += lineTotal;
          lines.push({
            id: `caves-l-${lines.length + 1}`,
            saleId,
            itemId: itemIds[b.sku],
            quantity: b.qty,
            unitPrice,
            subtotal: lineTotal,
          });
          logs.push({
            id: `caves-sl-${logs.length + 1}`,
            itemId: itemIds[b.sku],
            branchId,
            organizationId: org.id,
            quantity: -b.qty,
            reason: StockMovementReason.SALE,
            referenceId: saleId,
            recordedById: pick(tills),
            createdAt,
          });
        }

        // Discounts only on trade orders, and never more than the basket:
        // a flat discount above subtotal would produce negative revenue.
        const discount = isTrade && rnd() < 0.3 ? Math.min(money(subtotal * 0.05), subtotal) : 0;
        const total = money(Math.max(0, subtotal - discount));

        sales.push({
          id: saleId,
          receiptNumber,
          saleType,
          paymentStatus: isTrade && rnd() < 0.55 ? PaymentStatus.CREDIT : PaymentStatus.PAID,
          discountAmount: discount,
          taxAmount: vatOf(total),
          totalAmount: total,
          isVoid: false,
          customerId,
          employeeId: pick(tills),
          branchId,
          organizationId: org.id,
          createdAt,
        });
      }
    }
  }

  console.log(`  Generating ${sales.length} sales, ${lines.length} lines...`);
  const chunk = <T,>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
  for (const c of chunk(sales, 500)) await prisma.sale.createMany({ data: c, skipDuplicates: true });
  for (const c of chunk(lines, 1000)) await prisma.saleItem.createMany({ data: c, skipDuplicates: true });
  for (const c of chunk(logs, 1000)) await prisma.stockLog.createMany({ data: c, skipDuplicates: true });

  // Outstanding credit for trade accounts, matching their unpaid sales.
  const credit = await prisma.sale.groupBy({
    by: ["customerId"],
    where: { organizationId: org.id, paymentStatus: PaymentStatus.CREDIT, customerId: { not: null } },
    _sum: { totalAmount: true },
  });
  for (const row of credit) {
    if (!row.customerId) continue;
    // Most trade credit gets settled; what remains is the live exposure.
    const outstanding = money(Number(row._sum.totalAmount ?? 0) * 0.22);
    await prisma.customer.update({ where: { id: row.customerId }, data: { creditBalance: outstanding } });
  }

  // ── Operating expenses ────────────────────────────────────────────────────
  const expenseRows: { id: string; description: string; amount: number; category: ExpenseCategory; date: Date; organizationId: string; branchId: string; recordedById: string }[] = [];
  let eseq = 0;
  for (let m = 0; m <= Math.ceil(HISTORY_DAYS / 30); m++) {
    const when = new Date(start);
    when.setDate(when.getDate() + m * 30);
    if (when > end) break;
    for (const [branchId, label, rent, sal] of [
      [B1, "Bordeaux", 4200, 11800] as const,
      [B2, "Lyon", 3600, 9400] as const,
    ]) {
      const recordedById = branchId === B1 ? "caves-u-mgr1" : "caves-u-mgr2";
      expenseRows.push(
        { id: `caves-e-${++eseq}`, description: `Loyer boutique ${label}`,        amount: rent,                      category: ExpenseCategory.RENT,        date: when, organizationId: org.id, branchId, recordedById },
        { id: `caves-e-${++eseq}`, description: `Salaires équipe ${label}`,       amount: sal,                       category: ExpenseCategory.SALARIES,    date: when, organizationId: org.id, branchId, recordedById },
        { id: `caves-e-${++eseq}`, description: `Électricité et cave climatisée`, amount: money(620 + rnd() * 240),  category: ExpenseCategory.UTILITIES,   date: when, organizationId: org.id, branchId, recordedById },
        { id: `caves-e-${++eseq}`, description: `Transport et livraisons`,        amount: money(840 + rnd() * 380),  category: ExpenseCategory.TRANSPORT,   date: when, organizationId: org.id, branchId, recordedById },
        { id: `caves-e-${++eseq}`, description: `Entretien matériel de cave`,     amount: money(260 + rnd() * 180),  category: ExpenseCategory.MAINTENANCE, date: when, organizationId: org.id, branchId, recordedById },
      );
    }
  }
  // One deliberate outlier: a December marketing push, large enough for the
  // expense anomaly detector to flag it against the preceding run rate.
  const dec = new Date(end);
  dec.setDate(dec.getDate() - 20);
  expenseRows.push({
    id: `caves-e-${++eseq}`,
    description: "Campagne fêtes de fin d'année et dégustations",
    amount: 9800,
    category: ExpenseCategory.MARKETING,
    date: dec,
    organizationId: org.id,
    branchId: B1,
    recordedById: "caves-u-mgr1",
  });
  await prisma.expense.createMany({ data: expenseRows, skipDuplicates: true });

  // One shrinkage event, so the anomaly page has a non-sale stock loss to find.
  const shrinkDay = new Date(end);
  shrinkDay.setDate(shrinkDay.getDate() - 9);
  await prisma.stockLog.createMany({
    data: [
      { id: "caves-adj-1", itemId: itemIds["CHM-002"], branchId: B2, organizationId: org.id, quantity: -11, reason: StockMovementReason.MANUAL_ADJUSTMENT, referenceId: null, recordedById: "caves-u-mgr2", createdAt: shrinkDay },
      { id: "caves-adj-2", itemId: itemIds["SPR-002"], branchId: B2, organizationId: org.id, quantity: -2,  reason: StockMovementReason.MANUAL_ADJUSTMENT, referenceId: null, recordedById: "caves-u-mgr2", createdAt: shrinkDay },
    ],
    skipDuplicates: true,
  });

  await summarise(org.id);
}

async function summarise(organizationId: string) {
  const [sales, items, customers, expenses] = await Promise.all([
    prisma.sale.count({ where: { organizationId } }),
    prisma.item.count({ where: { organizationId } }),
    prisma.customer.count({ where: { organizationId } }),
    prisma.expense.count({ where: { organizationId } }),
  ]);
  const revenue = await prisma.sale.aggregate({
    where: { organizationId, isVoid: false },
    _sum: { totalAmount: true },
    _min: { createdAt: true },
    _max: { createdAt: true },
  });
  console.log(`
  Caves Dumont SAS seeded
    ${items} items · ${customers} customers · ${sales} sales · ${expenses} expenses
    revenue  EUR ${Number(revenue._sum.totalAmount ?? 0).toLocaleString("fr-FR")}
    window   ${revenue._min.createdAt?.toISOString().slice(0, 10)} to ${revenue._max.createdAt?.toISOString().slice(0, 10)}

  Logins are in caves-dumont-credentials.local.txt (gitignored).
`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
