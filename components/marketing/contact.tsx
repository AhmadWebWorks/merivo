"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Mail, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { FormField } from "@/components/form-field"

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name."),
  email: z.email("Enter a valid email address."),
  company: z.string().trim().max(80).optional(),
  message: z.string().trim().min(10, "Tell us a little more (at least 10 characters).").max(1000),
})

type Values = z.infer<typeof schema>

export function Contact() {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", company: "", message: "" },
  })
  const { errors } = form.formState

  function onSubmit(values: Values) {
    const subject = encodeURIComponent(`Merivo enquiry from ${values.name}`)
    const body = encodeURIComponent([
      `Name: ${values.name}`,
      `Email: ${values.email}`,
      `Company: ${values.company || "Not provided"}`,
      "",
      "Message:",
      values.message,
    ].join("\\n"))
    window.location.href = `mailto:ahmadhassankha79@gmail.com?subject=${subject}&body=${body}`
  }

  return (
    <section id="contact" aria-labelledby="contact-title" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="text-sm font-semibold text-primary">Contact</p>
          <h2 id="contact-title" className="mt-3 text-3xl font-bold text-balance md:text-4xl">
            Talk to the team behind Merivo.
          </h2>
          <p className="mt-4 max-w-md leading-relaxed text-pretty text-muted-foreground">
            Questions about the product or early access? Use the form to preview
            the contact experience. Message delivery is not connected yet.
          </p>
          <dl className="mt-8 flex flex-col gap-5">
            <div className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <Mail className="size-5" aria-hidden="true" />
              </span>
              <div>
                <dt className="text-sm font-semibold">Message delivery</dt>
                <dd className="text-sm text-muted-foreground">Coming in a later product phase</dd>
              </div>
            </div>
            <div className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <MessageSquare className="size-5" aria-hidden="true" />
              </span>
              <div>
                <dt className="text-sm font-semibold">Explore first</dt>
                <dd className="text-sm text-muted-foreground">The demo workspace is available with sample data.</dd>
              </div>
            </div>
          </dl>
        </div>

        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6 shadow-sm md:p-8"
        >
          <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/60 p-3 text-sm text-muted-foreground">
            <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p>Submit to open your email app with your message addressed to the Merivo team. Nothing is stored on this website.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="contact-name" label="Name" error={errors.name?.message}>
              <Input id="contact-name" autoComplete="name" className="h-10" aria-invalid={!!errors.name} {...form.register("name")} />
            </FormField>
            <FormField id="contact-email" label="Work email" error={errors.email?.message}>
              <Input id="contact-email" type="email" autoComplete="email" className="h-10" aria-invalid={!!errors.email} {...form.register("email")} />
            </FormField>
          </div>
          <FormField id="contact-company" label="Company" hint="Optional">
            <Input id="contact-company" autoComplete="organization" className="h-10" {...form.register("company")} />
          </FormField>
          <FormField id="contact-message" label="Message" error={errors.message?.message}>
            <Textarea id="contact-message" rows={5} aria-invalid={!!errors.message} {...form.register("message")} />
          </FormField>
          <Button type="submit" size="lg" className="h-11" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />}
            {isSubmitting ? "Checking…" : "Preview message"}
          </Button>
        </form>
      </div>
    </section>
  )
}
