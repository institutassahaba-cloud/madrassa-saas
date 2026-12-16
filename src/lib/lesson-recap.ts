// Sourates du Coran et récapitulatif du parcours d'un élève à partir du
// contenu libre saisi dans le cahier (« Sourate An-Nasr », « révision jusqu'à
// Annasr », « Leçon 5 »…). Aucune donnée n'est stockée en plus : tout est
// déduit du champ `content` des cours.

export interface Surah {
  number: number
  name: string
  /** Autres écritures courantes (sans article), utilisées pour la détection. */
  aliases?: string[]
}

export const SURAHS: Surah[] = [
  { number: 1, name: "Al-Fatiha", aliases: ["fatiha", "fatihah", "fatiah"] },
  { number: 2, name: "Al-Baqara", aliases: ["baqarah", "baqara", "bakara"] },
  { number: 3, name: "Al-Imran", aliases: ["imran", "aliimran", "alimran"] },
  { number: 4, name: "An-Nisa", aliases: ["nisa", "nissa"] },
  { number: 5, name: "Al-Ma'ida", aliases: ["maida", "maidah"] },
  { number: 6, name: "Al-An'am", aliases: ["anam", "anaam"] },
  { number: 7, name: "Al-A'raf", aliases: ["araf"] },
  { number: 8, name: "Al-Anfal", aliases: ["anfal"] },
  { number: 9, name: "At-Tawba", aliases: ["tawbah", "tawba", "tauba"] },
  { number: 10, name: "Yunus", aliases: ["younous", "younes"] },
  { number: 11, name: "Hud", aliases: ["houd"] },
  { number: 12, name: "Yusuf", aliases: ["youssouf", "yousouf", "yusuf"] },
  { number: 13, name: "Ar-Ra'd", aliases: ["rad", "raad"] },
  { number: 14, name: "Ibrahim" },
  { number: 15, name: "Al-Hijr", aliases: ["hijr"] },
  { number: 16, name: "An-Nahl", aliases: ["nahl"] },
  { number: 17, name: "Al-Isra", aliases: ["isra"] },
  { number: 18, name: "Al-Kahf", aliases: ["kahf"] },
  { number: 19, name: "Maryam", aliases: ["mariam"] },
  { number: 20, name: "Ta-Ha", aliases: ["taha"] },
  { number: 21, name: "Al-Anbiya", aliases: ["anbiya"] },
  { number: 22, name: "Al-Hajj", aliases: ["hajj", "haj"] },
  { number: 23, name: "Al-Mu'minun", aliases: ["muminun", "mouminoun", "mouminun"] },
  { number: 24, name: "An-Nur", aliases: ["nur"] },
  { number: 25, name: "Al-Furqan", aliases: ["furqan", "fourqan"] },
  { number: 26, name: "Ash-Shu'ara", aliases: ["shuara", "chouara", "shouara"] },
  { number: 27, name: "An-Naml", aliases: ["naml"] },
  { number: 28, name: "Al-Qasas", aliases: ["qasas"] },
  { number: 29, name: "Al-Ankabut", aliases: ["ankabut", "ankabout"] },
  { number: 30, name: "Ar-Rum", aliases: ["rum", "roum"] },
  { number: 31, name: "Luqman", aliases: ["louqman", "lukman"] },
  { number: 32, name: "As-Sajda", aliases: ["sajda", "sajdah"] },
  { number: 33, name: "Al-Ahzab", aliases: ["ahzab"] },
  { number: 34, name: "Saba" },
  { number: 35, name: "Fatir" },
  { number: 36, name: "Ya-Sin", aliases: ["yasin", "yassin", "yasine", "yassine"] },
  { number: 37, name: "As-Saffat", aliases: ["saffat"] },
  { number: 38, name: "Sad" },
  { number: 39, name: "Az-Zumar", aliases: ["zumar", "zoumar"] },
  { number: 40, name: "Ghafir" },
  { number: 41, name: "Fussilat", aliases: ["foussilat"] },
  { number: 42, name: "Ash-Shura", aliases: ["shura", "choura", "shoura"] },
  { number: 43, name: "Az-Zukhruf", aliases: ["zukhruf", "zoukhrouf"] },
  { number: 44, name: "Ad-Dukhan", aliases: ["dukhan", "doukhan"] },
  { number: 45, name: "Al-Jathiya", aliases: ["jathiya", "jathiyah"] },
  { number: 46, name: "Al-Ahqaf", aliases: ["ahqaf"] },
  { number: 47, name: "Muhammad", aliases: ["mouhammad"] },
  { number: 48, name: "Al-Fath", aliases: ["fath"] },
  { number: 49, name: "Al-Hujurat", aliases: ["hujurat", "houjourat"] },
  { number: 50, name: "Qaf" },
  { number: 51, name: "Adh-Dhariyat", aliases: ["dhariyat", "dariyat", "zariyat"] },
  { number: 52, name: "At-Tur", aliases: ["tur", "tour"] },
  { number: 53, name: "An-Najm", aliases: ["najm"] },
  { number: 54, name: "Al-Qamar", aliases: ["qamar"] },
  { number: 55, name: "Ar-Rahman", aliases: ["rahman", "rahmane"] },
  { number: 56, name: "Al-Waqi'a", aliases: ["waqia", "waqiah", "waqiaa"] },
  { number: 57, name: "Al-Hadid", aliases: ["hadid"] },
  { number: 58, name: "Al-Mujadila", aliases: ["mujadila", "moujadila"] },
  { number: 59, name: "Al-Hashr", aliases: ["hashr", "hachr"] },
  { number: 60, name: "Al-Mumtahana", aliases: ["mumtahana", "moumtahana", "mumtahina"] },
  { number: 61, name: "As-Saff", aliases: ["saff"] },
  { number: 62, name: "Al-Jumu'a", aliases: ["jumua", "joumoua", "jumuah"] },
  { number: 63, name: "Al-Munafiqun", aliases: ["munafiqun", "mounafiqoun"] },
  { number: 64, name: "At-Taghabun", aliases: ["taghabun", "taghaboun"] },
  { number: 65, name: "At-Talaq", aliases: ["talaq"] },
  { number: 66, name: "At-Tahrim", aliases: ["tahrim"] },
  { number: 67, name: "Al-Mulk", aliases: ["mulk", "moulk"] },
  { number: 68, name: "Al-Qalam", aliases: ["qalam"] },
  { number: 69, name: "Al-Haqqa", aliases: ["haqqa", "haqqah", "haqa"] },
  { number: 70, name: "Al-Ma'arij", aliases: ["maarij"] },
  { number: 71, name: "Nuh", aliases: ["nouh"] },
  { number: 72, name: "Al-Jinn", aliases: ["jinn", "djinn"] },
  { number: 73, name: "Al-Muzzammil", aliases: ["muzzammil", "mouzzammil", "muzammil"] },
  { number: 74, name: "Al-Muddaththir", aliases: ["muddaththir", "muddathir", "moudathir", "mouddaththir"] },
  { number: 75, name: "Al-Qiyama", aliases: ["qiyama", "qiyamah"] },
  { number: 76, name: "Al-Insan", aliases: ["insan"] },
  { number: 77, name: "Al-Mursalat", aliases: ["mursalat", "moursalat"] },
  { number: 78, name: "An-Naba", aliases: ["naba", "nabaa"] },
  { number: 79, name: "An-Nazi'at", aliases: ["naziat", "naziaat"] },
  { number: 80, name: "Abasa" },
  { number: 81, name: "At-Takwir", aliases: ["takwir"] },
  { number: 82, name: "Al-Infitar", aliases: ["infitar"] },
  { number: 83, name: "Al-Mutaffifin", aliases: ["mutaffifin", "moutaffifin", "mutafifin"] },
  { number: 84, name: "Al-Inshiqaq", aliases: ["inshiqaq", "inchiqaq"] },
  { number: 85, name: "Al-Buruj", aliases: ["buruj", "bourouj"] },
  { number: 86, name: "At-Tariq", aliases: ["tariq"] },
  { number: 87, name: "Al-A'la", aliases: ["ala", "aala"] },
  { number: 88, name: "Al-Ghashiya", aliases: ["ghashiya", "ghachiya", "ghashiyah"] },
  { number: 89, name: "Al-Fajr", aliases: ["fajr"] },
  { number: 90, name: "Al-Balad", aliases: ["balad"] },
  { number: 91, name: "Ash-Shams", aliases: ["shams", "chams"] },
  { number: 92, name: "Al-Layl", aliases: ["layl", "lail", "leil"] },
  { number: 93, name: "Ad-Duha", aliases: ["duha", "douha", "doha"] },
  { number: 94, name: "Ash-Sharh", aliases: ["sharh", "charh", "inshirah", "inchirah"] },
  { number: 95, name: "At-Tin", aliases: ["tin", "tine"] },
  { number: 96, name: "Al-Alaq", aliases: ["alaq"] },
  { number: 97, name: "Al-Qadr", aliases: ["qadr"] },
  { number: 98, name: "Al-Bayyina", aliases: ["bayyina", "bayyinah", "bayina"] },
  { number: 99, name: "Az-Zalzala", aliases: ["zalzala", "zalzalah", "zilzal"] },
  { number: 100, name: "Al-Adiyat", aliases: ["adiyat", "aadiyat"] },
  { number: 101, name: "Al-Qari'a", aliases: ["qaria", "qariah"] },
  { number: 102, name: "At-Takathur", aliases: ["takathur", "takathour", "takatur"] },
  { number: 103, name: "Al-Asr", aliases: ["asr"] },
  { number: 104, name: "Al-Humaza", aliases: ["humaza", "houmaza", "humazah"] },
  { number: 105, name: "Al-Fil", aliases: ["fil", "fiil"] },
  { number: 106, name: "Quraysh", aliases: ["quraish", "qouraych", "qoraich", "quraich", "koraich"] },
  { number: 107, name: "Al-Ma'un", aliases: ["maun", "maoun"] },
  { number: 108, name: "Al-Kawthar", aliases: ["kawthar", "kawtar", "kaouthar", "kawsar"] },
  { number: 109, name: "Al-Kafirun", aliases: ["kafirun", "kafiroun", "kafiroune"] },
  { number: 110, name: "An-Nasr", aliases: ["nasr"] },
  { number: 111, name: "Al-Masad", aliases: ["masad", "lahab"] },
  { number: 112, name: "Al-Ikhlas", aliases: ["ikhlas", "ikhlass"] },
  { number: 113, name: "Al-Falaq", aliases: ["falaq"] },
  { number: 114, name: "An-Nas", aliases: ["nas", "naas"] },
]

