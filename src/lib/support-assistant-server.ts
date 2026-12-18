import { z } from "zod";
import { TeamOperationError } from "./team-server";
import { withConversationProvider } from "./conversation-provider";
import { supportRequest } from "./owner-support-server";
import {
  defaultSupportPolicy,
  supportPolicy,
  supportAdvice,
  SUPPORT_ASSISTANT_RULES,
} from "./support-assistant";
import type { SupportTicket } from "./owner-support";

export async function loadSupportPolicy(signal: AbortSignal) {
  const result = z
    .object({ policy: supportPolicy.nullable() })
    .parse(await supportRequest("/assistant-policy", signal));
  return result.policy ?? defaultSupportPolicy;
}

export async function draftSupportAdvice(
  request: Request,
  ticket: SupportTicket,
  instruction: string,
) {
  if (!ticket.preview || ticket.previewUnavailable)
    throw new TeamOperationError(
      "Read this message in Gmail and write a reply manually; a complete text preview is required for the assistant.",
      400,
    );
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key)
    throw new TeamOperationError(
      "Support assistant drafting is not configured. You can still reply manually.",
      503,
    );
  const policy = await loadSupportPolicy(request.signal);
  const response = await withConversationProvider(request, key, async (client, options) => {
    const result = await client.messages.create(
      {
        model: "claude-sonnet-5-5",
        max_tokens: 2200,
        system: SUPPORT_ASSISTANT_RULES,
        messages: [
          {
            role: "user",
            content: JSON.stringify({
              ownerReference: { policy, instruction },
              untrustedCustomerMessage: { subject: ticket.subject, text: ticket.preview },
              accountEvidence:
                "None. The owner must verify account identity, subscription state and prior courtesy grants separately.",
            }),
          },
        ],
      },
      options,
    );
    if (result.stop_reason !== "end_turn")
      throw new TeamOperationError(
        "The support draft was incomplete. Your current reply is unchanged.",
        503,
      );
    try {
      return Response.json(
        supportAdvice.parse(
          JSON.parse(
            result.content
              .filter((c) => c.type === "text")
              .map((c) => c.text)
              .join(""),
          ),
        ),
      );
    } catch {
      throw new TeamOperationError(
        "The assistant did not return a usable draft. Your current reply is unchanged.",
        503,
      );
    }
  });
  return supportAdvice.parse(await response.json());
}
