import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { PAYMENT_AWAITING_STATUSES } from "@/lib/payment-status"
import { alreadySettled, findRequestToSettle } from "@/lib/payment-settlement-rules"

/** Client Prisma ou transaction en cours : l'encaissement doit marcher dans les deux. */
type PaymentWriter = Prisma.TransactionClient | typeof prisma

/** Champs écrits lors d'un encaissement, communs à toutes les voies de validation. */
export type SessionPaymentFields = {
  amount: number
  method: string | null
  month: number
  year: number
  paidDate: Date
  dueDate: Date
  source: string
  sessionNumber: number | null
  expectedAmount: number | null
  receivedAmount: number
  expectedPayerName: string | null
  confirmedAt: Date
  reference?: string | null
  detectedPayerName?: string | null
  invoiceNumber?: string | null
  notes?: string | null
}

export type RecordedSessionPayment = {
  payment: { id: string; amount: number; paidDate: Date | null; method: string | null }
  /** Statut de la ligne AVANT encaissement : null si la ligne vient d'être créée. */
  previousStatus: string | null
  /** true si une demande de paiement ouverte a été refermée au lieu d'être doublée. */
  settledRequest: boolean
}

/**
 * Encaisse un paiement pour une session de cours.
 *
 * Referme la demande de paiement encore ouverte sur cette session plutôt que
 * d'ajouter une seconde ligne : c'est ce qui fait disparaître l'élève de la
 * liste « paiements en attente » une fois qu'il a payé. Si aucune demande n'est
 * ouverte (paiement d'avance, session sans demande), la ligne est créée.
 */
export async function recordSessionPayment(
  db: PaymentWriter,
  args: {
    tenantId: string
    studentId: string
    lessonSessionId: string
    fields: SessionPaymentFields
  },
): Promise<RecordedSessionPayment> {
  const existing = await db.payment.findMany({
    where: {
      tenantId: args.tenantId,
      lessonSessionId: args.lessonSessionId,
      status: { not: "REJECTED" },
    },
    select: { id: true, lessonSessionId: true, status: true, createdAt: true, invoiceNumber: true },
    orderBy: { createdAt: "asc" },
  })
  const rows = existing.map((row) => ({
    ...row,
    isOpen: (PAYMENT_AWAITING_STATUSES as readonly string[]).includes(row.status),
  }))

  const toSettle = findRequestToSettle(rows, args.lessonSessionId)
  if (toSettle) {
    const payment = await db.payment.update({
      where: { id: toSettle.id },
      data: {
        ...args.fields,
        status: "CONFIRMED",
        studentId: args.studentId,
        lessonSessionId: args.lessonSessionId,
        // Une facture déjà émise garde son numéro : on ne renumérote pas une
        // pièce comptable déjà partie chez l'élève.
        invoiceNumber: toSettle.invoiceNumber ?? args.fields.invoiceNumber ?? undefined,
      },
    })
    return { payment, previousStatus: toSettle.status, settledRequest: true }
  }

  const payment = await db.payment.create({
    data: {
      ...args.fields,
      status: "CONFIRMED",
      tenantId: args.tenantId,
      studentId: args.studentId,
      lessonSessionId: args.lessonSessionId,
    },
  })
  // Session déjà encaissée (re-saisie, second virement rattaché) : la ligne est
  // bien créée, mais l'élève a déjà été remercié — pas de second e-mail.
  return {
    payment,
    previousStatus: alreadySettled(rows, args.lessonSessionId) ? "CONFIRMED" : null,
    settledRequest: false,
  }
}