/** Juz 'Amma (sourates 78 à 114), le bloc le plus souvent appris en premier. */
export const JUZ_AMMA = SURAHS.filter((s) => s.number >= 78)

const ARTICLE = /^(al|an|at|ad|ar|as|ash|az|adh|ath|ach|el|aj)(?=[a-z]{3,})/

function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
}

/** Clé de comparaison d'un nom de sourate : sans accent, ponctuation ni article. */
export function surahKey(raw: string): string {
  return fold(raw).replace(/[^a-z]/g, "").replace(ARTICLE, "")
}

const SURAH_BY_KEY = (() => {
  const map = new Map<string, Surah>()
  for (const surah of SURAHS) {
    const keys = [surahKey(surah.name), fold(surah.name).replace(/[^a-z]/g, ""), ...(surah.aliases ?? [])]
    for (const key of keys) if (key.length >= 3 && !map.has(key)) map.set(key, surah)
  }
  return map
})()

// Mots français qui ressemblent à un nom de sourate sans en être un.
const AMBIGUOUS_ALONE = new Set(["sad", "saba", "ala", "tin", "tour", "fil", "nur", "rum", "haj", "rad", "nas", "asr", "tur"])

/**
 * Sourates mentionnées dans un texte libre, dans l'ordre du Mushaf.
 * Les noms courts et ambigus (« fil », « tour », « nas »…) ne comptent que s'ils
 * portent l'article (« An-Nas ») ou suivent le mot « sourate ».
 */
