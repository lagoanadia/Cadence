import { randomInt } from "node:crypto";
import { db } from "@/lib/db";

// No 0/O or 1/I/L: the code is read aloud and typed on a phone
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** A short code like "K7QF-2MXA" that a partner types to join the household. */
export function newInviteCode(): string {
  const pick = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${pick()}-${pick()}`;
}

export async function createHousehold() {
  return db.household.create({ data: { inviteCode: newInviteCode() } });
}
