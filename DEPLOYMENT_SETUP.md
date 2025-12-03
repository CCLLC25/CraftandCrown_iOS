# Deployment Setup Guide

This guide will help you push your project to a new GitHub repository and set up automatic deployment with Netlify.

## Prerequisites
- GitHub account
- Netlify account (free tier works)
- Git installed on your machine

## Step 1: Create a New GitHub Repository

1. Go to [GitHub](https://github.com/new)
2. Create a new repository:
   - **Repository name**: `LLC-Client-Portal-PWA` (or your preferred name)
   - **Visibility**: Choose Private or Public
   - **DO NOT** initialize with README, .gitignore, or license (we already have these)
3. Click "Create repository"

## Step 2: Update Git Remote and Push

After creating the repository, GitHub will show you the repository URL. Use the commands below, replacing `<YOUR_GITHUB_USERNAME>` and `<REPO_NAME>` with your actual values.

### Option A: Remove old remote and add new one

```bash
# Remove the old remote
git remote remove origin

# Add your new GitHub repository as the remote
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# Verify the remote was added
git remote -v
```

### Option B: Keep old remote as backup

```bash
# Rename old remote
git remote rename origin old-origin

# Add your new GitHub repository
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
```

## Step 3: Stage and Commit Your Changes

Before pushing, make sure all your changes are committed:

```bash
# Add all changes
git add .

# Commit your changes
git commit -m "Initial commit for new repository"

# If you're on a branch other than main/master, you may want to rename it
git branch -M main
```

## Step 4: Push to GitHub

```bash
# Push to the new repository
git push -u origin main
```

If you get authentication errors, you may need to:
- Use a Personal Access Token instead of password
- Set up SSH keys
- Or use GitHub Desktop for easier authentication

## Step 5: Set Up Netlify Auto-Deployment

1. Go to [Netlify](https://app.netlify.com/)
2. Click "Add new site" → "Import an existing project"
3. Choose "Deploy with GitHub"
4. Authorize Netlify to access your GitHub account
5. Select your new repository
6. Configure build settings (should auto-detect from `netlify.toml`):
   - **Build command**: `npm install && npm run build`
   - **Publish directory**: `dist`
   - **Node version**: `20.11.1`
7. **IMPORTANT**: Add environment variables:
   - Click "Show advanced" → "New variable"
   - Add `VITE_SUPABASE_URL` with your Supabase URL
   - Add `VITE_SUPABASE_ANON_KEY` with your Supabase anon key
8. Click "Deploy site"

## Step 6: Verify Auto-Deployment

After the initial deployment:
1. Go to your repository on GitHub
2. Make a small change (like updating README.md)
3. Commit and push the change
4. Check Netlify dashboard - it should automatically trigger a new deployment

## Environment Variables on Netlify

To update environment variables later:
1. Go to Netlify Dashboard → Your Site → Site settings
2. Navigate to "Environment variables"
3. Add or modify variables as needed
4. Redeploy your site if needed

## Troubleshooting

### If you get "repository not found" error:
- Check that you've correctly set the remote URL
- Verify you have access to the repository
- Ensure you're authenticated with GitHub

### If Netlify build fails:
- Check the build logs in Netlify dashboard
- Verify environment variables are set correctly
- Ensure `netlify.toml` is in the root directory

### If deployment works but app doesn't load:
- Check that environment variables are set in Netlify
- Verify the build output directory is `dist`
- Check browser console for errors

## Next Steps

- Set up a custom domain (optional)
- Configure branch-based deployments (deploy previews)
- Set up email notifications for deployments
- Configure redirects in `netlify.toml` if needed

