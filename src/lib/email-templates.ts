export type TemplateVars = {
  clientName: string;
  amount?: string;
  dueDate?: string;
  service?: string;
};

export type EmailTemplate = {
  subject: string;
  body: string;
};

export function buildProposalFollowUpTemplate(vars: TemplateVars): EmailTemplate {
  const service = vars.service ? ` for the ${vars.service} project` : "";
  return {
    subject: `Following up on your inquiry`,
    body: `Hi ${vars.clientName},

I wanted to follow up on the proposal I sent${service}. Please let me know if you have any questions or if you'd like to discuss anything further.

Happy to adjust the scope or timeline if needed.

Best regards`,
  };
}

export function buildPaymentNudgeTemplate(vars: TemplateVars): EmailTemplate {
  const amount = vars.amount ?? "the outstanding amount";
  const dueDate = vars.dueDate ? ` (due ${vars.dueDate})` : "";
  return {
    subject: `Friendly reminder: invoice${dueDate}`,
    body: `Hi ${vars.clientName},

Hope you're doing well. This is a gentle reminder about the pending invoice for ${amount}${dueDate}.

If you've already sent the payment, please ignore this — and thank you! Otherwise, I'd appreciate it if you could let me know when to expect it.

Best regards`,
  };
}

export function buildMailtoLink(
  email: string | null | undefined,
  template: EmailTemplate,
): string | null {
  if (!email) return null;
  const params = new URLSearchParams({
    subject: template.subject,
    body: template.body,
  });
  return `mailto:${email}?${params.toString()}`;
}

export function templateToPlainText(template: EmailTemplate): string {
  return `Subject: ${template.subject}\n\n${template.body}`;
}
