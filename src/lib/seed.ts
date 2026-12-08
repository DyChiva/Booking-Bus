import type Database from "better-sqlite3";
import { addMinutes } from "./format";

type Db = InstanceType<typeof Database>;

const CITIES: { name: string; state?: string; country?: string }[] = [
  { name: "Phnom Penh", state: "Phnom Penh" },
  { name: "Siem Reap", state: "Siem Reap" },
  { name: "Sihanoukville", state: "Preah Sihanouk" },
  { name: "Battambang", state: "Battambang" },
  { name: "Kampot", state: "Kampot" },
  { name: "Kep", state: "Kep" },
  { name: "Kampong Cham", state: "Kampong Cham" },
  { name: "Kratie", state: "Kratie" },
  { name: "Pursat", state: "Pursat" },
  { name: "Kampong Thom", state: "Kampong Thom" },
  { name: "Svay Rieng", state: "Svay Rieng" },
  { name: "Bavet", state: "Svay Rieng" },
  { name: "Poipet", state: "Banteay Meanchey" },
  { name: "Serei Saophoan", state: "Banteay Meanchey" },
  { name: "Kampong Speu", state: "Kampong Speu" },
  { name: "Takeo", state: "Takeo" },
  { name: "Koh Kong", state: "Koh Kong" },
  { name: "Sen Monorom", state: "Mondulkiri" },
  { name: "Banlung", state: "Ratanakiri" },
  { name: "Kampong Chhnang", state: "Kampong Chhnang" },
  { name: "Kirirom", state: "Kampong Speu" },
  // Cross-border destinations in neighbouring countries
  { name: "Bangkok", state: "Bangkok", country: "Thailand" },
  { name: "Ho Chi Minh City", state: "Ho Chi Minh", country: "Vietnam" },
  { name: "Vientiane", state: "Vientiane Prefecture", country: "Laos" },
];

const OPERATORS = [
  { name: "Virak Buntham Express", slug: "virak-buntham", rating: 4.7, reviews: 32400 },
  { name: "Giant Ibis", slug: "giant-ibis", rating: 4.8, reviews: 21600 },
  { name: "Mekong Express", slug: "mekong-express", rating: 4.5, reviews: 18300 },
  { name: "Capital Tour", slug: "capital-tour", rating: 4.4, reviews: 9200 },
  { name: "Phnom Penh Sorya", slug: "phnom-penh-sorya", rating: 4.2, reviews: 13900 },
  { name: "Larryta Express", slug: "larryta-express", rating: 4.4, reviews: 7600 },
  { name: "Golden Star Transport", slug: "golden-star", rating: 4.3, reviews: 6240 },
  { name: "Asia Van Transfer", slug: "asia-van", rating: 4.1, reviews: 8900 },
  { name: "Rith Mony", slug: "rith-mony", rating: 4.0, reviews: 4120 },
  { name: "Sok Sokha Transport", slug: "sok-sokha", rating: 3.9, reviews: 1870 },
  { name: "Cambodia Bright Star", slug: "cambodia-bright-star", rating: 4.2, reviews: 5310 },
  { name: "Night Star Express", slug: "night-star", rating: 4.0, reviews: 2980 },
];

interface RouteDef {
  from: string;
  to: string;
  durationMin: number;
  basePrice: number;
  popularity: number;
}

