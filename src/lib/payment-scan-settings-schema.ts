import { prisma } from "@/lib/prisma"

let paymentScanSettingsReady: Promise<void> | null = null

async function addColumn(sql: string) {
  await prisma.$executeRawUnsafe(sql).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error)
    if (/duplicate column|already exists/i.test(message)) return
    throw error
  })
}

export function ensurePaymentScanSettingsColumns() {
  paymentScanSettingsReady ??= Promise.all([
    addColumn('ALTER TABLE "TenantSettings" ADD COLUMN "paymentScanEnabled" BOOLEAN NOT NULL DEFAULT false'),
    addColumn('ALTER TABLE "TenantSettings" ADD COLUMN "paymentScanStartedAt" DATETIME'),
    // Santé du scan : dernier passage + dernière erreur (ex: Gmail « invalid_grant »)
    // pour afficher une alerte visible au lieu d'un échec silencieux.
    addColumn('ALTER TABLE "TenantSettings" ADD COLUMN "paymentScanLastRunAt" DATETIME'),
    addColumn('ALTER TABLE "TenantSettings" ADD COLUMN "paymentScanLastError" TEXT'),
    // Début manuel de la « période en cours » : quand le directeur pointe un
    // paiement précis comme départ. Null = calcul automatique (25 du mois, etc.).
    addColumn('ALTER TABLE "TenantSettings" ADD COLUMN "paymentPeriodStartAt" DATETIME'),
    // Verrou anti-chevauchement des scans Gmail (expire tout seul).
    addColumn('ALTER TABLE "TenantSettings" ADD COLUMN "paymentScanLockedUntil" DATETIME'),
  ]).then(() => undefined)

  return paymentScanSettingsReady
}
