import assert from "node:assert/strict"
import test from "node:test"
import {
  SURAHS, JUZ_AMMA, appendSurahsToContent, buildStudentRecap, extractSurahs, nextNumberedContent, recentContents,
} from "../src/lib/lesson-recap.ts"

const names = (text: string) => extractSurahs(text).map((s) => s.number)

test("les 114 sourates sont présentes et dans l'ordre", () => {
  assert.equal(SURAHS.length, 114)
  SURAHS.forEach((s, i) => assert.equal(s.number, i + 1))
  assert.equal(JUZ_AMMA.length, 37)
})

test("chaque nom de sourate inséré par le bouton est reconnu", () => {
  for (const surah of SURAHS) {
    assert.deepEqual(names(`Sourate ${surah.name}`), [surah.number], surah.name)
  }
})

test("les écritures libres du cahier sont reconnues", () => {
  assert.deepEqual(names("révision jusqu'à Annasr"), [110])
  assert.deepEqual(names("an nas, al falaq et al-ikhlas"), [112, 113, 114])
  assert.deepEqual(names("Sourate Yassine"), [36])
  assert.deepEqual(names("Sourate Yasin v. 1-12"), [36])
  assert.deepEqual(names("Ta-Ha et Al Ma'ida"), [5, 20])
})

test("les mots courants ne sont pas pris pour des sourates", () => {
  assert.deepEqual(names("tour de table, fil conducteur, sad"), [])
  assert.deepEqual(names("Leçon 5 tome 1 de Médine"), [])
  assert.deepEqual(names("sourate fil"), [105])
})

test("ajout des sourates sans doublon", () => {
  const [nas, falaq] = [SURAHS[113], SURAHS[112]]
  assert.equal(appendSurahsToContent("", [nas]), "Sourate An-Nas")
  assert.equal(appendSurahsToContent("Révision.", [falaq, nas]), "Révision, Sourates Al-Falaq, An-Nas")
  assert.equal(appendSurahsToContent("Sourate An-Nas", [nas]), "Sourate An-Nas")
  assert.equal(appendSurahsToContent("Sourate An-Nas", [falaq]), "Sourates An-Nas, Al-Falaq")
  assert.equal(appendSurahsToContent("Révision, Sourates An-Nas, Al-Ikhlas", [falaq]), "Révision, Sourates An-Nas, Al-Ikhlas, Al-Falaq")
  assert.equal(appendSurahsToContent("Sourate An-Nas v. 1-3", [falaq]), "Sourate An-Nas v. 1-3, Sourate Al-Falaq")
})

test("leçon suivante", () => {
  assert.equal(nextNumberedContent("Leçon 5"), "Leçon 6")
  assert.equal(nextNumberedContent("Tome 1 leçon 12."), "Tome 1 leçon 13.")
  assert.equal(nextNumberedContent("Sourate An-Nas"), null)
  assert.equal(nextNumberedContent("12"), null)
})

test("récapitulatif : sourates vues et absences exclues", () => {
  const recap = buildStudentRecap([
    { content: "Sourate An-Nas", date: "2026-10-01", status: "PRESENT", number: 1, sessionNumber: 1, subject: "Coran" },
    { content: "Sourate Al-Falaq", date: "2026-10-08", status: "ABSENT", number: 2, sessionNumber: 1, subject: "Coran" },
    { content: "révision an-nas, al-ikhlas", date: "2026-10-15", status: "PRESENT", number: 3, sessionNumber: 1, subject: "Coran" },
    { content: null, date: "2026-10-22", status: "PRESENT", number: 4, sessionNumber: 1, subject: "Coran" },
  ])
  assert.deepEqual(recap.surahs.map((s) => [s.surah.number, s.times, s.lastDate]), [[112, 1, "2026-10-15"], [114, 2, "2026-10-15"]])
  assert.equal(recap.entries.length, 2)
})

test("contenus récents sans doublon", () => {
  assert.deepEqual(
    recentContents([
      { content: "Leçon 1", date: "2026-01-01" },
      { content: "leçon 1 ", date: "2026-01-02" },
      { content: "Leçon 2", date: "2026-01-03" },
    ]),
    ["Leçon 2", "leçon 1"],
  )
})

test("les dates peuvent être des objets Date (props serveur)", () => {
  const recap = buildStudentRecap([
    { content: "Sourate An-Nas", date: new Date("2026-10-15"), status: "PRESENT", number: 2, sessionNumber: 1, subject: "Coran" },
    { content: "Sourate Al-Falaq", date: new Date("2026-10-01"), status: "PRESENT", number: 1, sessionNumber: 1, subject: "Coran" },
  ])
  assert.deepEqual(recap.entries.map((e) => e.number), [1, 2])
  assert.deepEqual(recentContents([{ content: "A", date: new Date("2026-01-01") }, { content: "B", date: new Date("2026-02-01") }]), ["B", "A"])
})