const ROUTES: RouteDef[] = [
  { from: "Phnom Penh", to: "Siem Reap", durationMin: 330, basePrice: 12, popularity: 5 },
  { from: "Siem Reap", to: "Phnom Penh", durationMin: 330, basePrice: 12, popularity: 5 },
  { from: "Phnom Penh", to: "Sihanoukville", durationMin: 240, basePrice: 8, popularity: 5 },
  { from: "Sihanoukville", to: "Phnom Penh", durationMin: 240, basePrice: 8, popularity: 5 },
  { from: "Phnom Penh", to: "Battambang", durationMin: 300, basePrice: 6.5, popularity: 4 },
  { from: "Battambang", to: "Phnom Penh", durationMin: 300, basePrice: 6.5, popularity: 4 },
  { from: "Siem Reap", to: "Sihanoukville", durationMin: 600, basePrice: 18, popularity: 3 },
  { from: "Phnom Penh", to: "Kampot", durationMin: 165, basePrice: 5, popularity: 4 },
  { from: "Kampot", to: "Phnom Penh", durationMin: 165, basePrice: 5, popularity: 3 },
  { from: "Phnom Penh", to: "Kep", durationMin: 210, basePrice: 6, popularity: 3 },
  { from: "Phnom Penh", to: "Kampong Cham", durationMin: 150, basePrice: 4, popularity: 3 },
  { from: "Phnom Penh", to: "Kratie", durationMin: 330, basePrice: 7, popularity: 2 },
  { from: "Phnom Penh", to: "Sen Monorom", durationMin: 390, basePrice: 9, popularity: 2 },
  { from: "Phnom Penh", to: "Banlung", durationMin: 600, basePrice: 12, popularity: 2 },
  { from: "Phnom Penh", to: "Poipet", durationMin: 480, basePrice: 12, popularity: 3 },
  { from: "Siem Reap", to: "Poipet", durationMin: 150, basePrice: 4, popularity: 2 },
  { from: "Battambang", to: "Poipet", durationMin: 120, basePrice: 3.5, popularity: 2 },
  { from: "Phnom Penh", to: "Bavet", durationMin: 210, basePrice: 6, popularity: 2 },
  { from: "Phnom Penh", to: "Svay Rieng", durationMin: 150, basePrice: 4.5, popularity: 2 },
  { from: "Phnom Penh", to: "Takeo", durationMin: 90, basePrice: 3, popularity: 3 },
  { from: "Phnom Penh", to: "Kampong Speu", durationMin: 60, basePrice: 2.5, popularity: 2 },
  { from: "Phnom Penh", to: "Serei Saophoan", durationMin: 420, basePrice: 10, popularity: 2 },
  { from: "Phnom Penh", to: "Pursat", durationMin: 210, basePrice: 5.5, popularity: 2 },
  { from: "Phnom Penh", to: "Kampong Thom", durationMin: 180, basePrice: 4.5, popularity: 2 },
  { from: "Phnom Penh", to: "Kampong Chhnang", durationMin: 120, basePrice: 3.5, popularity: 2 },
  { from: "Phnom Penh", to: "Koh Kong", durationMin: 270, basePrice: 8, popularity: 3 },
  { from: "Phnom Penh", to: "Kirirom", durationMin: 120, basePrice: 4.5, popularity: 2 },
  { from: "Siem Reap", to: "Battambang", durationMin: 180, basePrice: 5, popularity: 4 },
  { from: "Battambang", to: "Siem Reap", durationMin: 180, basePrice: 5, popularity: 3 },
  { from: "Sihanoukville", to: "Kampot", durationMin: 120, basePrice: 4, popularity: 3 },
  { from: "Kampot", to: "Sihanoukville", durationMin: 120, basePrice: 4, popularity: 2 },
  { from: "Kampot", to: "Kep", durationMin: 45, basePrice: 2, popularity: 2 },
  { from: "Sihanoukville", to: "Koh Kong", durationMin: 150, basePrice: 5, popularity: 2 },
  // Cross-border / international routes
  { from: "Phnom Penh", to: "Bangkok", durationMin: 660, basePrice: 48, popularity: 2 },
  { from: "Phnom Penh", to: "Ho Chi Minh City", durationMin: 360, basePrice: 25, popularity: 2 },
  { from: "Phnom Penh", to: "Vientiane", durationMin: 1500, basePrice: 55, popularity: 1 },
];

const POINTS: Record<string, string[]> = {
  "Phnom Penh": [
    "Phnom Penh Central Bus Station",
    "Orussey Market Station",
    "Aeon Mall Sen Sok",
    "Olympia Mall",
    "Phnom Penh Night Market",
    "Central Market (Psar Thmei)",
  ],
  "Siem Reap": [
    "Siem Reap Bus Terminal",
    "Old Market (Psar Chas)",
    "Art Centre Night Market",
    "Sok San Road",
    "Angkor National Museum",
  ],
  Sihanoukville: [
    "Sihanoukville Bus Station",
    "Serendipity Beach Road",
    "Ochheuteal Beach",
    "Independence Beach",
  ],
  Battambang: ["Battambang Bus Station", "Central Market (Psar Nat)", "Wat Kandal"],
  Kampot: ["Kampot Bus Terminal", "Durian Roundabout", "Old Market"],
  Kep: ["Kep Bus Station", "Kep Beach Road"],
  "Kampong Cham": ["Kampong Cham Station", "Riverside Park"],
  Kratie: ["Kratie Market Station", "Kratie Riverside"],
  Pursat: ["Pursat Station", "Pursat Central Market"],
  "Kampong Thom": ["Kampong Thom Station", "Trapeang Sekma Market"],
  "Svay Rieng": ["Svay Rieng Station", "Svay Rieng Central Market"],
  Bavet: ["Bavet International Gate", "Bavet Bus Station"],
  Poipet: ["Poipet Bus Terminal", "Rong Kluea Border Market"],
  "Serei Saophoan": ["Serei Saophoan Station", "Central Market"],
  "Kampong Speu": ["Kampong Speu Station", "Kampong Speu Central Market"],
  Takeo: ["Takeo Station", "Takeo Central Market"],
  "Koh Kong": ["Koh Kong Bus Station", "Koh Kong Bridge Market"],
  "Sen Monorom": ["Sen Monorom Station", "Mondulkiri Eco Garden"],
  Banlung: ["Banlung Bus Station", "Yeak Laom Entrance"],
  "Kampong Chhnang": ["Kampong Chhnang Station", "Kampong Chhnang Central Market"],
  Kirirom: ["Kirirom Station", "Kirirom National Park Gate"],
  Bangkok: ["Ekkamai Bus Terminal (Eastern)", "Mo Chit 2 Bus Terminal", "Khao San Road"],
  "Ho Chi Minh City": ["Mien Tay Bus Station", "Pham Ngu Lao Street", "Tan Son Nhat Airport South"],
  Vientiane: ["Talat Sao (Morning Market) Bus Station", "Nam Phou Circle", "Vientiane Night Market"],
};

