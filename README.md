# Eliakim Dairy Farm System (Vercel edition)

This is the Vercel deployment package for the Eliakim Dairy Farm System. It replaces AppDeploy-specific authentication and API calls with Supabase and a Vercel serverless function for Eliakim AI.

## Included
- React + Vite application and responsive interface
- Herd, Milk, Breeding, Animal Health, Inventory and Finance sections
- Supabase Google sign-in and database integration
- Role-based record creation and deletion
- Eliakim AI serverless endpoint
- Dairy images and Vercel configuration

## Before deploying

You need:
1. A Supabase project.
2. Google OAuth enabled in Supabase Authentication.
3. An OpenAI API key for Eliakim AI. The rest of the farm record system can work without this key, but the AI assistant will not respond until it is configured.

### 1. Create the Supabase database

Open your Supabase project, go to **SQL Editor**, and run the full contents of `supabase/schema.sql`.

### 2. Configure Google sign-in

In Supabase, open **Authentication > Providers > Google** and enable Google. Add your Google OAuth Client ID and Client Secret.

Under **Authentication > URL Configuration**, add your Vercel domain to:
- Site URL
- Redirect URLs, for example `https://YOUR-VERCEL-DOMAIN.vercel.app/**`

### 3. Create the first administrator

Register/sign in once using the Google account that should own the farm system. Then run this in Supabase SQL Editor, replacing the email:

```sql
update public.profiles
set role = 'owner'
where id = (
  select id from auth.users where email = 'YOUR-EMAIL@example.com'
);
```

New accounts are assigned the `viewer` role by default. Only owner/admin users can add or delete records.

### 4. Deploy to Vercel

1. Extract this ZIP file on your computer.
2. Upload the extracted project folder to a new GitHub repository.
3. In Vercel, choose **Add New > Project** and import that GitHub repository.
4. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
5. Add these environment variables in Vercel Project Settings > Environment Variables:

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon or publishable key |
| `SUPABASE_URL` | Your Supabase Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service role key |
| `OPENAI_API_KEY` | Your OpenAI API key |
| `OPENAI_MODEL` | `gpt-4o-mini` (optional) |

6. Deploy. If you add or change environment variables after deployment, redeploy the project.

## Security notes
- Never put the Supabase service role key or OpenAI API key in a `VITE_` variable.
- Never commit your real `.env` file to GitHub.
- `VITE_SUPABASE_ANON_KEY` is a browser key and relies on the database Row Level Security policies in `supabase/schema.sql`.
- The AI function checks the signed-in user and uses server-side environment variables.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Fill `.env` with your real Supabase values before signing in. The AI endpoint also needs the server-side variables in a local Vercel environment (`vercel dev`) to work.


## Public viewing and administrator access

The farm dashboard opens directly without a login page. Visitors can view farm records. The floating **Admin login** button is used for Google sign-in. Only users whose Supabase profile role is `owner` or `admin` can add or delete records.

After updating this version, run the updated `supabase/schema.sql` in the Supabase SQL Editor so anonymous visitors can read the records. Existing insert and delete policies remain restricted to administrator roles. Do not make the service-role key public.

To promote the administrator account after signing in for the first time, run the owner promotion SQL shown above in this README. Then redeploy the updated project on Vercel.
