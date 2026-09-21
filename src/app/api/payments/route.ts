import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { sendPaymentThanks } from "@/lib/payment-thanks"
import { recordSessionPayment } from "@/lib/payment-settlement"
import { shouldSendThanks } from "@/lib/payment-settlement-rules"
import { wrap } from "@/lib/api"

type ManualAllocationInput = {
  studentId: string
  teacherId: string
  lessonSessionId: string
  amount: number
  amountOverrideReason?: string
}

type ValidatedManualAllocation = {
  item: ManualAllocationInput
  amount: number
  lessonSession: {
    id: string
    number: number
    subject: string
    teacher: { name: string | null }
    student: {
      firstName: string
      lastName: string
      email: string | null
      monthlyFee: number
      payerName: string | null
    }
  }
}

export const GET = wrap(async () => {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const tenantId = (session.user).tenantId

  const payments = await prisma.payment.findMany({
    where: { tenantId },
    include: { student: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json(payments)
})

export const POST = wrap(async (req: Request) => {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = session.user
  if (user.role === "TEACHER") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const body = await req.json()
  if (Array.isArray(body.allocations)) {
    const allocations = body.allocations as ManualAllocationInput[]
    if (allocations.length === 0) return NextResponse.json({ error: "Ajoutez au moins une session à valider." }, { status: 400 })
    if (!body.paidDate || !body.method) {
      return NextResponse.json({ error: "Date et moyen de paiement requis." }, { status: 400 })
    }
    if (!["Virement", "PayPal"].includes(body.method)) {
      return NextResponse.json({ error: "Moyen de paiement invalide." }, { status: 400 })
    }

    const paidDate = new Date(body.paidDate)
    const paymentMonth = paidDate.getMonth() + 1
    const paymentYear = paidDate.getFullYear()
    const validated: ValidatedManualAllocation[] = []

    for (const item of allocations) {
      const amount = Number(item.amount)
      if (!item.studentId || !item.teacherId || !item.lessonSessionId || Number.isNaN(amount) || amount <= 0) {
        return NextResponse.json({ error: "Chaque ligne doit contenir professeur, élève, session et montant." }, { status: 400 })
      }

      const lessonSession = await prisma.lessonSession.findFirst({
        where: {
          id: item.lessonSessionId,
          tenantId: user.tenantId,
          studentId: item.studentId,
          teacherId: item.teacherId,
        },
        include: {
          teacher: { select: { name: true } },
          student: { select: { firstName: true, lastName: true, email: true, monthlyFee: true, payerName: true } },
        },
      })
      if (!lessonSession) return NextResponse.json({ error: "Une session sélectionnée est introuvable." }, { status: 404 })
      if (amount !== lessonSession.student.monthlyFee && !item.amountOverrideReason) {
        return NextResponse.json({ error: "La raison de modification du montant est requise sur chaque ligne modifiée." }, { status: 400 })
      }
      validated.push({ item, amount, lessonSession })
    }

    const createdPayments = await prisma.$transaction(async (tx) => {
      const payments = []
      for (const { item, amount, lessonSession } of validated) {
        const now = new Date()
        const invoiceNumber = `FAC-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
        // Referme la demande de paiement de la session plutôt que de la doubler.
        const recorded = await recordSessionPayment(tx, {
          tenantId: user.tenantId,
          studentId: item.studentId,
          lessonSessionId: lessonSession.id,
          fields: {
            amount,
            method: body.method || null,
            month: paymentMonth,
            year: paymentYear,
            reference: body.reference || null,
            paidDate,
            notes: item.amountOverrideReason || null,
            dueDate: new Date(paymentYear, paymentMonth - 1, 5),
            invoiceNumber,
            source: "MANUAL",
            sessionNumber: lessonSession.number,
            expectedAmount: lessonSession.student.monthlyFee,
            receivedAmount: amount,
            expectedPayerName: lessonSession.student.payerName,
            confirmedAt: new Date(),
          },
        })
        payments.push(recorded)
      }
      return payments
    })

    for (let index = 0; index < createdPayments.length; index += 1) {
      const { payment, previousStatus } = createdPayments[index]
      const lessonSession = validated[index].lessonSession
      if (!shouldSendThanks(previousStatus)) continue
      sendPaymentThanks({
        studentEmail: lessonSession.student.email,
        studentName: `${lessonSession.student.firstName} ${lessonSession.student.lastName}`,
        teacherName: lessonSession.teacher.name,
        subject: lessonSession.subject,
        amount: payment.amount,
        paidDate: payment.paidDate,
        method: payment.method,
      }).catch((err) => console.error("[mail] Erreur envoi remerciement paiement:", err))
    }

    return NextResponse.json({ ok: true, paymentCount: createdPayments.length }, { status: 201 })
  }

  const amount = Number(body.amount)
  if (!body.studentId || !body.lessonSessionId || !body.paidDate || !body.method || Number.isNaN(amount)) {
    return NextResponse.json({ error: "Élève, session, date, moyen et montant requis." }, { status: 400 })
  }
  if (!["Virement", "PayPal"].includes(body.method)) {
    return NextResponse.json({ error: "Moyen de paiement invalide." }, { status: 400 })
  }

  const lessonSession = await prisma.lessonSession.findFirst({
    where: {
      id: body.lessonSessionId,
      tenantId: user.tenantId,
      studentId: body.studentId,
      teacherId: body.teacherId,
    },
    include: {
      teacher: { select: { name: true } },
      student: { select: { firstName: true, lastName: true, email: true, monthlyFee: true, payerName: true } },
    },
  })
  if (!lessonSession) return NextResponse.json({ error: "Session introuvable pour ce professeur et cet élève." }, { status: 404 })
  if (amount !== lessonSession.student.monthlyFee && !body.amountOverrideReason) {
    return NextResponse.json({ error: "La raison de modification du montant est requise." }, { status: 400 })
  }

  const paidDate = new Date(body.paidDate)
  const paymentMonth = paidDate.getMonth() + 1
  const paymentYear = paidDate.getFullYear()

  const now = new Date()
  const invoiceNumber = `FAC-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`

  const { payment, previousStatus } = await recordSessionPayment(prisma, {
    tenantId: user.tenantId,
    studentId: body.studentId,
    lessonSessionId: lessonSession.id,
    fields: {
      amount,
      method: body.method || null,
      month: paymentMonth,
      year: paymentYear,
      reference: body.reference || null,
      paidDate,
      notes: body.amountOverrideReason || null,
      dueDate: new Date(paymentYear, paymentMonth - 1, 5),
      invoiceNumber,
      source: "MANUAL",
      sessionNumber: lessonSession.number,
      expectedAmount: lessonSession.student.monthlyFee,
      receivedAmount: amount,
      expectedPayerName: lessonSession.student.payerName,
      confirmedAt: new Date(),
    },
  })
  if (shouldSendThanks(previousStatus)) sendPaymentThanks({
    studentEmail: lessonSession.student.email,
    studentName: `${lessonSession.student.firstName} ${lessonSession.student.lastName}`,
    teacherName: lessonSession.teacher.name,
    subject: lessonSession.subject,
    amount: payment.amount,
    paidDate: payment.paidDate,
    method: payment.method,
  }).catch((err) => console.error("[mail] Erreur envoi remerciement paiement:", err))
  return NextResponse.json(payment, { status: 201 })
})
