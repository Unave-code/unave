'use client'
import type { FormFieldBlock, Form as FormType } from '@payloadcms/plugin-form-builder/types'

import { useRouter } from 'next/navigation'
import React, { useCallback, useState } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import RichText from '@/components/RichText'
import { Button } from '@/components/ui/button'
import type { DefaultTypedEditorState } from '@payloadcms/richtext-lexical'

import { fields } from './fields'
import { getClientSideURL } from '@/utilities/getURL'
import { TurnstileWidget } from '@/components/TurnstileWidget'
import { TURNSTILE_ACTIONS } from '@/utilities/turnstileActions'

/** Kept in sync with `src/utilities/turnstile.ts`, which is server only. */
const TURNSTILE_FIELD = 'cf-turnstile-response'
const TURNSTILE_HEADER = 'x-turnstile-token'

/** Not a field any CMS form defines, and tempting to a form-filling script. */
const HONEYPOT_NAME = 'website_url'

export type FormBlockType = {
  blockName?: string
  blockType?: 'formBlock'
  /** The Turnstile site key, passed down by RenderBlocks when it is configured. */
  challenge?: string
  enableIntro: boolean
  form: FormType
  introContent?: DefaultTypedEditorState
}

export const FormBlock: React.FC<
  {
    id?: string
  } & FormBlockType
> = (props) => {
  const {
    challenge,
    enableIntro,
    form: formFromProps,
    form: { id: formID, confirmationMessage, confirmationType, redirect, submitButtonLabel } = {},
    introContent,
  } = props

  /* Silent until a field is left, then live on every change. */
  const formMethods = useForm({
    mode: 'onTouched',
    defaultValues: formFromProps.fields,
  })
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
  } = formMethods

  const [isLoading, setIsLoading] = useState(false)
  const [hasSubmitted, setHasSubmitted] = useState<boolean>()
  const [error, setError] = useState<{ message: string; status?: string } | undefined>()
  /* A Turnstile token is spent once, so a refused send draws a fresh widget. */
  const [challengeRound, setChallengeRound] = useState(0)
  const router = useRouter()

  /* The honeypot sits outside react-hook-form so it never reaches the
     submission. A person leaves it empty; a script that fills it is shown the
     confirmation and nothing is sent. */
  const onSubmit = useCallback(
    (data: FormFieldBlock[], event?: React.BaseSyntheticEvent) => {
      const formElement = event?.target instanceof HTMLFormElement ? event.target : null
      const trap = formElement?.elements.namedItem(HONEYPOT_NAME)
      const trapped = trap instanceof HTMLInputElement && trap.value.trim() !== ''
      const tokenInput = formElement?.elements.namedItem(TURNSTILE_FIELD)
      const token = tokenInput instanceof HTMLInputElement ? tokenInput.value : ''

      let loadingTimerID: ReturnType<typeof setTimeout>
      const submitForm = async () => {
        setError(undefined)

        if (trapped) {
          setHasSubmitted(true)
          return
        }

        const dataToSend = Object.entries(data).map(([name, value]) => ({
          field: name,
          value,
        }))

        // delay loading indicator by 1s
        loadingTimerID = setTimeout(() => {
          setIsLoading(true)
        }, 1000)

        try {
          const req = await fetch(`${getClientSideURL()}/api/form-submissions`, {
            body: JSON.stringify({
              form: formID,
              submissionData: dataToSend,
            }),
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { [TURNSTILE_HEADER]: token } : {}),
            },
            method: 'POST',
          })

          const res = await req.json()

          clearTimeout(loadingTimerID)

          if (req.status >= 400) {
            setIsLoading(false)
            setChallengeRound((round) => round + 1)

            setError({
              message: res.errors?.[0]?.message || 'Internal Server Error',
              status: res.status,
            })

            return
          }

          setIsLoading(false)
          setHasSubmitted(true)

          if (confirmationType === 'redirect' && redirect) {
            const { url } = redirect

            const redirectUrl = url

            if (redirectUrl) router.push(redirectUrl)
          }
        } catch (err) {
          console.warn(err)
          setIsLoading(false)
          setChallengeRound((round) => round + 1)
          setError({
            message: 'Something went wrong.',
          })
        }
      }

      void submitForm()
    },
    [router, formID, redirect, confirmationType],
  )

  return (
    <div className="container lg:max-w-[48rem]">
      {enableIntro && introContent && !hasSubmitted && (
        <RichText className="mb-8 lg:mb-12" data={introContent} enableGutter={false} />
      )}
      <div className="p-4 lg:p-6 border border-border rounded-[0.8rem]">
        <FormProvider {...formMethods}>
          {!isLoading && hasSubmitted && confirmationType === 'message' && (
            <RichText data={confirmationMessage} />
          )}
          {isLoading && !hasSubmitted && <p>Loading, please wait...</p>}
          {error && (
            <div className="text-error mb-4 text-sm" role="alert">{`${error.status || '500'}: ${error.message || ''}`}</div>
          )}
          {!hasSubmitted && (
            <form className="relative" id={formID} noValidate onSubmit={handleSubmit(onSubmit)}>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-[9999px] h-px w-px overflow-hidden opacity-0"
              >
                <label htmlFor={`${formID}-website`}>Leave this field empty</label>
                <input
                  autoComplete="off"
                  id={`${formID}-website`}
                  name={HONEYPOT_NAME}
                  tabIndex={-1}
                  type="text"
                />
              </div>
              <div className="mb-4 last:mb-0">
                {formFromProps &&
                  formFromProps.fields &&
                  formFromProps.fields?.map((field, index) => {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const Field: React.FC<any> = fields?.[field.blockType as keyof typeof fields]
                    if (Field) {
                      return (
                        <div className="mb-6 last:mb-0" key={index}>
                          <Field
                            form={formFromProps}
                            {...field}
                            {...formMethods}
                            control={control}
                            errors={errors}
                            register={register}
                          />
                        </div>
                      )
                    }
                    return null
                  })}
              </div>

              {challenge ? <TurnstileWidget action={TURNSTILE_ACTIONS.form} key={challengeRound} siteKey={challenge} /> : null}

              <Button form={formID} type="submit" variant="default">
                {submitButtonLabel}
              </Button>
            </form>
          )}
        </FormProvider>
      </div>
    </div>
  )
}
