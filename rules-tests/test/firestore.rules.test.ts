import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

// The rules file that firebase.json deploys.
const RULES_PATH = resolve(__dirname, "../../mobile/firebase-rules/firestore.rules");

let env: RulesTestEnvironment;

// Two centers, each with its own staff, plus an independent rehabber.
const users = {
  admin1: { role: "admin", centerId: "center1", subscriptionType: "center" },
  rehabber1: { role: "rehabber", centerId: "center1", subscriptionType: "center" },
  volunteer1: { role: "volunteer", centerId: "center1", subscriptionType: "center" },
  admin2: { role: "admin", centerId: "center2", subscriptionType: "center" },
  indie: { role: "rehabber", centerId: null, subscriptionType: "individual" },
  fosterer: { role: null, centerId: null, subscriptionType: "individual", associatedCenterIds: ["center1"] },
} as const;

type UserId = keyof typeof users;
const db = (uid: UserId) => env.authenticatedContext(uid).firestore();
const anonymous = () => env.unauthenticatedContext().firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-bramble",
    firestore: { rules: readFileSync(RULES_PATH, "utf8") },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const fs = ctx.firestore();
    for (const [uid, data] of Object.entries(users)) {
      await setDoc(doc(fs, "users", uid), { ...data, displayName: uid });
    }
    await setDoc(doc(fs, "centers", "center1"), { name: "Center One" });
    await setDoc(doc(fs, "centers", "center2"), { name: "Center Two" });
    await setDoc(doc(fs, "centerAnimals", "heron"), { centerId: "center1", species: "Great blue heron" });
    await setDoc(doc(fs, "centerAnimalLogs", "heronLog"), { centerId: "center1", animalId: "heron", note: "Fed 3 fish" });
    await setDoc(doc(fs, "animals", "possum"), { userId: "indie", species: "Opossum" });
    await setDoc(doc(fs, "animalLogs", "possumLog"), { userId: "indie", animalId: "possum", note: "Weighed 1.2 kg" });
    await setDoc(doc(fs, "chatMessages", "msg1"), { centerId: "center1", userId: "rehabber1", text: "Heron is eating" });
    await setDoc(doc(fs, "invitations", "invite1"), { centerId: "center1", role: "volunteer", code: "JOINME12", used: false });
    await setDoc(doc(fs, "fosterBoardInvitations", "foster1"), { centerId: "center1", code: "FOSTER12", used: false });
  });
});

describe("subscription fields can only be set by the backend", () => {
  it("rejects a new user document that grants itself a subscription", async () => {
    const fresh = env.authenticatedContext("freshUser").firestore();
    await assertFails(setDoc(doc(fresh, "users", "freshUser"), { displayName: "Fresh", subscription: { tier: "pro" } }));
    await assertFails(setDoc(doc(fresh, "users", "freshUser"), { displayName: "Fresh", stripeCustomerId: "cus_123" }));
  });

  it("allows a normal sign-up without entitlement fields", async () => {
    const fresh = env.authenticatedContext("freshUser").firestore();
    await assertSucceeds(setDoc(doc(fresh, "users", "freshUser"), { displayName: "Fresh" }));
  });

  it("lets users edit their profile but not their subscription", async () => {
    await assertSucceeds(updateDoc(doc(db("indie"), "users", "indie"), { displayName: "Sam" }));
    await assertFails(updateDoc(doc(db("indie"), "users", "indie"), { subscription: { tier: "pro" } }));
    await assertFails(updateDoc(doc(db("indie"), "users", "indie"), { stripeSubscriptionId: "sub_123" }));
  });
});

