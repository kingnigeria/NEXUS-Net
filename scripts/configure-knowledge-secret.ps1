param([string]$ProjectRef='eqdnlwzeewjvbouldxpn',[switch]$Rotate)
$ErrorActionPreference='Stop'
if($ProjectRef -notmatch '^[a-z]{20}$'){throw 'Invalid project reference'}
# Run only after reviewed code is installed. No secret is printed or passed on a command line.
$secretNames = gh secret list --repo kingnigeria/The-Nexus --env nexus-knowledge-export --json name | ConvertFrom-Json
if($LASTEXITCODE -ne 0){throw 'GitHub authentication or environment access is required.'}
if((-not $Rotate) -and ($secretNames.name -contains 'NEXUS_KNOWLEDGE_INGEST_SECRET')){throw 'Secret exists. Use -Rotate only when intentionally rotating both ends.'}
$bytes=New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$bridgeSecret=[Convert]::ToHexString($bytes).ToLowerInvariant()
$tempPath=Join-Path ([System.IO.Path]::GetTempPath()) ('nexus-ingest-'+[Guid]::NewGuid().ToString('N')+'.env')
try {
 New-Item -ItemType File -Path $tempPath | Out-Null
 $acl=Get-Acl -LiteralPath $tempPath
 $acl.SetAccessRuleProtection($true,$false)
 $identity=[System.Security.Principal.WindowsIdentity]::GetCurrent().Name
 $acl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new($identity,'FullControl','Allow'))
 Set-Acl -LiteralPath $tempPath -AclObject $acl
 [System.IO.File]::WriteAllText($tempPath,'NEXUS_KNOWLEDGE_INGEST_SECRET='+$bridgeSecret,[System.Text.UTF8Encoding]::new($false))
 npx --yes supabase@3.4.0 secrets set --remote=$ProjectRef --env-file $tempPath --yes
 if($LASTEXITCODE -ne 0){throw 'Supabase secret installation failed. Sign in locally and rerun; do not paste credentials into chat.'}
 $bridgeSecret | gh secret set NEXUS_KNOWLEDGE_INGEST_SECRET --repo kingnigeria/The-Nexus --env nexus-knowledge-export
 if($LASTEXITCODE -ne 0){throw 'GitHub secret installation failed. Rerun with -Rotate to replace both ends.'}
 gh variable set NEXUS_KNOWLEDGE_INGEST_URL --repo kingnigeria/The-Nexus --env nexus-knowledge-export --body "https://$ProjectRef.supabase.co/functions/v1/nexus-knowledge-ingest"
 if($LASTEXITCODE -ne 0){throw 'Endpoint variable installation failed.'}
 Write-Output 'Ingestion-only secret installed at both ends. No secret value was displayed.'
} finally {
 if(Test-Path -LiteralPath $tempPath){Remove-Item -LiteralPath $tempPath -Force}
 $bridgeSecret=$null
 [Array]::Clear($bytes,0,$bytes.Length)
}
