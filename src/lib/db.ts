import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { seed } from "./seed";
import type { Booking, PassengerInfo, SeatInfo, Trip, User } from "./types";

const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(process.cwd(), "data", "bookingbus.db");

const SEED_VERSION = 6;

type BetterDatabase = InstanceType<typeof Database>;

interface ColumnDef {
  name: string;
  type: string;
}

function ensureColumns(db: BetterDatabase, table: string, columns: ColumnDef[]) {
  const existing = new Set(
    (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map(
      (r) => r.name
    )
  );
  for (const column of columns) {
    if (!existing.has(column.name)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column.name} ${column.type}`);
    }
  }
}

function migrateSchema(db: BetterDatabase) {
  ensureColumns(db, "bookings", [
    { name: "payment_status", type: "TEXT NOT NULL DEFAULT 'PENDING'" },
    { name: "payment_reference", type: "TEXT" },
    { name: "payment_expires_at", type: "INTEGER" },
    { name: "payer_account", type: "TEXT" },
    { name: "passengers", type: "TEXT" },
  ]);
  ensureColumns(db, "cities", [{ name: "country", type: "TEXT NOT NULL DEFAULT 'Cambodia'" }]);
  ensureColumns(db, "users", [
    { name: "avatar_url", type: "TEXT" },
    { name: "provider", type: "TEXT NOT NULL DEFAULT 'manual'" },
    { name: "provider_id", type: "TEXT" },
  ]);
}

function initDatabase(db: BetterDatabase) {
  db.exec(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS cities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      state TEXT
    );

    CREATE TABLE IF NOT EXISTS operators (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      rating REAL NOT NULL DEFAULT 4.5,
      reviews INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS trips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      operator_id INTEGER NOT NULL,
      from_city TEXT NOT NULL,
      to_city TEXT NOT NULL,
      depart_time TEXT NOT NULL,
      arrive_time TEXT NOT NULL,
      duration_min INTEGER NOT NULL,
      price REAL NOT NULL,
      bus_type TEXT NOT NULL,
      total_seats INTEGER NOT NULL,
      is_ac INTEGER NOT NULL DEFAULT 1,
      amenities TEXT NOT NULL DEFAULT '[]',
      boarding_points TEXT NOT NULL DEFAULT '[]',
      dropping_points TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      password_hash TEXT NOT NULL,
      avatar_url TEXT,
      provider TEXT NOT NULL DEFAULT 'manual',
      provider_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      user_id INTEGER,
      trip_id INTEGER NOT NULL,
      travel_date TEXT NOT NULL,
      passenger_name TEXT NOT NULL,
      passenger_email TEXT NOT NULL,
      passenger_phone TEXT NOT NULL,
      passenger_age INTEGER,
      passenger_gender TEXT,
      passenger_id_number TEXT,
      boarding_point TEXT NOT NULL,
      dropping_point TEXT NOT NULL,
      seats TEXT NOT NULL DEFAULT '[]',
      seat_count INTEGER NOT NULL,
      base_fare REAL NOT NULL,
      taxes REAL NOT NULL,
      total REAL NOT NULL,
      payment_method TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      payment_status TEXT NOT NULL DEFAULT 'PENDING',
      payment_reference TEXT,
      payment_expires_at INTEGER,
      payer_account TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id TEXT NOT NULL,
      provider TEXT NOT NULL,
      reference TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING',
      demo INTEGER NOT NULL DEFAULT 0,
      request TEXT,
      response TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS booked_seats (
      trip_id INTEGER NOT NULL,
      travel_date TEXT NOT NULL,
      seat_number INTEGER NOT NULL,
      booking_id TEXT,
      PRIMARY KEY (trip_id, travel_date, seat_number)
    );

    CREATE TABLE IF NOT EXISTS trip_dates (
      trip_id INTEGER NOT NULL,
      travel_date TEXT NOT NULL,
      PRIMARY KEY (trip_id, travel_date)
    );
  `);

  migrateSchema(db);
}

function isSeeded(db: BetterDatabase): boolean {
  const row = db.prepare("SELECT COUNT(*) AS count FROM trips").get() as {
    count: number;
  };
  return row.count > 0;
}

function wipe(db: BetterDatabase): void {
  db.exec(`
    DELETE FROM payments;
    DELETE FROM booked_seats;
    DELETE FROM bookings;
    DELETE FROM trips;
    DELETE FROM operators;
    DELETE FROM cities;
  `);
}

declare global {
  var bookingBusDb: BetterDatabase | undefined;
}

function createDb(): BetterDatabase {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  initDatabase(db);
  db.pragma("journal_mode = WAL");
  return db;
}

export function getDb(): BetterDatabase {
  if (!global.bookingBusDb) {
    global.bookingBusDb = createDb();
  }
  return global.bookingBusDb;
}

export function ensureSeeded(): void {
  const db = getDb();
  migrateSchema(db);
  const version = db.pragma("user_version", { simple: true }) as number;
  const needsReseed = !isSeeded(db) || version < SEED_VERSION;
  if (needsReseed) {
    wipe(db);
    seed(db);
    db.pragma(`user_version = ${SEED_VERSION}`);
  }
}

// ---- queries ----

export function listCities(): { id: number; name: string; state: string | null }[] {
  const db = getDb();
  return db
    .prepare("SELECT id, name, state FROM cities ORDER BY name")
    .all() as { id: number; name: string; state: string | null }[];
}

interface TripRow {
  id: number;
  operator_id: number;
  operator_name: string;
  operator_slug: string;
  operator_rating: number;
  operator_reviews: number;
  from_city: string;
  to_city: string;
  depart_time: string;
  arrive_time: string;
  duration_min: number;
  price: number;
  bus_type: string;
  total_seats: number;
  is_ac: number;
  amenities: string;
  boarding_points: string;
  dropping_points: string;
  seats_available: number;
  international: number;
}

function mapTrip(row: TripRow): Trip {
  return {
    id: row.id,
    operatorId: row.operator_id,
    operatorName: row.operator_name,
    operatorRating: row.operator_rating,
    operatorReviews: row.operator_reviews,
    from: row.from_city,
    to: row.to_city,
    departTime: row.depart_time,
    arriveTime: row.arrive_time,
    durationMin: row.duration_min,
    price: row.price,
    busType: row.bus_type,
    totalSeats: row.total_seats,
    seatsAvailable: row.seats_available,
    amenities: JSON.parse(row.amenities),
    boardingPoints: JSON.parse(row.boarding_points),
    droppingPoints: JSON.parse(row.dropping_points),
    isAc: row.is_ac === 1,
    international: row.international === 1,
  };
}

export function searchTrips(from: string, to: string, date: string): Trip[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT t.*, o.name AS operator_name, o.slug AS operator_slug, o.rating AS operator_rating, o.reviews AS operator_reviews,
        (t.total_seats - (SELECT COUNT(*) FROM booked_seats bs WHERE bs.trip_id = t.id AND bs.travel_date = ?)) AS seats_available,
        CASE WHEN (SELECT c.country FROM cities c WHERE c.name = t.from_city) != (SELECT c.country FROM cities c WHERE c.name = t.to_city) THEN 1 ELSE 0 END AS international
       FROM trips t
       JOIN operators o ON o.id = t.operator_id
       WHERE t.from_city = ? AND t.to_city = ?
       ORDER BY t.depart_time ASC`
    )
    .all(date, from, to) as TripRow[];
  return rows
    .filter((r) => r.seats_available > 0)
    .map(mapTrip);
}

export function getTrip(tripId: number, date: string): Trip | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT t.*, o.name AS operator_name, o.slug AS operator_slug, o.rating AS operator_rating, o.reviews AS operator_reviews,
        (t.total_seats - (SELECT COUNT(*) FROM booked_seats bs WHERE bs.trip_id = t.id AND bs.travel_date = ?)) AS seats_available,
        CASE WHEN (SELECT c.country FROM cities c WHERE c.name = t.from_city) != (SELECT c.country FROM cities c WHERE c.name = t.to_city) THEN 1 ELSE 0 END AS international
       FROM trips t
       JOIN operators o ON o.id = t.operator_id
       WHERE t.id = ?`
    )
    .get(date, tripId) as TripRow | undefined;
  if (!row) return null;
  const trip = mapTrip(row);
  if (trip.seatsAvailable <= 0) return null;
  return trip;
}