describe("center data stays inside its center", () => {
  it("lets every role in a center read its animals and care logs", async () => {
    for (const uid of ["admin1", "rehabber1", "volunteer1"] as const) {
      await assertSucceeds(getDoc(doc(db(uid), "centerAnimals", "heron")));
      await assertSucceeds(getDoc(doc(db(uid), "centerAnimalLogs", "heronLog")));
    }
  });

  it("blocks staff of another center and signed-out visitors", async () => {
    await assertFails(getDoc(doc(db("admin2"), "centerAnimals", "heron")));
    await assertFails(getDoc(doc(db("admin2"), "centerAnimalLogs", "heronLog")));
    await assertFails(getDoc(doc(db("indie"), "centerAnimals", "heron")));
    await assertFails(getDoc(doc(anonymous(), "centerAnimals", "heron")));
  });

  it("only lets center members read their own center record", async () => {
    await assertSucceeds(getDoc(doc(db("volunteer1"), "centers", "center1")));
    await assertFails(getDoc(doc(db("admin2"), "centers", "center1")));
  });

  it("only lets center members post to their center's chat", async () => {
    await assertSucceeds(
      addDoc(collection(db("volunteer1"), "chatMessages"), { centerId: "center1", userId: "volunteer1", text: "On my way" }),
    );
    await assertFails(
      addDoc(collection(db("admin2"), "chatMessages"), { centerId: "center1", userId: "admin2", text: "Hello" }),
    );
    // Posting under someone else's name is rejected even inside the center.
    await assertFails(
      addDoc(collection(db("volunteer1"), "chatMessages"), { centerId: "center1", userId: "rehabber1", text: "Spoofed" }),
    );
  });
});

describe("care records", () => {
  it("lets any center role add a care log for a center animal", async () => {
    await assertSucceeds(
      addDoc(collection(db("volunteer1"), "centerAnimalLogs"), { centerId: "center1", animalId: "heron", note: "Cleaned enclosure" }),
    );
  });

  it("rejects care logs written into another center", async () => {
    await assertFails(
      addDoc(collection(db("admin2"), "centerAnimalLogs"), { centerId: "center1", animalId: "heron", note: "Not my center" }),
    );
  });

  it("never allows a center care log to be deleted, even by an admin", async () => {
    await assertFails(deleteDoc(doc(db("admin1"), "centerAnimalLogs", "heronLog")));
    await assertFails(deleteDoc(doc(db("rehabber1"), "centerAnimalLogs", "heronLog")));
  });

  it("only lets a center admin delete a center animal", async () => {
    await assertFails(deleteDoc(doc(db("volunteer1"), "centerAnimals", "heron")));
    await assertFails(deleteDoc(doc(db("rehabber1"), "centerAnimals", "heron")));
    await assertSucceeds(deleteDoc(doc(db("admin1"), "centerAnimals", "heron")));
  });
});

describe("independent rehabbers' animals are private", () => {
  it("lets the owner read and log care for their own animal", async () => {
    await assertSucceeds(getDoc(doc(db("indie"), "animals", "possum")));
    await assertSucceeds(getDoc(doc(db("indie"), "animalLogs", "possumLog")));
    await assertSucceeds(
      addDoc(collection(db("indie"), "animalLogs"), { userId: "indie", animalId: "possum", note: "Gave fluids" }),
    );
  });

  it("hides them from other users, including admins of unrelated centers", async () => {
    await assertFails(getDoc(doc(db("rehabber1"), "animals", "possum")));
    await assertFails(getDoc(doc(db("admin2"), "animals", "possum")));
    await assertFails(getDoc(doc(db("admin2"), "animalLogs", "possumLog")));
    await assertFails(getDoc(doc(anonymous(), "animals", "possum")));
  });

  it("stops anyone else writing logs in the owner's name", async () => {
    await assertFails(
      addDoc(collection(db("rehabber1"), "animalLogs"), { userId: "indie", animalId: "possum", note: "Spoofed" }),
    );
  });
});

