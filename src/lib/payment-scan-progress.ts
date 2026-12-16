/**
 * Date à enregistrer comme « dernier passage » du scan Gmail automatique.
 *
 * - Scan complet : maintenant.
 * - Scan interrompu faute de temps : la date du dernier e-mail lu, pour que le
 *   passage suivant reprenne là au lieu de tout relire (avant, un scan coupé
 *   ne faisait jamais avancer la date et la fenêtre grossissait à chaque essai).
 * - Jamais de retour en arrière : null = garder la date précédente.
 */
export function nextScanCursor(input: {
  partial: boolean
  processedUntil: Date | null
  previous: Date | null
  now: Date
}): Date | null {
  if (!input.partial) return input.now
  const reached = input.processedUntil
  if (!reached) return null
  if (input.previous && reached <= input.previous) return null
  return reached
}