export function extractSurahs(text: string | null | undefined): Surah[] {
  if (!text) return []
  // « An-Nas », « Al-Ma'ida », « Ta-Ha » : le trait d'union et l'apostrophe collent.
  const tokens = fold(text).replace(/['’‘`ʿʾ-]/g, "").split(/[^a-z]+/).filter(Boolean)
  const found = new Map<number, Surah>()

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    const previous = tokens[i - 1]
    const afterSourate = previous === "sourate" || previous === "sourates" || previous === "surah" || previous === "sura"

    // « an nas », « al fil » : article séparé du nom.
    const isArticle = /^(al|an|at|ad|ar|as|ash|az|adh|ath|ach|el|aj)$/.test(token)
    if (isArticle && tokens[i + 1]) {
      const surah = SURAH_BY_KEY.get(tokens[i + 1]) ?? SURAH_BY_KEY.get(token + tokens[i + 1])
      if (surah) {
        found.set(surah.number, surah)
        i++
        continue
      }
    }

    const hadArticle = ARTICLE.test(token)
    const key = token.replace(ARTICLE, "")
    const surah = SURAH_BY_KEY.get(key) ?? SURAH_BY_KEY.get(token)
    if (!surah) continue
    if (AMBIGUOUS_ALONE.has(key) && !hadArticle && !afterSourate) continue
    found.set(surah.number, surah)
  }

  return [...found.values()].sort((a, b) => a.number - b.number)
}

/** Ajoute des sourates au contenu d'un cours sans les doubler. */
export function appendSurahsToContent(content: string, surahs: Surah[]): string {
  const already = new Set(extractSurahs(content).map((s) => s.number))
  const toAdd = surahs.filter((s) => !already.has(s.number))
  if (toAdd.length === 0) return content
  const trimmed = content.trim()
  // Le contenu finit déjà par une liste « Sourate(s) X, Y » : on la prolonge.
  const tail = trimmed.match(/^(.*?)Sourates? ([^,;.]+(?:, [^,;.]+)*)$/)
  if (tail) {
    const items = tail[2].split(", ")
    const listed = extractSurahs(`sourate ${items.join(" sourate ")}`)
    if (listed.length === items.length) {
      const names = [...items, ...toAdd.map((s) => s.name)]
      return `${tail[1]}Sourates ${names.join(", ")}`
    }
  }
  const label = toAdd.length === 1 ? `Sourate ${toAdd[0].name}` : `Sourates ${toAdd.map((s) => s.name).join(", ")}`
  if (!trimmed) return label
  return `${trimmed.replace(/[,;.\s]+$/, "")}, ${label}`
}

/** « Leçon 5 » → « Leçon 6 » ; null si le contenu ne finit pas par un nombre. */
export function nextNumberedContent(content: string | null | undefined): string | null {
  if (!content) return null
  const match = content.trim().match(/^(.*?)(\d+)(\D{0,3})$/)
  if (!match) return null
  const [, prefix, num, suffix] = match
  if (!prefix.trim()) return null
  return `${prefix}${Number(num) + 1}${suffix}`
}

/** Les dates arrivent en chaîne (JSON) ou en Date (props serveur). */
export type LessonDate = string | Date | null

function toTime(date: LessonDate): number {
  if (!date) return 0
  const t = new Date(date).getTime()
  return Number.isFinite(t) ? t : 0
}

export interface RecapLesson {
  content: string | null
  date: LessonDate
  status: string
  number: number
  sessionNumber: number
  subject: string
}

export interface RecapSurah {
  surah: Surah
  times: number
  lastDate: LessonDate
}

export interface StudentRecap {
  surahs: RecapSurah[]
  entries: RecapLesson[]
}

/**
 * Parcours d'un élève : sourates vues (ordre du Mushaf) et liste chronologique
 * des contenus de cours. Les cours marqués absents sont exclus.
 */
export function buildStudentRecap(lessons: RecapLesson[]): StudentRecap {
  const entries = lessons
    .filter((l) => l.status !== "ABSENT" && l.content && l.content.trim())
    .sort((a, b) => {
      const da = toTime(a.date)
      const db = toTime(b.date)
      if (da !== db) return da - db
      if (a.sessionNumber !== b.sessionNumber) return a.sessionNumber - b.sessionNumber
      return a.number - b.number
    })

  const bySurah = new Map<number, RecapSurah>()
  for (const entry of entries) {
    for (const surah of extractSurahs(entry.content)) {
      const current = bySurah.get(surah.number) ?? { surah, times: 0, lastDate: null }
      current.times += 1
      if (entry.date && toTime(entry.date) > toTime(current.lastDate)) current.lastDate = entry.date
      bySurah.set(surah.number, current)
    }
  }

  return {
    surahs: [...bySurah.values()].sort((a, b) => a.surah.number - b.surah.number),
    entries,
  }
}

/** Contenus déjà saisis, du plus récent au plus ancien, sans doublon. */
export function recentContents(lessons: { content: string | null; date: LessonDate }[], limit = 6): string[] {
  const sorted = [...lessons]
    .filter((l) => l.content && l.content.trim())
    .sort((a, b) => toTime(b.date) - toTime(a.date))
  const seen = new Set<string>()
  const out: string[] = []
  for (const lesson of sorted) {
    const text = lesson.content!.trim()
    const key = fold(text)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(text)
    if (out.length >= limit) break
  }
  return out
}
