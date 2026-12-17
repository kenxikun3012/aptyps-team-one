# Bestie

Open the robot in the bottom-right corner of the home page or dashboard. Bestie is hidden on sign-in and sign-up pages. The launcher can be dragged, minimized, or hidden through Settings.

## Chat modes

Guests and installations without an OpenRouter key get scripted English and Burmese replies. The chat panel labels this mode. No provider request is made for demo replies.

For live replies, configure the existing Neon sign-in and set `OPENROUTER_API_KEY` in the server environment. Use `OPENROUTER_MODEL` to choose a model enabled for your provider account. Restart the server and sign in. Keep all provider credentials out of client variables and Git. The server sends recent messages and course titles to OpenRouter. Personal notes require explicit opt-in. The per-user request limit is in memory and applies independently on each server instance.

## Optional history and memory

Migration `drizzle/0005_bestie.sql` adds conversations, messages, preferences, and memory notes after the existing migrations. Review and test it on an isolated Neon branch before applying it through the normal Drizzle release process. Until the tables exist, chat works without account storage. Saving conversations and using memory are separate choices under Settings.

## Verification

Run `npm test`, `npm run db:check`, and `npm run build`. On a running server, open Bestie as a guest, send a message, and use **Explore courses** to open the Academy catalog. Confirm the chat shows demo mode and guest history is empty. With a configured test account and provider key, verify streaming replies and opt-in history separately.