export function getSeatAvailability(tripId: number, date: string): SeatInfo[] {
  const db = getDb();
  const trip = db
    .prepare("SELECT total_seats FROM trips WHERE id = ?")
    .get(tripId) as { total_seats: number } | undefined;
  if (!trip) return [];
  const rows = db
    .prepare(
      "SELECT seat_number FROM booked_seats WHERE trip_id = ? AND travel_date = ?"
    )
    .all(tripId, date) as { seat_number: number }[];
  const booked = new Set(rows.map((r) => r.seat_number));
  const seats: SeatInfo[] = [];
  for (let i = 1; i <= trip.total_seats; i++) {
    seats.push({ number: i, booked: booked.has(i) });
  }
  return seats;
}

function mapUser(row: Record<string, unknown>): User {
  return {
    id: Number(row.id),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    phone: row.phone == null ? null : String(row.phone),
    avatarUrl: row.avatar_url == null ? null : String(row.avatar_url),
    provider: String(row.provider ?? "manual"),
  };
}

type UserRow = User & { password_hash: string };

export function createUser(
  name: string,
  email: string,
  phone: string | null,
  passwordHash: string,
  opts: { provider?: string; providerId?: string | null; avatarUrl?: string | null } = {}
): User {
  const db = getDb();
  const info = db
    .prepare(
      `INSERT INTO users (name, email, phone, password_hash, avatar_url, provider, provider_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      name,
      email,
      phone,
      passwordHash,
      opts.avatarUrl ?? null,
      opts.provider ?? "manual",
      opts.providerId ?? null
    );
  return mapUser({ id: info.lastInsertRowid, name, email, phone, avatar_url: opts.avatarUrl, provider: opts.provider });
}

export function findUserByEmail(email: string): (User & { password_hash: string }) | undefined {
  const db = getDb();
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as
    | UserRow
    | undefined;
  return row
    ? {
        ...(mapUser(row as unknown as Record<string, unknown>)),
        password_hash: row.password_hash,
      }
    : undefined;
}

export function findUserById(id: number): User | undefined {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT id, name, email, phone, avatar_url, provider, provider_id FROM users WHERE id = ?"
    )
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapUser(row) : undefined;
}

export function findUserByProvider(provider: string, providerId: string): User | undefined {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT id, name, email, phone, avatar_url, provider, provider_id FROM users WHERE provider = ? AND provider_id = ?"
    )
    .get(provider, providerId) as Record<string, unknown> | undefined;
  return row ? mapUser(row) : undefined;
}

/**
 * Finds or creates a user authenticated through an OAuth/social provider.
 * Links the provider to an existing account when the email already exists.
 */
export function findOrCreateOAuthUser(input: {
  provider: string;
  providerId: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  phone?: string | null;
}): User {
  const existing = findUserByProvider(input.provider, input.providerId);
  if (existing) return existing;

  const byEmail = findUserByEmail(input.email);
  if (byEmail) {
    const db = getDb();
    db.prepare(
      "UPDATE users SET provider = ?, provider_id = ?, avatar_url = COALESCE(?, avatar_url) WHERE id = ?"
    ).run(input.provider, input.providerId, input.avatarUrl ?? null, byEmail.id);
    return findUserById(byEmail.id)!;
  }

  return createUser(
    input.name,
    input.email,
    input.phone ?? null,
    "!oauth", // no password; login must go through the provider
    { provider: input.provider, providerId: input.providerId, avatarUrl: input.avatarUrl }
  );
}

export function createSession(token: string, userId: number, expiresAtMs: number): void {
  const db = getDb();
  db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").run(
    token,
    userId,
    expiresAtMs
  );
}

export function findUserBySession(token: string): User | undefined {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT u.id, u.name, u.email, u.phone, u.avatar_url, u.provider, u.provider_id FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ?"
    )
    .get(token, Date.now()) as Record<string, unknown> | undefined;
  return row ? mapUser(row) : undefined;
}

export function deleteSession(token: string): void {
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export type NewBooking = Omit<
  Booking,
  | "id"
  | "status"
  | "createdAt"
  | "seatCount"
  | "baseFare"
  | "taxes"
  | "total"
  | "paymentStatus"
  | "paymentReference"
  | "paymentExpiresAt"
  | "payerAccount"
> & {
  userId?: number | null;
  seats: string[];
  baseFare: number;
  taxes: number;
};

const randomId = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `RB${out}`;
};

export interface CreateBookingResult {
  ok: boolean;
  error?: string;
  booking?: Booking | null;
}

export function createBooking(input: NewBooking): CreateBookingResult {
  const db = getDb();
  const id = randomId();
  const seatCount = input.seats.length;
  const seatsJson = JSON.stringify(input.seats);

  const createBookingTx = db.transaction(() => {
    const existingCount = db
      .prepare(
        "SELECT COUNT(*) AS count FROM booked_seats WHERE trip_id = ? AND travel_date = ? AND seat_number IN (SELECT value FROM json_each(?))"
      )
      .get(input.tripId, input.travelDate, JSON.stringify(input.seats)) as {
      count: number;
    };
    if (existingCount.count > 0) {
      return { ok: false, error: "Some selected seats were just booked by another passenger. Please pick again." };
    }

    db.prepare(
      `INSERT INTO bookings (
        id, user_id, trip_id, travel_date, passenger_name, passenger_email, passenger_phone,
        passenger_age, passenger_gender, passenger_id_number, boarding_point, dropping_point,
        seats, seat_count, base_fare, taxes, total, payment_method, status, payment_status, passengers
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      input.userId ?? null,
      input.tripId,
      input.travelDate,
      input.passengerName,
      input.passengerEmail,
      input.passengerPhone,
      input.passengerAge ?? null,
      input.passengerGender ?? null,
      input.passengerIdNumber ?? null,
      input.boardingPoint,
      input.droppingPoint,
      seatsJson,
      seatCount,
      input.baseFare,
      input.taxes,
      input.baseFare + input.taxes,
      input.paymentMethod,
      "PENDING",
      "PENDING",
      input.passengers && input.passengers.length
        ? JSON.stringify(input.passengers)
        : null
    );

    const insertSeat = db.prepare(
      "INSERT OR IGNORE INTO booked_seats (trip_id, travel_date, seat_number, booking_id) VALUES (?, ?, ?, ?)"
    );
    for (const seat of input.seats) {
      insertSeat.run(input.tripId, input.travelDate, Number(seat), id);
    }

    return { ok: true, bookingId: id };
  });

  const result = createBookingTx();
  if (!result.ok) return result;
  const booking = getBooking(result.bookingId as string) ?? null;
  return { ok: true, booking };
}

