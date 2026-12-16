"use client"

import { useMemo, useState } from "react"
import { BookOpen, ChevronDown, ChevronUp, Copy, History, Check } from "lucide-react"
import {
  SURAHS,
  appendSurahsToContent,
  buildStudentRecap,
  extractSurahs,
  nextNumberedContent,
  recentContents,
  type LessonDate,
  type RecapLesson,
} from "@/lib/lesson-recap"

/** Matières où le sélecteur de sourates est ouvert d'office. */
function isQuranSubject(subject: string | null | undefined) {
  return Boolean(subject && /coran|quran|tajwid|hifz|tahfiz/i.test(subject))
}

/**
 * Raccourcis sous le champ « Contenu du cours » : un clic ajoute une sourate,
 * reprend un contenu déjà saisi ou passe à la leçon suivante.
 */
export function LessonQuickAdd({
  content,
  onChange,
  subject,
  history,
}: {
  content: string
  onChange: (next: string) => void
  subject: string | null | undefined
  /** Cours déjà saisis pour cet élève (ou cette classe), toutes sessions confondues. */
  history: { content: string | null; date: LessonDate }[]
}) {
  const [showSurahs, setShowSurahs] = useState(isQuranSubject(subject))
  const [query, setQuery] = useState("")

  const recent = useMemo(() => recentContents(history, 5), [history])
  const next = nextNumberedContent(recent[0])
  const suggestions = [...(next ? [next] : []), ...recent].filter((text) => text.trim() !== content.trim())
  const inContent = new Set(extractSurahs(content).map((s) => s.number))

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return SURAHS
    if (/^\d+$/.test(q)) return SURAHS.filter((s) => String(s.number).startsWith(q))
    return SURAHS.filter((s) => s.name.toLowerCase().includes(q) || s.aliases?.some((a) => a.includes(q)))
  }, [query])

  // Juz 'Amma en tête : c'est ce que la plupart des élèves apprennent d'abord.
  const ordered = query.trim() ? filtered : [...filtered.filter((s) => s.number >= 78).reverse(), ...filtered.filter((s) => s.number < 78)]

  return (
    <div className="space-y-2">
      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="flex items-center gap-1 text-[11px] text-gray-400">
            <History className="h-3 w-3" /> Déjà fait :
          </span>
          {suggestions.slice(0, 5).map((text, i) => (
            <button
              key={`${i}:${text}`}
              type="button"
              onClick={() => onChange(text)}
              className={`max-w-[16rem] truncate rounded-full border px-2 py-1 text-[11px] sm:py-0.5 ${
                i === 0 && next ? "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100" : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
              title={i === 0 && next ? "Leçon suivante" : "Reprendre ce contenu"}
            >
              {i === 0 && next ? `→ ${text}` : text}
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => setShowSurahs((v) => !v)}
        className="flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-800"
      >
        <BookOpen className="h-3 w-3" /> Sourates en un clic
        {showSurahs ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>

      {showSurahs && (
        <div className="space-y-1.5 rounded-lg border border-emerald-100 bg-emerald-50/50 p-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Chercher une sourate (nom ou numéro)…"
            className="h-8 w-full rounded-md border border-emerald-200 bg-white px-2 text-xs sm:h-7"
          />
          <div className="flex max-h-36 flex-wrap gap-1 overflow-y-auto">
            {ordered.map((surah) => {
              const added = inContent.has(surah.number)
              return (
                <button
                  key={surah.number}
                  type="button"
                  disabled={added}
                  onClick={() => onChange(appendSurahsToContent(content, [surah]))}
                  className={`rounded-full border px-2 py-1 text-[11px] sm:py-0.5 ${
                    added
                      ? "cursor-default border-emerald-500 bg-emerald-500 text-white"
                      : "border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-100"
                  }`}
                  title={added ? "Déjà dans le contenu" : `Ajouter la sourate ${surah.name}`}
                >
                  <span className="opacity-60">{surah.number}.</span> {surah.name}
                </button>
              )
            })}
            {ordered.length === 0 && <span className="text-[11px] text-gray-400">Aucune sourate trouvée.</span>}
          </div>
        </div>
      )}
    </div>
  )
}

function formatDate(date: LessonDate) {
  if (!date) return "—"
  return new Date(date).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit" })
}

/** Récapitulatif du parcours : sourates vues et contenu de chaque cours. */
export function StudentRecapPanel({ studentName, lessons }: { studentName: string; lessons: RecapLesson[] }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const recap = useMemo(() => buildStudentRecap(lessons), [lessons])

  if (recap.entries.length === 0) return null

  async function copyRecap() {
    const lines = [`Parcours de ${studentName}`]
    if (recap.surahs.length > 0) {
      lines.push("", `Sourates travaillées (${recap.surahs.length}) :`, recap.surahs.map((s) => `${s.surah.number}. ${s.surah.name}`).join(", "))
    }
    lines.push("", "Cours :")
    for (const e of recap.entries) lines.push(`${formatDate(e.date)} · ${e.subject} · ${e.content}`)
    try {
      await navigator.clipboard.writeText(lines.join("\n"))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Presse-papiers refusé (http, navigateur ancien) : rien à faire.
    }
  }

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-emerald-800"
      >
        <BookOpen className="h-3.5 w-3.5" />
        Récap du parcours
        <span className="font-normal text-emerald-700/70">
          · {recap.entries.length} cours{recap.surahs.length > 0 && ` · ${recap.surahs.length} sourate${recap.surahs.length > 1 ? "s" : ""}`}
        </span>
        <span className="ml-auto">{open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}</span>
      </button>

      {open && (
        <div className="space-y-3 border-t border-emerald-100 px-3 py-3">
          {recap.surahs.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-gray-500">Sourates travaillées</p>
              <div className="flex flex-wrap gap-1">
                {recap.surahs.map(({ surah, times, lastDate }) => (
                  <span
                    key={surah.number}
                    className="rounded-full bg-emerald-500 px-2 py-0.5 text-[11px] text-white"
                    title={`${times} cours · dernier le ${formatDate(lastDate)}`}
                  >
                    {surah.number}. {surah.name}{times > 1 && <span className="opacity-75"> ×{times}</span>}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1">
            <p className="text-[11px] font-medium text-gray-500">Cours (du plus ancien au plus récent)</p>
            <ul className="max-h-60 space-y-0.5 overflow-y-auto text-xs">
              {recap.entries.map((e, i) => (
                <li key={i} className="flex gap-2">
                  <span className="w-16 shrink-0 tabular-nums text-gray-400">{formatDate(e.date)}</span>
                  <span className="w-20 shrink-0 truncate text-gray-400" title={e.subject}>S{e.sessionNumber} · C{e.number}</span>
                  <span className="min-w-0 flex-1 text-gray-700">{e.content}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={copyRecap}
            className="flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-900"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copié" : "Copier le récap (pour l'envoyer aux parents)"}
          </button>
        </div>
      )}
    </div>
  )
}
