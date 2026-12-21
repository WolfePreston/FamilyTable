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

export function getScanUrl(recipeId: string, source: string) {
  const isSusanBranch = source.toLowerCase().includes("susan branch")
  const folder = isSusanBranch ? "susanBranch" : "sunflowerSampler"
  const scans = isSusanBranch ? susanBranchScans : sunflowerScans

  const exactPath = `../pdf_scans/${folder}/${recipeId}.pdf`
  if (scans[exactPath]) return scans[exactPath]

  // Several recipes can share one source page. In that case the scan uses the
  // page prefix (for example ss-009-01.pdf) while the recipe is ss-009-02.
  const pagePrefix = recipeId.split("-").slice(0, 2).join("-")
  return scans[`../pdf_scans/${folder}/${pagePrefix}-01.pdf`]
}