export function getBooking(id: string): Booking | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT b.*, t.from_city, t.to_city, t.depart_time, t.arrive_time, t.duration_min, t.bus_type, o.name AS operator_name
       FROM bookings b
       JOIN trips t ON t.id = b.trip_id
       JOIN operators o ON o.id = t.operator_id
       WHERE b.id = ?`
    )
    .get(id) as BookingRow | undefined;
  if (!row) return null;
  return mapBooking(row);
}

export function getBookingByReference(reference: string): Booking | null {
  if (!reference) return null;
  const db = getDb();
  const row = db
    .prepare(
      `SELECT b.*, t.from_city, t.to_city, t.depart_time, t.arrive_time, t.duration_min, t.bus_type, o.name AS operator_name
       FROM bookings b
       JOIN trips t ON t.id = b.trip_id
       JOIN operators o ON o.id = t.operator_id
       WHERE b.payment_reference = ?`
    )
    .get(reference) as BookingRow | undefined;
  if (!row) return null;
  return mapBooking(row);
}

export function markPaymentIntent(
  id: string,
  reference: string,
  expiresAtMs: number
): void {
  const db = getDb();
  db.prepare(
    "UPDATE bookings SET payment_reference = ?, payment_expires_at = ? WHERE id = ?"
  ).run(reference, expiresAtMs, id);
}

export interface PaymentLogInput {
  bookingId: string;
  provider: string;
  reference?: string | null;
  status: string;
  demo?: boolean;
  request?: string | null;
  response?: string | null;
}

export function logPayment(input: PaymentLogInput): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO payments (booking_id, provider, reference, status, demo, request, response)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    input.bookingId,
    input.provider,
    input.reference ?? null,
    input.status,
    input.demo ? 1 : 0,
    input.request ?? null,
    input.response ?? null
  );
}

export function confirmBooking(
  id: string,
  payerAccount?: string | null
): Booking | null {
  const db = getDb();
  db.prepare(
    "UPDATE bookings SET status = 'CONFIRMED', payment_status = 'SUCCESS', payer_account = COALESCE(?, payer_account) WHERE id = ?"
  ).run(payerAccount ?? null, id);
  db.prepare(
    "UPDATE payments SET status = 'SUCCESS' WHERE booking_id = ? AND status = 'PENDING'"
  ).run(id);
  return getBooking(id);
}

export function releaseBookingSeats(bookingId: string): void {
  const db = getDb();
  db.prepare("DELETE FROM booked_seats WHERE booking_id = ?").run(bookingId);
}

export function cancelBooking(
  id: string,
  paymentStatus: "FAILED" | "EXPIRED" | "CANCELLED" = "CANCELLED"
): Booking | null {
  const db = getDb();
  const current = db
    .prepare("SELECT status FROM bookings WHERE id = ?")
    .get(id) as { status: string } | undefined;
  if (!current) return null;
  if (current.status === "PENDING") {
    db.prepare(
      "UPDATE bookings SET status = 'CANCELLED', payment_status = ? WHERE id = ?"
    ).run(paymentStatus, id);
    db.prepare(
      "UPDATE payments SET status = ? WHERE booking_id = ? AND status = 'PENDING'"
    ).run(paymentStatus, id);
    releaseBookingSeats(id);
  }
  return getBooking(id);
}

export function expirePendingBookings(): number {
  const db = getDb();
  const now = Date.now();
  const rows = db
    .prepare(
      "SELECT id FROM bookings WHERE status = 'PENDING' AND payment_expires_at IS NOT NULL AND payment_expires_at < ?"
    )
    .all(now) as { id: string }[];
  for (const row of rows) {
    cancelBooking(row.id, "EXPIRED");
  }
  return rows.length;
}

type BookingRow = Record<string, unknown> & { seats: string };

function safeParsePassengers(raw: unknown): PassengerInfo[] {
  try {
    const parsed = JSON.parse(String(raw));
    if (Array.isArray(parsed)) {
      return parsed
        .filter((p) => p && typeof p === "object")
        .map((p) => ({
          name: String((p as { name?: unknown }).name ?? ""),
          gender: (p as { gender?: unknown }).gender ? String((p as { gender?: unknown }).gender) : null,
          idNumber: (p as { idNumber?: unknown }).idNumber ? String((p as { idNumber?: unknown }).idNumber) : null,
        }));
    }
  } catch {
    /* ignore malformed JSON */
  }
  return [];
}

function mapBooking(row: BookingRow): Booking {
  return {
    id: row.id as string,
    tripId: row.trip_id as number,
    travelDate: row.travel_date as string,
    passengerName: row.passenger_name as string,
    passengerEmail: row.passenger_email as string,
    passengerPhone: row.passenger_phone as string,
    passengerAge: (row.passenger_age as number | null) ?? null,
    passengerGender: (row.passenger_gender as string | null) ?? null,
    passengers: row.passengers ? safeParsePassengers(row.passengers) : null,
    boardingPoint: row.boarding_point as string,
    droppingPoint: row.dropping_point as string,
    seats: JSON.parse(row.seats) as string[],
    seatCount: row.seat_count as number,
    baseFare: row.base_fare as number,
    taxes: row.taxes as number,
    total: row.total as number,
    status: row.status as string,
    paymentStatus: row.payment_status as string,
    paymentReference: (row.payment_reference as string | null) ?? null,
    paymentExpiresAt: (row.payment_expires_at as number | null) ?? null,
    payerAccount: (row.payer_account as string | null) ?? null,
    paymentMethod: row.payment_method as string,
    createdAt: row.created_at as string,
    operatorName: row.operator_name as string | undefined,
    busType: row.bus_type as string | undefined,
    from: row.from_city as string | undefined,
    to: row.to_city as string | undefined,
    departTime: row.depart_time as string | undefined,
    arriveTime: row.arrive_time as string | undefined,
    durationMin: row.duration_min as number | undefined,
  };
}

export function listBookingsForUser(userId: number): Booking[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT b.*, t.from_city, t.to_city, t.depart_time, t.arrive_time, t.duration_min, t.bus_type, o.name AS operator_name
       FROM bookings b
       JOIN trips t ON t.id = b.trip_id
       JOIN operators o ON o.id = t.operator_id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC`
    )
    .all(userId) as BookingRow[];
  return rows.map(mapBooking);
}