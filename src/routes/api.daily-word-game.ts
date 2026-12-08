import { createFileRoute } from "@tanstack/react-router";
import { dailyWordGame, mountainDay } from "@/lib/daily-word-game";
export const Route = createFileRoute("/api/daily-word-game")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const day = new URL(request.url).searchParams.get("day") ?? mountainDay();
        const result = dailyWordGame(day);
        return Response.json(result ?? { error: "Unknown game date." }, {
          status: result ? 200 : 404,
        });
      },
    },
  },
});
