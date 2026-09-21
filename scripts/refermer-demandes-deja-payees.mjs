/**
 * Rattrapage : referme les demandes de paiement restées « en attente » alors que
 * la session a bien été encaissée sur une autre ligne.
 *
 * Ces doublons viennent de l'ancien comportement de la validation manuelle, qui
 * créait une seconde ligne au lieu de refermer la demande. Résultat : l'élève
 * restait dans le récap quotidien des professeurs et dans les retards de
 * paiement alors qu'il avait payé.
 *
 * La ligne en attente passe en REJECTED (ni « à encaisser », ni « encaissée ») :
 * elle sort des listes sans compter une seconde fois dans le chiffre d'affaires,
 * et garde la trace de la demande envoyée.
 *
 * Simulation (par défaut) :
 *   node scripts/refermer-demandes-deja-payees.mjs
 * Application réelle :
 *   node scripts/refermer-demandes-deja-payees.mjs --appliquer
 */
import { PrismaClient } from "@prisma/client"
import { PrismaLibSql } from "@prisma/adapter-libsql"

const APPLIQUER = process.argv.includes("--appliquer")
const AWAITING = ["EXPECTED", "EMAIL_SENT", "REMINDED", "PENDING"]
const PAID = ["CONFIRMED", "PAID"]

const prisma = new PrismaClient({
  adapter: new PrismaLibSql({ url: process.env.DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN }),
})

const enAttente = await prisma.payment.findMany({
  where: { status: { in: AWAITING }, lessonSessionId: { not: null } },
  select: {
    id: true, status: true, amount: true, sessionNumber: true, lessonSessionId: true, createdAt: true,
    student: { select: { firstName: true, lastName: true, displayName: true } },
  },
  orderBy: { createdAt: "asc" },
})

const aFermer = []
for (const demande of enAttente) {
  const encaisse = await prisma.payment.findFirst({
    where: { lessonSessionId: demande.lessonSessionId, status: { in: PAID }, id: { not: demande.id } },
    select: { id: true, paidDate: true, amount: true, source: true },
  })
  if (encaisse) aFermer.push({ demande, encaisse })
}

console.log(`${APPLIQUER ? "APPLICATION" : "SIMULATION"} — ${enAttente.length} demande(s) en attente examinée(s)\n`)
for (const { demande, encaisse } of aFermer) {
  const nom = demande.student.displayName || `${demande.student.firstName} ${demande.student.lastName}`
  const date = encaisse.paidDate ? new Date(encaisse.paidDate).toISOString().slice(0, 10) : "date inconnue"
  console.log(`  ${nom.padEnd(26)} session ${String(demande.sessionNumber ?? "?").padEnd(3)} ${String(demande.amount).padStart(6)} € — encaissé le ${date} (${encaisse.source})`)
}
console.log(`\n→ ${aFermer.length} demande(s) à refermer`)

if (!APPLIQUER) {
  console.log("\nAucune modification. Relancez avec --appliquer pour les refermer.")
} else {
  const note = `Doublon refermé le ${new Date().toISOString().slice(0, 10)} : l'encaissement est enregistré sur une autre ligne.`
  for (const { demande } of aFermer) {
    await prisma.payment.update({ where: { id: demande.id }, data: { status: "REJECTED", notes: note } })
  }
  console.log(`\n${aFermer.length} demande(s) refermée(s).`)
}

await prisma.$disconnect()
