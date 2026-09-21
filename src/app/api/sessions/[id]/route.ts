import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { sendComptaMail, sessionEndEmailHtml } from "@/lib/mail"
import {
  alertPaymentAmountMismatch,
  alertPaymentRequestFailed,
  missingForfaitFields,
} from "@/lib/payment-request-alerts"
import { isDirectorManagedPayer } from "@/lib/payment-settlement-rules"
import { PAYMENT_AWAITING_STATUSES } from "@/lib/payment-status"
import { ensureStudentPaymentColumns } from "@/lib/student-payment-schema"
import { wrap } from "@/lib/api"
import { syncStudentGoogleContact } from "@/lib/google-contacts"
import { ensureTeacherTransferSchema } from "@/lib/teacher-transfer"

const PAYPAL_LINK = process.env.PAYPAL_LINK ?? ""
const PAYPAL_EMAIL = process.env.PAYPAL_EMAIL ?? process.env.PAYMENT_EMAIL ?? process.env.FACTURATION_EMAIL ?? "facturation.institutassahaba@gmail.com"
const WHATSAPP_LINK = process.env.WHATSAPP_LINK ?? ""
const COMPTA_EMAIL = process.env.GMAIL_COMPTA_USER ?? "comptabilite.institutassahaba@gmail.com"

function paymentMethodFromStudent(type?: string | null) {
  if (type === "PAYPAL") return "PayPal"
  if (type === "WISE") return "Virement"
  return null
}

