# PowerShell entry point; see _bash.ps1.
& "$PSScriptRoot/_bash.ps1" bootstrap $args
exit $LASTEXITCODE
