export type VisitorProfile = { username: string; email: string }

export interface SubmissionModalProps {
  recipe: Recipe
  visitor: VisitorProfile
  onClose: () => void
}

export type Recipe = {
  id: string
  title: string
  source: string
  page: number
  pdf_page?: number
  facets?: Record<string, string[]>
  tags?: string[]
  ingredients: string[]
  instructions: string[]
  notes?: string
  yield?: string
}
