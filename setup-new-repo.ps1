# PowerShell script to set up a new GitHub repository
# Run this script after creating your new GitHub repository

param(
    [Parameter(Mandatory=$true)]
    [string]$NewRepoUrl
)

Write-Host "=== Setting Up New GitHub Repository ===" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check current status
Write-Host "Step 1: Checking current git status..." -ForegroundColor Yellow
git status

Write-Host ""
Write-Host "Do you want to commit all current changes? (Y/N)" -ForegroundColor Yellow
$commitChoice = Read-Host
if ($commitChoice -eq "Y" -or $commitChoice -eq "y") {
    Write-Host "Staging all changes..." -ForegroundColor Yellow
    git add .
    
    Write-Host "Enter commit message (or press Enter for default):" -ForegroundColor Yellow
    $commitMsg = Read-Host
    if ([string]::IsNullOrWhiteSpace($commitMsg)) {
        $commitMsg = "Prepare for new repository setup"
    }
    
    git commit -m $commitMsg
    Write-Host "Changes committed!" -ForegroundColor Green
}

# Step 2: Remove or rename old remote
Write-Host ""
Write-Host "Step 2: Updating remote repository..." -ForegroundColor Yellow
Write-Host "Do you want to:" -ForegroundColor Yellow
Write-Host "1. Remove old remote completely"
Write-Host "2. Rename old remote to 'old-origin' (keeps as backup)"
$remoteChoice = Read-Host "Enter choice (1 or 2)"

if ($remoteChoice -eq "1") {
    git remote remove origin
    Write-Host "Old remote removed." -ForegroundColor Green
} else {
    git remote rename origin old-origin
    Write-Host "Old remote renamed to 'old-origin'." -ForegroundColor Green
}

# Step 3: Add new remote
Write-Host ""
Write-Host "Step 3: Adding new remote..." -ForegroundColor Yellow
git remote add origin $NewRepoUrl
Write-Host "New remote added: $NewRepoUrl" -ForegroundColor Green

# Step 4: Verify remote
Write-Host ""
Write-Host "Step 4: Verifying remote configuration..." -ForegroundColor Yellow
git remote -v

# Step 5: Switch to main branch
Write-Host ""
Write-Host "Step 5: Preparing main branch..." -ForegroundColor Yellow
git checkout main
git branch -M main

# Step 6: Push to new repository
Write-Host ""
Write-Host "Step 6: Ready to push to new repository!" -ForegroundColor Yellow
Write-Host "Run the following command to push:" -ForegroundColor Cyan
Write-Host "  git push -u origin main" -ForegroundColor White
Write-Host ""
Write-Host "Or run 'git push -u origin main --force' if you need to overwrite" -ForegroundColor Yellow

