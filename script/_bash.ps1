# PowerShell shim for the bash scripts in script/: runs script/<name> with Git
# Bash so Windows PowerShell gets the same behavior as macOS/Linux. Resolve Git
# Bash from git.exe because plain `bash` on Windows is usually WSL.
$ErrorActionPreference = 'Stop'
# Wrappers pass their args as one array: splatting @args into another script
# makes PowerShell re-parse `--skip-db` as a parameter name.
$name, [string[]]$rest = $args[0], $args[1]
$git = (Get-Command git).Source
$bash = Join-Path (Split-Path (Split-Path $git)) 'bin\bash.exe'
if (-not (Test-Path $bash)) {
  throw "Git Bash not found at $bash"
}
& $bash "$($PSScriptRoot.Replace('\', '/'))/$name" @rest
exit $LASTEXITCODE
