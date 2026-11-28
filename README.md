# Alicia & Jaume — wedding site

Static wedding website deployed with Cloudflare Pages. The Pages Function at `functions/api/rsvp.js` stores RSVP submissions in Airtable.

## Airtable table

Create a table named `Respuestas` with these fields (use plain text for the yes/no and menu fields):

| Field | Airtable type |
| --- | --- |
| Nombre | Single line text |
| Acompañante | Single line text |
| Niños | Single line text |
| Autobús | Single line text |
| Menú | Single line text |
| Intolerancias | Long text |

## Cloudflare Pages environment variables

Set these for the production environment:

- `AIRTABLE_BASE_ID` — the ID of the Airtable base.
- `AIRTABLE_TOKEN` — a personal access token with `data.records:write` scope for this base. Store it as a secret; never put it in the website source.
- `AIRTABLE_TABLE` — `Respuestas` (optional; this is the default table name).

The Pages project should use the repository root as its build output directory and no build command. Pages Functions are deployed from the root `functions/` directory.
