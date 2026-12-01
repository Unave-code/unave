import { APIError, type CollectionBeforeChangeHook, type PayloadRequest } from 'payload'

import { hasStaffRole } from '@/access/isStaff'
import { FORM_VALUE_MAX_LENGTH, formFieldError, type FormFieldRule } from '@/blocks/Form/rules'
import { isSameOriginRequest } from '@/utilities/formPost'
import { checkFormSubmissionIpLimit, getClientIp } from '@/utilities/rateLimit'
import { confirmHuman, TURNSTILE_HEADER } from '@/utilities/turnstile'

/** More fields than any form here has; past this the body is not a form. */
const MAX_FIELDS = 40
const MAX_NAME_LENGTH = 100

type SubmissionRow = { field: string; value?: unknown }

/** Hold each answer to the rules the Form block shows in the browser. */
const checkAnswers = async (req: PayloadRequest, formRef: unknown, rows: SubmissionRow[]) => {
  const id = typeof formRef === 'object' && formRef ? (formRef as { id?: unknown }).id : formRef
  if (typeof id !== 'number' && typeof id !== 'string') return

  const form = await req.payload.findByID({
    collection: 'forms',
    depth: 0,
    disableErrors: true,
    id,
    overrideAccess: true,
    req,
  })

  for (const field of (form?.fields ?? []) as FormFieldRule[]) {
    // A message block has no name and takes no answer.
    if (!field.name) continue

    const message = formFieldError(field, rows.find((row) => row.field === field.name)?.value)
    if (message) throw new APIError(message, 400, undefined, true)
  }
}

/**
 * The public door on `form-submissions` (the Form block on CMS pages).
 *
 * The form builder lets anyone create a submission, and each one writes a row
 * and sends an email, so an anonymous create is held to the same rules as the
 * contact form: same origin only, a rate limit per address, Cloudflare Turnstile
 * when its keys are set (the token arrives in a header, since the block posts
 * JSON), a size cap on what it may store, and the field rules the block checks
 * (`src/blocks/Form/rules.ts`). Staff working in the admin are not limited.
 */
export const guardFormSubmission: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create' || hasStaffRole(req.user)) return data

  if (!req.headers || !isSameOriginRequest({ headers: req.headers })) {
    req.payload.logger.warn({ msg: 'form_submission_cross_site_rejected' })
    throw new APIError('This form can only be sent from this site.', 403, undefined, true)
  }

  if (checkFormSubmissionIpLimit(getClientIp(req.headers)).limited) {
    throw new APIError(
      'That was a few messages too quickly. Please try again in a little while.',
      429,
      undefined,
      true,
    )
  }

  if (!(await confirmHuman(req, req.headers.get(TURNSTILE_HEADER), 'form_submission'))) {
    throw new APIError(
      'We could not confirm this came from a person. Please try again.',
      403,
      undefined,
      true,
    )
  }

  const rows: unknown = data?.submissionData

  if (rows !== undefined && rows !== null) {
    const valid =
      Array.isArray(rows) &&
      rows.length <= MAX_FIELDS &&
      rows.every(
        (row) =>
          row &&
          typeof row === 'object' &&
          typeof (row as { field?: unknown }).field === 'string' &&
          (row as { field: string }).field.length <= MAX_NAME_LENGTH &&
          String((row as { value?: unknown }).value ?? '').length <= FORM_VALUE_MAX_LENGTH,
      )

    if (!valid) {
      throw new APIError('Please shorten your answers and try again.', 400, undefined, true)
    }
  }

  await checkAnswers(req, data?.form, (rows ?? []) as SubmissionRow[])

  return data
}
