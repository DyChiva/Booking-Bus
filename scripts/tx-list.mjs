#!/usr/bin/env node
/**
 * Lists PayWay transactions for the configured sandbox merchant.
 *
 *   npm run tx:list                      # last 3 days (PayWay's max range)
 *   npm run tx:list -- 2026-12-07        # one day
 *   npm run tx:list -- 2026-12-05 2026-12-07
 *
 * Uses the Transaction List API (transaction-list-2), which is limited to a
 * 3-day window per request (today included).
 */
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

function loadEnv() {
  try {
    const envPath = fileURLToPath(new URL("../.env", import.meta.url));
    for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      const value = m[2].replace(/^["']|["']$/g, "");
      if (process.env[m[1]] === undefined) process.env[m[1]] = value;
    }
  } catch {
    /* ignore: rely on real environment */
  }
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function reqTimeNow() {
  const d = new Date();
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`
  );
}

function ymd(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

loadEnv();

const merchantId = process.env.ABA_PAYWAY_MERCHANT_ID;
const apiKey = process.env.ABA_PAYWAY_API_KEY;
const baseUrl = (
  process.env.ABA_PAYWAY_BASE_URL || "https://checkout-sandbox.payway.com.kh"
).replace(/\/+$/, "");

if (!merchantId || !apiKey) {
  console.error(
    "Missing ABA_PAYWAY_MERCHANT_ID / ABA_PAYWAY_API_KEY. Add them to .env."
  );
  process.exit(1);
}

const args = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const today = new Date();
const defaultFrom = new Date(today);
defaultFrom.setDate(defaultFrom.getDate() - 2); // today + 2 previous days

const fromDate = args[0] ?? ymd(defaultFrom);
const toDate = args[1] ?? ymd(today);
const from = `${fromDate} 00:00:00`;
const to = `${toDate} 23:59:59`;

const reqTime = reqTimeNow();
const hash = crypto
  .createHmac("sha512", apiKey)
  .update(`${reqTime}${merchantId}${from}${to}`, "utf8")
  .digest("base64");

const res = await fetch(`${baseUrl}/api/payment-gateway/v1/payments/transaction-list-2`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    req_time: reqTime,
    merchant_id: merchantId,
    from_date: from,
    to_date: to,
    hash,
  }),
});

const json = await res.json().catch(() => null);
if (!res.ok || !json) {
  console.error(`PayWay returned HTTP ${res.status}`);
  console.error(JSON.stringify(json, null, 2));
  process.exit(1);
}

const rows = Array.isArray(json.data) ? json.data : [];
console.log(
  `Merchant ${merchantId} · ${from} → ${to} · ${rows.length} transaction(s)\n`
);
if (rows.length === 0) {
  console.log("No transactions in this date range.");
} else {
  const header = ["tran_id", "status", "amount", "currency", "type", "apv", "date"];
  const table = rows.map((r) => [
    r.transaction_id,
    r.payment_status,
    Number(r.total_amount ?? r.original_amount ?? 0).toFixed(2),
    r.original_currency ?? r.payment_currency ?? "",
    r.payment_type ?? "",
    r.apv ?? "",
    r.transaction_date ?? "",
  ]);
  const widths = header.map((h, i) =>
    Math.max(h.length, ...table.map((row) => String(row[i]).length))
  );
  const line = (row) =>
    row.map((c, i) => String(c).padEnd(widths[i])).join("  ");
  console.log(line(header));
  console.log(widths.map((w) => "-".repeat(w)).join("  "));
  for (const row of table) console.log(line(row));
}

if (json.status && json.status.code !== "00") {
  console.error(`\nPayWay status: ${json.status.code} ${json.status.message ?? ""}`);
  process.exit(1);
}
