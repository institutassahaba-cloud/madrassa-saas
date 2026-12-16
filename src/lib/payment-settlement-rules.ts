// Règles d'encaissement d'un paiement : quelle demande il vient solder, s'il
// faut remercier l'élève, et quels élèves sortent complètement du circuit.
// Aucune dépendance : module testable et partageable.

export type SessionPaymentRow = {
  id: string
  lessonSessionId: string | null
  status: string
  createdAt: Date
  /** Demande encore en attente de règlement (par opposition à déjà encaissée). */
  isOpen: boolean
}

/**
 * La demande de paiement que cet encaissement vient solder.
 *
 * Sans cela, valider un paiement créait une SECONDE ligne « encaissée » à côté
 * de la demande restée « en attente » : l'élève continuait d'apparaître dans le
 * récap quotidien et dans les retards de paiement alors qu'il avait payé.
 *
 * On ne referme que la demande de la session réellement encaissée : un élève
 * peut avoir plusieurs sessions ouvertes, et refermer la mauvaise masquerait un
 * vrai impayé.
 */
export function findRequestToSettle<T extends SessionPaymentRow>(
  rows: T[],
  lessonSessionId: string | null | undefined,
): T | null {
  if (!lessonSessionId) return null
  const open = rows.filter((row) => row.lessonSessionId === lessonSessionId && row.isOpen)
  if (open.length === 0) return null
  // Doublon historique sur une même session : on solde la plus ancienne, celle
  // qui a réellement déclenché la demande envoyée à l'élève.
  return open.reduce((oldest, row) => (row.createdAt < oldest.createdAt ? row : oldest))
}

/**
 * Cette session a-t-elle déjà été encaissée ?
 *
 * Sert à ne pas renvoyer un second remerciement quand un paiement est validé
 * deux fois sur la même session (re-saisie, second virement rattaché).
 */
export function alreadySettled<T extends SessionPaymentRow>(
  rows: T[],
  lessonSessionId: string | null | undefined,
): boolean {
  if (!lessonSessionId) return false
  return rows.some((row) => row.lessonSessionId === lessonSessionId && !row.isOpen)
}

/**
 * Un remerciement part une fois et une seule : jamais pour un paiement déjà
 * encaissé (réédition d'une date, correction d'un montant, double clic).
 */
export function shouldSendThanks(previousStatus: string | null | undefined): boolean {
  return previousStatus !== "CONFIRMED" && previousStatus !== "PAID"
}

/**
 * Colonne M du tableau de bord : « LE DIRECTEUR GERE CET ELEVE ».
 *
 * Le directeur encaisse lui-même ces élèves, hors du circuit de l'application.
 * On ne leur envoie donc aucune demande de paiement, on ne crée aucune ligne en
 * attente, et on n'alerte pas sur l'e-mail manquant : ces fiches n'ont
 * volontairement pas d'adresse.
 */
export function isDirectorManagedPayer(payerName: string | null | undefined): boolean {
  if (!payerName) return false
  return /directeur/i.test(payerName)
}
