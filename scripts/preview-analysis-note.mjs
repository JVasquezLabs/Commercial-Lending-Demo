import fs from 'fs/promises'
import path from 'path'
import { formatAnalysisNote } from '../server/hubspotAnalysis.js'

async function main() {
  const [analysisPath, overrideFileName] = process.argv.slice(2)

  if (!analysisPath) {
    console.error('Usage: node scripts/preview-analysis-note.mjs <analysis-json-path> [fileName]')
    process.exit(1)
  }

  const fileContent = await fs.readFile(analysisPath, 'utf8')
  const analysis = JSON.parse(fileContent)
  const inferredName = path.basename(analysisPath)
    .replace(/-raw-analysis\.txt$/i, '')
    .replace(/\.json$/i, '')

  const fileName = overrideFileName || inferredName || 'document'
  const note = formatAnalysisNote(fileName, analysis)

  console.log('\n---- Generated Note ----\n')
  console.log(note)
}

main().catch(error => {
  console.error('Failed to generate analysis note preview', error)
  process.exit(1)
})
