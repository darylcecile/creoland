import { copyFileSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

const { GROUNDWORK_EVIDENCE_DIR: dir, GROUNDWORK_PLAN: plan, CREOLAND_ART_REVIEW: input } = process.env
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const result = data => writeFileSync(join(dir, 'result.json'), JSON.stringify(data))

function collect() {
  const review = plan && read(plan).requirements.find(r =>
    r.review && (r.id === 'screens' || r.id === 'word-audio' && r.checks?.includes('art-review'))
  )
  if (!input && !review?.checks?.includes('art-review')) {
    console.log('Skipped: no screen review requested.')
    result({ measurements: [{ name: 'review-files', value: 0, unit: 'files' }] })
    return
  }
  if (!review || !input) throw new Error('Supply a screens or word-audio review plan and CREOLAND_ART_REVIEW.')

  const { observed, status, evidence } = read(input)
  if (!['passed', 'failed', 'inconclusive'].includes(status) || !observed?.trim()) {
    throw new Error('Supply the committee verdict and actual observations.')
  }
  if (!Array.isArray(evidence) || !evidence.length) throw new Error('List the inspected screenshots.')
  const files = evidence.map((path, index) => {
    const file = statSync(path)
    if (!file.isFile() || !file.size || !/\.(png|jpe?g|webp)$/i.test(path)) {
      throw new Error(`Invalid screenshot: ${path}`)
    }
    const name = `${index + 1}-${basename(path)}`
    copyFileSync(path, join(dir, name))
    return name
  })
  result({ observations: [{ kind: 'review', covers: [review.id], observed, status, evidence: files }] })
  if (status === 'failed') process.exitCode = 1
  if (status === 'inconclusive') process.exitCode = 2
}

try {
  collect()
} catch (error) {
  result({ observations: [{ status: 'inconclusive', observed: error.message, evidence: [] }] })
  process.exitCode = 2
}
