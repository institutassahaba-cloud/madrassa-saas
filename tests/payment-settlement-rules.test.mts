import assert from "node:assert/strict"
import test from "node:test"
import {
  alreadySettled,
  findRequestToSettle,
  isDirectorManagedPayer,
  shouldSendThanks,
  type SessionPaymentRow,
} from "../src/lib/payment-settlement-rules.ts"

const SESSION_A = "session-a"
const SESSION_B = "session-b"

function demande(id: string, lessonSessionId: string | null, jours: number, status = "EMAIL_SENT"): SessionPaymentRow {
  return { id, lessonSessionId, status, createdAt: new Date(2026, 6, jours), isOpen: true }
}

function encaisse(id: string, lessonSessionId: string | null, jours: number): SessionPaymentRow {
  return { id, lessonSessionId, status: "CONFIRMED", createdAt: new Date(2026, 6, jours), isOpen: false }
}

test("un encaissement referme la demande de sa propre session", () => {
  const ouvertes = [demande("d1", SESSION_A, 1), demande("d2", SESSION_B, 2)]
  assert.equal(findRequestToSettle(ouvertes, SESSION_A)?.id, "d1")
  assert.equal(findRequestToSettle(ouvertes, SESSION_B)?.id, "d2")
})

test("la demande d'une AUTRE session n'est jamais refermée : un impayé ne doit pas disparaître", () => {
  const ouvertes = [demande("d1", SESSION_A, 1)]
  assert.equal(findRequestToSettle(ouvertes, SESSION_B), null)
  // Paiement non rattaché à une session : on ne devine pas, on ne referme rien.
  assert.equal(findRequestToSettle(ouvertes, null), null)
  assert.equal(findRequestToSettle(ouvertes, undefined), null)
  // Aucune demande ouverte : le paiement crée sa propre ligne.
  assert.equal(findRequestToSettle([], SESSION_A), null)
})

test("doublon historique sur une session : c'est la demande d'origine qui est soldée", () => {
  const ouvertes = [demande("recent", SESSION_A, 20), demande("origine", SESSION_A, 3), demande("milieu", SESSION_A, 9)]
  assert.equal(findRequestToSettle(ouvertes, SESSION_A)?.id, "origine")
})

test("le remerciement part une fois, jamais pour un paiement déjà encaissé", () => {
  // Demande ouverte → l'élève vient de payer : on remercie.
  assert.equal(shouldSendThanks("EMAIL_SENT"), true)
  assert.equal(shouldSendThanks("EXPECTED"), true)
  assert.equal(shouldSendThanks("REMINDED"), true)
  // Ligne créée de toutes pièces : premier encaissement, on remercie.
  assert.equal(shouldSendThanks(null), true)
  assert.equal(shouldSendThanks(undefined), true)
  // Déjà encaissé (correction de montant, re-saisie de date) : pas de second mail.
  assert.equal(shouldSendThanks("CONFIRMED"), false)
  assert.equal(shouldSendThanks("PAID"), false)
})

test("colonne M : un élève géré par le directeur sort du circuit de paiement", () => {
  assert.equal(isDirectorManagedPayer("LE DIRECTEUR GERE CET ELEVE"), true)
  assert.equal(isDirectorManagedPayer("géré par le directeur"), true)
  assert.equal(isDirectorManagedPayer("Directeur"), true)
  // Un payeur ordinaire reste dans le circuit normal.
  assert.equal(isDirectorManagedPayer("Fatima Benali"), false)
  assert.equal(isDirectorManagedPayer("P: fatima.benali@gmail.com"), false)
  assert.equal(isDirectorManagedPayer(""), false)
  assert.equal(isDirectorManagedPayer(null), false)
  assert.equal(isDirectorManagedPayer(undefined), false)
})

test("une session déjà encaissée n'est jamais remerciée deux fois", () => {
  const lignes = [encaisse("payé", SESSION_A, 10)]
  // Plus aucune demande ouverte : rien à refermer…
  assert.equal(findRequestToSettle(lignes, SESSION_A), null)
  // …mais la session est déjà soldée, donc pas de second remerciement.
  assert.equal(alreadySettled(lignes, SESSION_A), true)
  assert.equal(alreadySettled(lignes, SESSION_B), false)
  assert.equal(alreadySettled(lignes, null), false)
  assert.equal(alreadySettled([], SESSION_A), false)
})

test("demande ouverte ET ligne encaissée : c'est la demande ouverte qu'on referme", () => {
  // État laissé par l'ancien bug : un encaissement à côté d'une demande restée ouverte.
  const lignes = [encaisse("doublon", SESSION_A, 10), demande("restée-ouverte", SESSION_A, 1)]
  assert.equal(findRequestToSettle(lignes, SESSION_A)?.id, "restée-ouverte")
})