const BUS_TYPES: { type: string; seats: number; amenities: string[]; factor: number }[] = [
  {
    type: "Express",
    seats: 40,
    amenities: ["Wifi", "USB Charging", "Restroom", "AC"],
    factor: 1,
  },
  {
    type: "Super Express",
    seats: 44,
    amenities: ["Wifi", "USB Charging", "Restroom", "Entertainment", "AC"],
    factor: 1.06,
  },
  {
    type: "VIP 24-Seater",
    seats: 24,
    amenities: ["Wifi", "USB Charging", "Reclining Seats", "Blanket", "Water", "AC"],
    factor: 1.45,
  },
  {
    type: "Luxury Coach",
    seats: 32,
    amenities: ["Wifi", "USB Charging", "Reclining Seats", "Personal Entertainment", "Water", "AC"],
    factor: 1.3,
  },
  {
    type: "Night Sleeper",
    seats: 34,
    amenities: ["Blanket", "Reclining Seats", "USB Charging", "Wifi", "Water", "AC"],
    factor: 1.18,
  },
  {
    type: "Minivan",
    seats: 14,
    amenities: ["Wifi", "USB Charging", "AC"],
    factor: 0.95,
  },
];

const TIMES_CORE: string[] = ["06:30", "07:30", "08:30", "09:30", "11:00", "13:00", "14:30", "17:00", "20:00", "21:30", "22:30", "23:45"];
const TIMES_MINOR: string[] = ["06:30", "08:30", "11:00", "13:30", "16:00", "19:00", "21:30", "23:30"];

// deterministic PRNG so seeds are stable
function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seed(db: Db): void {
  const insertCity = db.prepare(
    "INSERT INTO cities (name, state, country) VALUES (?, ?, ?)"
  );
  const insertOperator = db.prepare(
    "INSERT INTO operators (name, slug, rating, reviews) VALUES (?, ?, ?, ?)"
  );
  const insertTrip = db.prepare(
    `INSERT INTO trips (operator_id, from_city, to_city, depart_time, arrive_time, duration_min,
       price, bus_type, total_seats, is_ac, amenities, boarding_points, dropping_points)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const operatorIds: number[] = [];
  db.transaction(() => {
    for (const c of CITIES) {
      insertCity.run(c.name, c.state ?? null, c.country ?? "Cambodia");
    }
    for (const o of OPERATORS) {
      const info = insertOperator.run(o.name, o.slug, o.rating, o.reviews);
      operatorIds.push(Number(info.lastInsertRowid));
    }

    const rand = mulberry32(20240913);
    const tripIds: number[] = [];

    for (const route of ROUTES) {
      const times = route.popularity >= 4 ? TIMES_CORE : TIMES_MINOR;
      for (const depart of times) {
        const busType = BUS_TYPES[Math.floor(rand() * BUS_TYPES.length)];
        const timeFactor = depart >= "18:00" ? 1.1 : depart <= "07:30" ? 0.95 : 1.05;
        const premium = rand() < 0.12 ? 1.12 : 1;
        const price = Math.round(route.basePrice * busType.factor * timeFactor * premium * 100) / 100;

        const info = insertTrip.run(
          operatorIds[Math.floor(rand() * OPERATORS.length)],
          route.from,
          route.to,
          depart,
          addMinutes(depart, route.durationMin),
          route.durationMin,
          price,
          busType.type,
          busType.seats,
          1,
          JSON.stringify(busType.amenities),
          JSON.stringify(POINTS[route.from] ?? [route.from + " Terminal"]),
          JSON.stringify(POINTS[route.to] ?? [route.to + " Terminal"])
        );
        tripIds.push(Number(info.lastInsertRowid));
      }
    }

    // Seed a bit of pre-booked inventory on upcoming days for realism
    const insertSeedSeat = db.prepare(
      "INSERT OR IGNORE INTO booked_seats (trip_id, travel_date, seat_number, booking_id) VALUES (?, ?, ?, ?)"
    );
    const seatRand = mulberry32(777);
    for (let day = 1; day <= 7; day++) {
      const date = new Date(Date.now() + day * 86400000).toISOString().slice(0, 10);
      for (const tripId of tripIds) {
        const row = db.prepare("SELECT total_seats FROM trips WHERE id = ?").get(tripId) as {
          total_seats: number;
        };
        if (seatRand() < 0.45) {
          const count = 2 + Math.floor(seatRand() * 6);
          const vacated: number[] = [];
          let guard = 0;
          while (vacated.length < count && guard < 200) {
            guard++;
            const seat = 1 + Math.floor(seatRand() * row.total_seats);
            if (!vacated.includes(seat)) vacated.push(seat);
          }
          for (const seat of vacated) {
            insertSeedSeat.run(tripId, date, seat, "SEED");
          }
        }
      }
    }
  })();
}