import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { ownerServiceFetch } from "@/lib/owner-service-fetch";
import {
  teamAdminClient,
  authenticatedTeamUser,
  requirePlatformOwner,
  requireCurrentTeamRequest,
  json,
  scopedTeamError,
  TeamOperationError,
} from "@/lib/team-server";
import { ownerMarketingStream } from "@/lib/owner-marketing-server";
export const Route = createFileRoute("/api/owner-marketing")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const db = teamAdminClient(ownerServiceFetch(request.signal), request);
          const actor = await authenticatedTeamUser(request, db);
          await requirePlatformOwner(db, actor);
          const params = new URL(request.url).searchParams;
          const userId = params.get("userId");
          let email: string | undefined;
          if (userId) {
            const id = z.string().uuid().parse(userId);
            const user = await db.auth.admin.getUserById(id);
            if (user.error || !user.data.user?.email) throw new TeamOperationError("Customer not found.", 404);
            email = user.data.user.email.toLowerCase();
          }
          const result = await ownerMarketingStream(
            params.get("cursor"),
            request.signal,
          );
          requireCurrentTeamRequest(db);
          return json(email ? { ...result, messages: result.messages.filter(m => m.to.some(to => to.toLowerCase() === email)).map(m => ({ ...m, to: [email] })) } : result);
        } catch (error) {
          return scopedTeamError(error);
        }
      },
    },
  },
});
