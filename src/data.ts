import sunflower from '../recipies_database/sunflower_sampler.json'
import handwritten from '../recipies_database/handwritten_recipe_collection.json'
import type { Recipe } from './types'

const importedRecipes = [...(sunflower as Recipe[]), ...(handwritten as Recipe[])]

// The Sunflower JSON contains repeated copies of some records. Recipe IDs are
// the stable identity, so keep the first copy and prevent duplicate cards.
export const recipes = [...new Map(importedRecipes.map((recipe) => [recipe.id, recipe])).values()]
export const books = [...new Set(recipes.map((recipe) => recipe.source))]
export const courseRoles = [
  ...new Set(recipes.flatMap((recipe) => recipe.facets?.course_role ?? [])),
].sort()

const sunflowerScans = import.meta.glob("../pdf_scans/sunflowerSampler/*.pdf", {
  eager: true,
  import: "default",
  query: "?url",
}) as Record<string, string>

const susanBranchScans = import.meta.glob("../pdf_scans/susanBranch/*.pdf", {
  eager: true,
  import: "default",
  query: "?url",
}) as Record<string, string>

export function getScanUrl({ source, pdf_page, page }: Recipe) {
  const isSusanBranch = source.toLowerCase().includes("susan branch")
  const folder = isSusanBranch ? "susanBranch" : "sunflowerSampler"
  const scans = isSusanBranch ? susanBranchScans : sunflowerScans

  // Scan filenames follow the PDF page, not the printed page in the recipe ID.
  const prefix = isSusanBranch ? "sb" : "ss"
  const scanPage = String(pdf_page ?? page).padStart(3, "0")
  return scans[`../pdf_scans/${folder}/${prefix}-${scanPage}-01.pdf`]
}