export const PATCH = wrap(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = session.user
  const { id } = await params
  // La fiche élève est relue en entier plus bas (colonne customFee comprise).
  await ensureStudentPaymentColumns()
  await ensureTeacherTransferSchema()

  const body = await req.json()

  const existing = await prisma.lessonSession.findFirst({
    where: { id, tenantId: user.tenantId },
  })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (user.role === "TEACHER" && existing.teacherId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  // Réinitialisation du paiement d'une session (erreur d'attribution) : les paiements
  // qui marquent cette session « payée » passent en REJECTED (trace comptable conservée,
  // supprimables ensuite depuis le tableau des paiements). La session repasse « non payée ».
  if (body.resetPayment === true) {
    if (!["DIRECTOR", "SECRETARY"].includes(user.role)) {
      return NextResponse.json({ error: "Réservé au directeur ou à la secrétaire." }, { status: 403 })
    }
    const reset = await prisma.payment.updateMany({
      where: {
        tenantId: user.tenantId,
        status: { not: "REJECTED" },
        OR: [
          { lessonSessionId: id },
          { studentId: existing.studentId, sessionNumber: existing.number },
        ],
      },
      data: { status: "REJECTED", notes: `Paiement réinitialisé (erreur) le ${new Date().toLocaleDateString("fr-FR")} — session ${existing.number} repassée non payée.` },
    })
    return NextResponse.json({ ok: true, resetCount: reset.count })
  }

  // Renumérotation d'une session : réservée au directeur/secrétaire (impacte le suivi
  // des paiements). Les paiements déjà enregistrés pour cette session suivent le nouveau
  // numéro ; les prochaines sessions créées reprendront l'auto-incrément à partir de lui.
  let newNumber: number | null = null
  if (body.number !== undefined) {
    if (!["DIRECTOR", "SECRETARY"].includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
    const parsed = Number(body.number)
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 999) {
      return NextResponse.json({ error: "Numéro de session invalide." }, { status: 400 })
    }
    if (parsed !== existing.number) {
      const conflict = await prisma.lessonSession.findFirst({
        where: { tenantId: user.tenantId, studentId: existing.studentId, subject: existing.subject, number: parsed },
        select: { id: true },
      })
      if (conflict) {
        return NextResponse.json({ error: `La Session ${parsed} existe déjà pour cet élève.` }, { status: 409 })
      }
      newNumber = parsed
    }
  }

  const isClosing = body.isComplete === true && !existing.isComplete
  const shouldRequestPayment = isClosing || body.requestPayment === true
  const closingAt = new Date()

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.lessonSession.update({
      where: { id },
      data: {
        isComplete: body.isComplete ?? existing.isComplete,
        notes: body.notes ?? existing.notes,
        frequency: body.frequency != null ? Number(body.frequency) : existing.frequency,
        duration: body.duration ?? existing.duration,
        ...(newNumber != null ? { number: newNumber } : {}),
        ...(isClosing ? { endedAt: closingAt } : {}),
      },
      include: { lessons: { orderBy: { number: "asc" } } },
    })
    if (newNumber != null) {
      await tx.payment.updateMany({
        where: { tenantId: user.tenantId, lessonSessionId: id },
        data: { sessionNumber: newNumber },
      })
    }
    return result
  })

  let nextSessionForResponse = null

  if (shouldRequestPayment) {
    const [student, teacher] = await Promise.all([
      prisma.student.findUnique({ where: { id: existing.studentId } }),
      prisma.user.findUnique({ where: { id: existing.teacherId } }),
    ])
    // Le paiement demandé règle la session suivante : quand la session N se termine,
    // l'élève reçoit la demande pour la session N+1, qui est ouverte dans la foulée.
    const requestedSessionNumber = updated.number + 1
    // Contexte partagé par toutes les alertes « demande non envoyée » : le professeur voit
    // sa session se clôturer quoi qu'il arrive, seul le directeur/la secrétaire est prévenu.
    const studentName = student ? (student.displayName || `${student.firstName} ${student.lastName}`) : "—"
    const teacherName = teacher?.name || "—"
    const alertContext = {
      tenantId: existing.tenantId,
      studentName,
      teacherName,
      subject: existing.subject,
      requestedSessionNumber,
    }
    const contactEmail = student?.email || student?.parentEmail || null
    if (student) {
      const nextSession = await prisma.lessonSession.upsert({
        where: {
          studentId_subject_number: {
            studentId: existing.studentId,
            subject: existing.subject,
            number: requestedSessionNumber,
          },
        },
        create: {
          tenantId: existing.tenantId,
          studentId: existing.studentId,
          teacherId: existing.teacherId,
          subject: existing.subject,
          number: requestedSessionNumber,
          frequency: existing.frequency,
          duration: existing.duration,
          paymentRequestedAt: closingAt,
          // La session suivante doit être pré-remplie avec le forfait de l'élève
          // (cours/semaine × 4), sinon elle s'ouvre à 0 cours. Repli sur 8.
          lessons: {
            create: Array.from(
              { length: student.lessonsPerWeek && student.lessonsPerWeek > 0 ? student.lessonsPerWeek * 4 : 8 },
              (_, i) => ({ tenantId: existing.tenantId, number: i + 1, status: "PENDING" as const }),
            ),
          },
        },
        update: { paymentRequestedAt: closingAt },
        include: {
          student: { select: { id: true, firstName: true, lastName: true } },
          teacher: { select: { id: true, name: true } },
          lessons: { orderBy: { number: "asc" } },
        },
      })
      nextSessionForResponse = nextSession
      // Colonne M du tableau de bord : « LE DIRECTEUR GERE CET ELEVE ». Le
      // directeur encaisse ces élèves lui-même, hors de l'application : aucune
      // demande de paiement, aucune ligne en attente, et aucune alerte
      // « e-mail manquant » — ces fiches n'ont volontairement pas d'adresse.
      // La session suivante, elle, s'ouvre normalement : les cours continuent.
      if (isDirectorManagedPayer(student.payerName)) {
        return NextResponse.json({ ...updated, nextSession: nextSessionForResponse })
      }
      const amount = student.monthlyFee || 0
      if (amount <= 0) {
        const missing = missingForfaitFields(student)
        await alertPaymentRequestFailed(alertContext, [
          { code: "NO_AMOUNT" },
          ...(missing.length > 0 ? [{ code: "NO_FORFAIT" as const, missing }] : []),
        ])
        return NextResponse.json({ ...updated, nextSession: nextSessionForResponse })
      }
      const requestData = {
        amount,
        dueDate: closingAt,
        month: closingAt.getMonth() + 1,
        year: closingAt.getFullYear(),
        status: contactEmail ? "EMAIL_SENT" : "EXPECTED",
        method: paymentMethodFromStudent(student.paymentType),
        source: "MANUAL",
        lessonSessionId: nextSession.id,
        sessionNumber: nextSession.number,
        expectedAmount: amount,
        expectedPayerName: student.payerName,
        emailSentAt: contactEmail ? closingAt : null,
        notes: contactEmail
          ? `Demande de paiement envoyée pour la session ${nextSession.number}, après fin de la session ${updated.number}.`
          : `Demande de paiement créée pour la session ${nextSession.number}, sans email élève renseigné.`,
      }
      const existingPaymentRequest = await prisma.payment.findFirst({
        where: {
          tenantId: existing.tenantId,
          lessonSessionId: nextSession.id,
          status: { in: [...PAYMENT_AWAITING_STATUSES] },
        },
        select: { id: true },
      })
      if (existingPaymentRequest) {
        await prisma.payment.update({
          where: { id: existingPaymentRequest.id },
          data: requestData,
        })
      } else {
        await prisma.payment.create({
          data: {
            tenantId: existing.tenantId,
            studentId: existing.studentId,
            ...requestData,
          },
        })
      }
    }

    if (student && !contactEmail) {
      await alertPaymentRequestFailed(alertContext, [{ code: "NO_EMAIL" }])
    } else if (student && contactEmail) {
      const html = sessionEndEmailHtml({
        studentName,
        teacherName,
        subject: existing.subject,
        completedSessionNumber: updated.number,
        requestedSessionNumber,
        amount: String(student.monthlyFee || 0),
        paypalLink: PAYPAL_LINK,
        paypalEmail: PAYPAL_EMAIL,
        whatsappLink: WHATSAPP_LINK,
        comptaEmail: COMPTA_EMAIL,
      })
      const sent = await sendComptaMail({
        to: contactEmail,
        subject: `Demande de paiement — Session ${requestedSessionNumber} — ${existing.subject}`,
        html,
      }).catch((err) => {
        console.error("[mail] Erreur envoi demande de paiement:", err)
        return { ok: false as const, reason: err instanceof Error ? err.message : "erreur SMTP" }
      })
      if (!sent.ok) {
        const detail = "reason" in sent && sent.reason === "no_compta_config"
          ? "adresse de comptabilité non configurée"
          : "reason" in sent && sent.reason ? String(sent.reason) : "erreur SMTP"
        await alertPaymentRequestFailed(alertContext, [{ code: "SEND_FAILED", detail }])
      } else {
        await alertPaymentAmountMismatch(alertContext, student)
      }
    }
  }

  await syncStudentGoogleContact(existing.studentId).catch((error) => {
    console.error("[contacts] session update sync failed:", error)
  })

  return NextResponse.json(nextSessionForResponse ? { ...updated, nextSession: nextSessionForResponse } : updated)
})

export const DELETE = wrap(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = session.user
  if (user.role === "TEACHER") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const { id } = await params

  const existing = await prisma.lessonSession.findFirst({
    where: { id, tenantId: user.tenantId },
    select: { id: true, studentId: true },
  })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  // libSQL n'applique pas les cascades : on supprime explicitement les cours,
  // et on dissocie (sans supprimer) les paiements liés pour préserver la compta.
  await prisma.$transaction([
    prisma.lesson.deleteMany({ where: { sessionId: id } }),
    prisma.payment.updateMany({ where: { lessonSessionId: id, tenantId: user.tenantId }, data: { lessonSessionId: null } }),
    prisma.lessonSession.delete({ where: { id } }),
  ])
  await syncStudentGoogleContact(existing.studentId).catch((error) => {
    console.error("[contacts] session delete sync failed:", error)
  })
  return NextResponse.json({ ok: true })
})
