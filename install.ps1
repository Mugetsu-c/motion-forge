# motion-forge installer for Windows (PowerShell 5+). Usage:
#   .\install.ps1              copy into ~\.agents\skills\motion-forge and link it for every agent found
#   .\install.ps1 -Link        junction to this folder instead of copying (for skill authors)
#   .\install.ps1 -Project DIR install into DIR\.agents\skills + DIR\.claude\skills only
param([switch]$Link, [string]$Project = "")
$ErrorActionPreference = "Stop"
$Src = $PSScriptRoot
$Root = if ($Project) { $Project } else { $HOME }
$Dest = Join-Path $Root ".agents\skills\motion-forge"
New-Item -ItemType Directory -Force -Path (Split-Path $Dest) | Out-Null
if ($Link) {
  if (Test-Path $Dest) { Remove-Item $Dest -Force -Recurse }
  New-Item -ItemType Junction -Path $Dest -Target $Src | Out-Null
} elseif ($Src -ne $Dest) {
  robocopy $Src $Dest /MIR /XD node_modules .git .mf-queue out /NFL /NDL /NJH /NJS /NP | Out-Null
}
Write-Host "skill: $Dest"

function Add-SkillLink($dir) {
  if (-not $Project -and -not (Test-Path (Split-Path $dir))) { return }
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $t = Join-Path $dir "motion-forge"
  if (Test-Path $t) { $i = Get-Item $t -Force; if (-not $i.LinkType) { Write-Host "skip $t (exists, not a link)"; return }; Remove-Item $t -Force -Recurse }
  New-Item -ItemType Junction -Path $t -Target $Dest | Out-Null; Write-Host "linked: $t"
}
Add-SkillLink (Join-Path $Root ".claude\skills")                  # Claude Code
if (-not $Project) {
  Add-SkillLink (Join-Path $HOME ".gemini\config\skills")          # Antigravity IDE
  Add-SkillLink (Join-Path $HOME ".cursor\skills")                 # Cursor
}
if (Get-Command npm -ErrorAction SilentlyContinue) { Push-Location (Join-Path $Dest "engine"); npm install --no-audit --no-fund --silent; Pop-Location; Write-Host "engine: npm packages installed" }
else { Write-Host "npm not found: install Node.js 18+ (winget install OpenJS.NodeJS.LTS), then npm install in $Dest\engine" }
$py = Get-Command py -ErrorAction SilentlyContinue; if (-not $py) { $py = Get-Command python -ErrorAction SilentlyContinue }
if ($py) { & $py.Source (Join-Path $Dest "scripts\mf.py") doctor } else { Write-Host "Python not found: winget install Python.Python.3.12" }
Write-Host "Next: ask your agent 'make a motion video about ...'"
