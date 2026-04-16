/** Server and client must agree on hold length. */
export const HOLD_DURATION_MS = 10 * 60 * 1000;

/** Maximum number of active holds per session. */
export const MAX_ACTIVE_HOLDS_PER_SESSION = 5;

export type BookingShift = "DAY" | "NIGHT";

export const DAY_SHIFT_START = "09:00";
export const DAY_SHIFT_END = "17:00";
export const NIGHT_SHIFT_START = "17:00";
export const NIGHT_SHIFT_END = "09:00";

export const BOOKING_SHIFTS: Array<{
	id: BookingShift;
	label: string;
	detail: string;
	startTime: string;
	endTime: string;
}> = [
	{
		id: "DAY",
		label: "Day Shift",
		detail: `${DAY_SHIFT_START} - ${DAY_SHIFT_END}`,
		startTime: DAY_SHIFT_START,
		endTime: DAY_SHIFT_END,
	},
	{
		id: "NIGHT",
		label: "Night Shift",
		detail: `${NIGHT_SHIFT_START} - ${NIGHT_SHIFT_END} next day`,
		startTime: NIGHT_SHIFT_START,
		endTime: NIGHT_SHIFT_END,
	},
];

/** Minimum stay in nights (checkout day is exclusive of last night). */
export const MIN_STAY_NIGHTS = 3;

/** Hard cap to keep queries predictable. */
export const MAX_STAY_NIGHTS = 30;
