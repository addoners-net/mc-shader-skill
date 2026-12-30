# Installs only this skill's curated, original resources; no third-party bundles.
[CmdletBinding()]
param([string]$CodexHome = $(if($env:CODEX_HOME){$env:CODEX_HOME}else{Join-Path $HOME '.codex'}))
$ErrorActionPreference='Stop'
$src=$PSScriptRoot
$target=Join-Path (Join-Path $CodexHome 'skills') 'mc-shader-engineering'
if(Test-Path -LiteralPath $target){ throw "Skill folder already exists: $target. Review it before replacing; installer never overwrites an existing skill." }
$files=@('SKILL.md','LICENSE','agents/openai.yaml','scripts/inspect-pack.mjs','scripts/inspect-pack.test.mjs','scripts/validate-skill.mjs','scripts/audit-vanilla.mjs','scripts/audit-vanilla.test.mjs','scripts/compare-runs.mjs','scripts/compare-runs.test.mjs','CREDITS.md')
$files+= @(Get-ChildItem -LiteralPath (Join-Path $src 'references') -File -Filter '*.md' | ForEach-Object {"references/"+$_.Name})
foreach($rel in $files){ if(-not (Test-Path -LiteralPath (Join-Path $src $rel) -PathType Leaf)){throw "Missing $rel"} }
New-Item -ItemType Directory -Path $target -Force | Out-Null
foreach($rel in $files){
  $dest=Join-Path $target $rel
  New-Item -ItemType Directory -Path (Split-Path -Parent $dest) -Force | Out-Null
  Copy-Item -LiteralPath (Join-Path $src $rel) -Destination $dest
}
Write-Output "Installed Minecraft Shader Engineering: $target"
