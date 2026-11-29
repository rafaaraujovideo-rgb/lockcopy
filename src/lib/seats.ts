/** Solo includes one seat: the owner. Any teammate or pending invite blocks choosing it. */
export const SOLO_SEATS = 1;
export const seatsInUse = (members: number, pendingInvites: number) => members + pendingInvites;
export const soloBlocked = (members: number, pendingInvites: number) => seatsInUse(members, pendingInvites) > SOLO_SEATS;
