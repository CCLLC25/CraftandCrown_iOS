# Quick Setup Guide - New GitHub Repository

## ✅ What's Already Done:
- ✅ Updated `.gitignore` to exclude sensitive files (`.env`, `node_modules`, `dist`, etc.)
- ✅ Staged all your changes

## 📝 Next Steps:

### 1. **Create a New GitHub Repository**
   - Go to: https://github.com/new
   - Repository name: `LLC-Client-Portal-PWA` (or your choice)
   - Choose Public or Private
   - **DO NOT** check "Initialize with README"
   - Click "Create repository"

### 2. **Commit Your Changes** (if not already committed)
   ```powershell
   git commit -m "Initial commit - prepare for new repository"
   ```

### 3. **Update Git Remote**

   **Option A: Replace old remote completely**
   ```powershell
   git remote remove origin
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
   ```

   **Option B: Keep old remote as backup**
   ```powershell
   git remote rename origin old-origin
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
   ```

   Replace `YOUR_USERNAME` and `YOUR_REPO_NAME` with your actual GitHub username and repository name.

### 4. **Switch to Main Branch and Push**
   ```powershell
   git checkout main
   git branch -M main
   git push -u origin main
   ```

### 5. **Set Up Netlify Auto-Deployment**

   After pushing to GitHub:

   1. Go to: https://app.netlify.com/
   2. Click "Add new site" → "Import an existing project"
   3. Choose "Deploy with GitHub"
   4. Authorize Netlify to access GitHub
   5. Select your new repository
   6. Build settings (should auto-detect):
      - Build command: `npm install && npm run build`
      - Publish directory: `dist`
   7. **IMPORTANT - Add Environment Variables:**
      - Click "Show advanced" → "New variable"
      - Add: `VITE_SUPABASE_URL` = (your Supabase URL)
      - Add: `VITE_SUPABASE_ANON_KEY` = (your Supabase anon key)
   8. Click "Deploy site"

### 6. **Verify Auto-Deployment**

   - Make a small change to any file
   - Commit and push:
     ```powershell
     git add .
     git commit -m "Test auto-deployment"
     git push
     ```
   - Check Netlify dashboard - it should automatically deploy!

## 🔒 Security Note

Make sure your `.env` file is **NOT** committed to GitHub. The updated `.gitignore` should prevent this, but verify:
- `.env` should NOT appear in `git status`
- If it does, run: `git rm --cached .env` before committing

## 🆘 Troubleshooting

**If push fails:**
- Make sure you've created the GitHub repository first
- Verify the repository URL is correct
- Check you have write access to the repository

**If Netlify build fails:**
- Check environment variables are set correctly
- Review build logs in Netlify dashboard
- Ensure `netlify.toml` is in the repository root