describe("nobody can grant themselves access to a center", () => {
  it("rejects signing up already attached to a center or with a role", async () => {
    const attacker = env.authenticatedContext("attacker").firestore();
    await assertFails(setDoc(doc(attacker, "users", "attacker"), { displayName: "A", centerId: "center1", role: "admin" }));
    await assertFails(setDoc(doc(attacker, "users", "attacker"), { displayName: "A", role: "admin" }));
    await assertFails(setDoc(doc(attacker, "users", "attacker"), { displayName: "A", associatedCenterIds: ["center1"] }));
    await assertFails(setDoc(doc(attacker, "users", "attacker"), { displayName: "A", isAdmin: true }));
  });

  it("rejects creating a profile for someone else", async () => {
    await assertFails(setDoc(doc(db("indie"), "users", "someoneElse"), { displayName: "Not me" }));
  });

  it("rejects users promoting themselves or moving to another center", async () => {
    await assertFails(updateDoc(doc(db("volunteer1"), "users", "volunteer1"), { role: "admin" }));
    await assertFails(updateDoc(doc(db("indie"), "users", "indie"), { centerId: "center1", role: "admin" }));
    await assertFails(updateDoc(doc(db("admin2"), "users", "admin2"), { centerId: "center1" }));
    await assertFails(updateDoc(doc(db("indie"), "users", "indie"), { associatedCenterIds: arrayUnion("center2") }));
  });

  it("lets a center admin change roles on their own team", async () => {
    await assertSucceeds(updateDoc(doc(db("admin1"), "users", "volunteer1"), { role: "rehabber" }));
  });

  it("lets a center admin remove someone from their team", async () => {
    await assertSucceeds(
      updateDoc(doc(db("admin1"), "users", "rehabber1"), {
        centerId: deleteField(),
        role: deleteField(),
        subscriptionType: "individual",
      }),
    );
  });

  it("stops an admin moving people between centers or managing another center", async () => {
    await assertFails(updateDoc(doc(db("admin1"), "users", "volunteer1"), { centerId: "center2" }));
    await assertFails(updateDoc(doc(db("admin2"), "users", "volunteer1"), { role: "admin" }));
    await assertFails(updateDoc(doc(db("admin1"), "users", "indie"), { centerId: "center1", role: "volunteer" }));
    await assertFails(updateDoc(doc(db("rehabber1"), "users", "volunteer1"), { role: "admin" }));
  });

  it("lets an admin revoke only their own center's foster board access", async () => {
    await assertFails(updateDoc(doc(db("admin2"), "users", "fosterer"), { associatedCenterIds: [] }));
    await assertSucceeds(updateDoc(doc(db("admin1"), "users", "fosterer"), { associatedCenterIds: [] }));
  });

  it("still lets people edit their own profile", async () => {
    await assertSucceeds(updateDoc(doc(db("volunteer1"), "users", "volunteer1"), { displayName: "Vee", phoneNumber: "555-0100" }));
  });
});

describe("invitations", () => {
  it("are hidden from everyone except the center's admins", async () => {
    await assertSucceeds(getDoc(doc(db("admin1"), "invitations", "invite1")));
    await assertSucceeds(getDocs(query(collection(db("admin1"), "invitations"), where("centerId", "==", "center1"))));
    await assertFails(getDoc(doc(db("volunteer1"), "invitations", "invite1")));
    await assertFails(getDoc(doc(db("admin2"), "invitations", "invite1")));
    await assertFails(getDoc(doc(anonymous(), "invitations", "invite1")));
    await assertFails(getDocs(query(collection(db("indie"), "invitations"), where("code", "==", "JOINME12"))));
    await assertFails(getDoc(doc(db("indie"), "fosterBoardInvitations", "foster1")));
  });

  it("can't be marked used by the person redeeming them", async () => {
    await assertFails(updateDoc(doc(db("indie"), "invitations", "invite1"), { used: true, usedBy: "indie" }));
    await assertFails(updateDoc(doc(db("indie"), "fosterBoardInvitations", "foster1"), { used: true, usedBy: "indie" }));
  });

  it("only lets an admin invite people into their own center", async () => {
    const invite = { centerId: "center1", role: "volunteer", code: "ABC123", used: false };
    await assertSucceeds(addDoc(collection(db("admin1"), "invitations"), invite));
    await assertFails(addDoc(collection(db("rehabber1"), "invitations"), invite));
    await assertFails(addDoc(collection(db("admin2"), "invitations"), invite));
  });
});
