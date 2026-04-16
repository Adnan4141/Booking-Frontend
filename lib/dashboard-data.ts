/** Shared catalog field types (data lives in Prisma; see GET /api/resources). */

export type GuestRoomStatus = "available" | "occupied";

export type RoomMetadata = {
  tier: string;
  guestCount: number;
  guestLabel: string;
  featureIcon: string;
  featureLabel: string;
  occupiedBadge?: string;
};

export type PicnicMetadata = {
  capacityLabel: string;
};

export type PartyMetadata = {
  blurb: string;
  from?: number;
};

export type ResortMetadata = {
  tier?: string;
  guestLabel?: string;
  featureLabel?: string;
};

export type TimeSlotDef = {
  id: "morning" | "afternoon" | "evening";
  period: string;
  icon: string;
  accentClass: string;
  range: string;
  availability: "available" | "booked";
};

export const PROFILE_IMAGE_URL =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCkhorBhHARVdcqWYON89XcOk9iQsFptlbePU3jrbS1Ns08PdMZ-GsL9UuR-8McpoKWm7UH5bGFJHl4joi4zPT3znnzca8wDvGrFEZeePJEDd4k9-RCXo6Pc9PrQ-tt3F1uYYDjyYLz0PK-Efyhw7-fNlOoVCUII9KbwjXC0KnRLkXlTR6Onwsc0JsFvBBijZa21ogTSrHaSfQ29OAVEnKUcrfrd-87Ojafx4i5VhxOJ3-ywCeXbkVQaGwuWOF7nfCB7QSjYYfEDl0";

export const TIME_SLOT_DEFS: TimeSlotDef[] = [
  {
    id: "morning",
    period: "Morning",
    icon: "wb_twilight",
    accentClass: "text-primary",
    range: "08:00 — 12:00",
    availability: "available",
  },
  {
    id: "afternoon",
    period: "Afternoon",
    icon: "wb_sunny",
    accentClass: "text-tertiary",
    range: "12:00 — 16:00",
    availability: "available",
  },
  {
    id: "evening",
    period: "Evening",
    icon: "dark_mode",
    accentClass: "text-secondary",
    range: "16:00 — 20:00",
    availability: "booked",
  },
];
