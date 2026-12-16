import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { wrap } from "@/lib/api"
import { generatePassword } from "@/lib/mail"

// Réinitialisation d'un mot de passe par le directeur, sans e-mail : un mot de
// passe provisoire est généré, renvoyé UNE seule fois pour être transmis à la
// personne (WhatsApp, oral…), et elle devra le changer à sa prochaine connexion.
export const POST = wrap(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = session.user
  if (user.role !== "DIRECTOR") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  if (id === user.id) {
    return NextResponse.json({ error: "Changez votre propre mot de passe depuis « Mot de passe »." }, { status: 400 })
  }

  const target = await prisma.user.findFirst({
    where: { id, tenantId: user.tenantId },
    select: { id: true, email: true },
  })
  if (!target) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 })

  const tempPassword = generatePassword(10)
  await prisma.user.update({
    where: { id: target.id },
    data: { password: await bcrypt.hash(tempPassword, 12), mustChangePassword: true },
  })
  // Les anciens liens « mot de passe oublié » de ce compte ne servent plus.
  await prisma.verificationToken.deleteMany({ where: { identifier: target.id } })

  return NextResponse.json({ ok: true, login: target.email, tempPassword })
})
