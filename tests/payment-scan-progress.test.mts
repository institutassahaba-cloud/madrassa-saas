import { test } from "node:test"
import assert from "node:assert/strict"
import { nextScanCursor } from "../src/lib/payment-scan-progress.ts"

const now = new Date("2026-12-16T12:00:00Z")
const previous = new Date("2026-12-10T08:00:00Z")

test("un scan complet avance jusqu'à maintenant", () => {
  assert.deepEqual(nextScanCursor({ partial: false, processedUntil: null, previous, now }), now)
})

test("un scan interrompu avance jusqu'au dernier e-mail lu", () => {
  const reached = new Date("2026-12-12T09:30:00Z")
  assert.deepEqual(nextScanCursor({ partial: true, processedUntil: reached, previous, now }), reached)
})

test("un scan interrompu ne recule jamais", () => {
  const older = new Date("2026-12-09T09:30:00Z")
  assert.equal(nextScanCursor({ partial: true, processedUntil: older, previous, now }), null)
})

test("un scan interrompu sans e-mail lu garde la date précédente", () => {
  assert.equal(nextScanCursor({ partial: true, processedUntil: null, previous, now }), null)
})
