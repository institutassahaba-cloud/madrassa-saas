import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { scanPaymentEmails } from "@/lib/payment-email-reader"
import { ensurePaymentMatchLabelColumn, ensurePaymentMatchReferenceColumn } from "@/lib/payment-match-schema"
import { wrap } from "@/lib/api"

// Le scan s'arrête de lui-même avant la limite et indique s'il reste des
// e-mails : il suffit alors de relancer.
export const maxDuration = 60
const SCAN_BUDGET_MS = 50 * 1000

function parseDate(value: unknown) {
  if (typeof value !== "string" || !value.trim()) return null
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  date.setHours(0, 0, 0, 0)
  return date
}

export const POST = wrap(async (req: Request) => {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
  if (!["DIRECTOR", "SECRETARY"].includes(session.user.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 })
  }

  try {
    const body = await req.json().catch(() => ({}))
    const payerName = typeof body.payerName === "string" ? body.payerName.trim() : ""
    const dateFrom = parseDate(body.dateFrom)
    const dateTo = parseDate(body.dateTo)
    if (!payerName && dateFrom && dateTo && dateTo < dateFrom) {
      return NextResponse.json({ error: "La date de fin doit être après la date de début." }, { status: 400 })
    }
    if (payerName && payerName.length < 3) {
      return NextResponse.json({ error: "Entrez au moins 3 lettres du nom recherché." }, { status: 400 })
    }

    await ensurePaymentMatchLabelColumn()
    await ensurePaymentMatchReferenceColumn()
    const deadline = Date.now() + SCAN_BUDGET_MS
    // Recherche par nom : balaye toute la boîte pour ce payeur, sans borne de date.
    const result = payerName
      ? await scanPaymentEmails(session.user.tenantId, {
        requireEnabled: false,
        manualImport: true,
        payerQuery: payerName,
        deadline,
      })
      : dateFrom || dateTo
      ? await scanPaymentEmails(session.user.tenantId, {
        requireEnabled: false,
        startedAt: dateFrom,
        endedAt: dateTo,
        manualImport: true,
        deadline,
      })
      : await scanPaymentEmails(session.user.tenantId, { deadline, skipKnown: true })
    if ("busy" in result && result.busy) {
      return NextResponse.json({ error: result.error }, { status: 409 })
    }
    return NextResponse.json(result)
  } catch (error) {
    console.error("[gmail] scan failed:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lecture Gmail impossible." },
      { status: 500 },
    )
  }
})
