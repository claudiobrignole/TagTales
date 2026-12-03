import * as admin from "firebase-admin";

admin.initializeApp();

export { markArtistPaid } from "./markArtistPaid";
export { initAdminClaim } from "./initAdminClaim";
export { generateSEOKeywords } from "./generateSEOKeywords";
