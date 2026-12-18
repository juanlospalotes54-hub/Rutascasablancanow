<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Site content (routes, points of interest, news) lives in src/data/turismo.ts as static data; no backend yet. Why: original Django app was ported frontend-only.
- Maps use Leaflet + OpenStreetMap tiles, loaded via dynamic import inside useEffect in src/components/MapaGPS.tsx. Why: Leaflet touches window and breaks SSR.
- GPS tracking uses navigator.geolocation.watchPosition and falls back to simulating the route when no fix arrives. Why: keeps the demo usable without signal.
- PYMEs (negocios) and stats (visitas) live in Lovable Cloud; access is enforced by RLS. Why: browser queries are safe only when the database enforces who sees what.
- The municipal role is stored in public.user_roles and checked with has_role(); /estadisticas sits under _authenticated with a role check in beforeLoad. Why: avoids privilege escalation via editable data.
- Session state comes from the single AuthProvider in src/hooks/use-auth.tsx (the only onAuthStateChange subscriber). Why: avoids router/cache thrash.
- UI translations (es/en/fr/pt) live in src/hooks/use-idioma.tsx dictionaries; choice saved in localStorage and read in useEffect. Why: no i18n library needed, SSR-safe.
- Exchange rates and transport fares are fixed reference values in src/lib/conversor.ts. Why: tourist simulator, no live rates API.

- Signup extra fields (nombre, fecha_nacimiento, nacionalidad) go via signUp metadata into public.profiles through the handle_new_user trigger; owner-only RLS. Why: no client insert path needed.
