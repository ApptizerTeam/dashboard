import api from './api'

export type SurveyQuestionType =
  | 'open'
  | 'customer_data'
  | 'metrics'
  | 'nps'
  | 'multiple_choice'

export interface SurveyQuestion {
  id: string
  type: SurveyQuestionType
  title: string
  required: boolean
  options: string[]
  sort_order: number
}

export interface Survey {
  id: string
  title: string
  is_active: boolean
  created_at: string
  updated_at: string
  response_count: number
  questions: SurveyQuestion[]
}

export type SurveyPeriod = '30d' | 'month' | 'custom'

export interface SurveyAnalytics {
  survey_id: string
  period: SurveyPeriod
  from: string
  to: string
  total_responses: number
  nps: {
    score: number | null
    responses: number
    detractors: { pct: number; count: number }
    neutrals: { pct: number; count: number }
    promoters: { pct: number; count: number }
    trend: Array<{ date: string; value: number }>
  } | null
  metrics: {
    question_id: string
    title: string
    average: number | null
    responses: number
    distribution: Array<{ value: number; count: number; pct: number }>
  } | null
  choices: Array<{
    question_id: string
    title: string
    responses: number
    options: Array<{ label: string; count: number; pct: number }>
  }>
  recent_feedback: Array<{
    response_id: string
    text: string
    customer_name: string | null
    created_at: string
  }>
}

export type SurveyQuestionInput = {
  id?: string
  type: SurveyQuestionType
  title: string
  required?: boolean
  options?: string[]
}

export async function listSurveys(): Promise<Survey[]> {
  const { data } = await api.get<{ surveys: Survey[] }>(
    '/restaurants/me/surveys'
  )
  return data.surveys
}

export async function getSurvey(surveyId: string): Promise<Survey> {
  const { data } = await api.get<{ survey: Survey }>(
    `/restaurants/me/surveys/${surveyId}`
  )
  return data.survey
}

export async function createSurvey(payload: {
  title?: string
  is_active?: boolean
  questions: SurveyQuestionInput[]
}): Promise<Survey> {
  const { data } = await api.post<{ survey: Survey }>(
    '/restaurants/me/surveys',
    payload
  )
  return data.survey
}

export async function updateSurvey(
  surveyId: string,
  payload: {
    title?: string
    is_active?: boolean
    questions?: SurveyQuestionInput[]
  }
): Promise<Survey> {
  const { data } = await api.patch<{ survey: Survey }>(
    `/restaurants/me/surveys/${surveyId}`,
    payload
  )
  return data.survey
}

export async function deleteSurvey(surveyId: string): Promise<void> {
  await api.delete(`/restaurants/me/surveys/${surveyId}`)
}

export async function duplicateSurvey(surveyId: string): Promise<Survey> {
  const { data } = await api.post<{ survey: Survey }>(
    `/restaurants/me/surveys/${surveyId}/duplicate`
  )
  return data.survey
}

export async function getSurveyAnalytics(
  surveyId: string,
  params: { period?: SurveyPeriod; from?: string; to?: string } = {}
): Promise<SurveyAnalytics> {
  const { data } = await api.get<{ analytics: SurveyAnalytics }>(
    `/restaurants/me/surveys/${surveyId}/analytics`,
    { params }
  )
  return data.analytics
}

export type SurveyResponseSort =
  | 'newest'
  | 'oldest'
  | 'nps_high'
  | 'nps_low'
  | 'rating_high'
  | 'rating_low'

export interface SurveyResponseListItem {
  id: string
  survey_id: string
  customer_name: string | null
  customer_contact: string | null
  created_at: string
  is_archived: boolean
  nps_score: number | null
  metrics_score: number | null
  feedback: string | null
}

export interface SurveyResponseDetail extends SurveyResponseListItem {
  answers: Array<{
    question_id: string
    question_title: string
    question_type: SurveyQuestionType
    text_value: string | null
    number_value: number | null
    option_value: string | null
  }>
}

export interface SurveyResponsesPage {
  items: SurveyResponseListItem[]
  page: number
  page_size: number
  total: number
}

export async function listSurveyResponses(
  surveyId: string,
  params: {
    page?: number
    page_size?: number
    search?: string
    from?: string
    to?: string
    sort?: SurveyResponseSort
    only_with_feedback?: boolean
    archived?: boolean
  } = {}
): Promise<SurveyResponsesPage> {
  const { data } = await api.get<SurveyResponsesPage>(
    `/restaurants/me/surveys/${surveyId}/responses`,
    {
      params: {
        ...params,
        only_with_feedback: params.only_with_feedback ? 'true' : undefined,
        archived: params.archived ? 'true' : 'false',
      },
    }
  )
  return data
}

export async function getSurveyResponse(
  responseId: string
): Promise<SurveyResponseDetail> {
  const { data } = await api.get<{ response: SurveyResponseDetail }>(
    `/restaurants/me/surveys/responses/${responseId}`
  )
  return data.response
}

export async function updateSurveyResponse(
  responseId: string,
  payload: { is_archived: boolean }
): Promise<SurveyResponseDetail> {
  const { data } = await api.patch<{ response: SurveyResponseDetail }>(
    `/restaurants/me/surveys/responses/${responseId}`,
    payload
  )
  return data.response
}
