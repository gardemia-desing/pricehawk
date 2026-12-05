# Pricehawk installer for Windows.
# Usage (PowerShell):  irm https://raw.githubusercontent.com/st9ven/pricehawk/master/install.ps1 | iex
#
# What it does, nothing more:
#   1. Makes sure Node.js 18+ is installed (offers to install the LTS with winget).
#   2. Adds a "Pricehawk" shortcut to your desktop.
#   3. Starts Pricehawk, which opens the setup page in your browser.

$ErrorActionPreference = "Stop"
$Package = "github:st9ven/pricehawk"

function Write-Hawk($msg) { Write-Host "  $msg" }
Write-Host ""
Write-Host "  pricehawk installer" -ForegroundColor Yellow
Write-Host ""

function Get-NodeMajor {
  try { return [int]((& node -v) -replace '^v(\d+).*', '$1') } catch { return 0 }
}

if ((Get-NodeMajor) -lt 18) {
  Write-Hawk "Pricehawk needs Node.js 18 or newer."
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    $answer = Read-Host "  Install Node.js LTS now with winget? (Y/n)"
    if ($answer -eq "" -or $answer -match '^[yYsS]') {
      winget install -e --id OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements
      $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
    }
  }
  if ((Get-NodeMajor) -lt 18) {
    Write-Hawk "Install Node.js LTS from https://nodejs.org, then run this installer again."
    Start-Process "https://nodejs.org"
    return
  }
}
Write-Hawk "Node.js $(node -v) found."

if (Get-Command claude -ErrorAction SilentlyContinue) {
  Write-Hawk "Claude Code found: Pricehawk will use your Claude plan."
} else {
  Write-Hawk "Optional: install Claude Code (https://claude.com/claude-code) and run 'claude' once to sign in."
  Write-Hawk "Pricehawk works without it, and gets written briefs and smarter picks with it."
}

# Desktop shortcut so you never need the terminal again.
try {
  $desktop = [Environment]::GetFolderPath("Desktop")
  $shell = New-Object -ComObject WScript.Shell
  $lnk = $shell.CreateShortcut((Join-Path $desktop "Pricehawk.lnk"))
  $lnk.TargetPath = "powershell.exe"
  $lnk.Arguments = "-NoExit -ExecutionPolicy Bypass -Command `"npx.cmd -y $Package run`""
  $lnk.WorkingDirectory = $env:USERPROFILE
  $lnk.Description = "Start Pricehawk"
  $lnk.Save()
  Write-Hawk "Added a 'Pricehawk' shortcut to your desktop."
} catch {
  Write-Hawk "Couldn't add a desktop shortcut (not a problem)."
}

Write-Host ""
Write-Hawk "Starting Pricehawk. Your browser will open the setup page."
Write-Hawk "Keep this window open while Pricehawk works. Close it to stop."
Write-Host ""
Set-Location $env:USERPROFILE
& npx.cmd -y $Package run
