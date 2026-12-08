export interface City {
  id: number;
  name: string;
  state?: string | null;
}

export interface Operator {
  id: number;
  name: string;
  slug: string;
  rating: number;
  reviews: number;
}

export interface Trip {
  id: number;
  operatorId: number;
  operatorName: string;
  operatorRating: number;
  operatorReviews: number;
  from: string;
  to: string;
  departTime: string;
  arriveTime: string;
  durationMin: number;
  price: number;
  busType: string;
  totalSeats: number;
  seatsAvailable: number;
  amenities: string[];
  boardingPoints: string[];
  droppingPoints: string[];
  isAc: boolean;
  /** Cross-border route (origin and destination in different countries). */
  international: boolean;
}

export interface SeatInfo {
  number: number;
  booked: boolean;
  gender?: string | null;
}

export interface PassengerInfo {
  name: string;
  gender?: string | null;
  idNumber?: string | null;
}

export interface Booking {
  id: string;
  tripId: number;
  travelDate: string;
  passengerName: string;
  passengerEmail: string;
  passengerPhone: string;
  passengerAge?: number | null;
  passengerGender?: string | null;
  passengerIdNumber?: string | null;
  passengers?: PassengerInfo[] | null;
  boardingPoint: string;
  droppingPoint: string;
  seats: string[];
  seatCount: number;
  baseFare: number;
  taxes: number;
  total: number;
  status: string;
  paymentStatus: string;
  paymentReference?: string | null;
  paymentExpiresAt?: number | null;
  payerAccount?: string | null;
  paymentMethod: string;
  createdAt: string;
  operatorName?: string;
  busType?: string;
  from?: string;
  to?: string;
  departTime?: string;
  arriveTime?: string;
  durationMin?: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  provider?: string;
}
