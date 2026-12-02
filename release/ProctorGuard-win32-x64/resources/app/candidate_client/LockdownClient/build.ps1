# PowerShell build script for Windows Lockdown Client
$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) {
    Write-Error "C# compiler not found at $csc"
    exit 1
}

Write-Host "Compiling LockdownClient.exe..." -ForegroundColor Cyan
& $csc /target:winexe /out:LockdownClient.exe /r:System.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll LockdownApp.cs

if ($LASTEXITCODE -eq 0) {
    Write-Host "BUILD SUCCESS: LockdownClient.exe generated successfully!" -ForegroundColor Green
} else {
    Write-Host "BUILD FAILED: Code $LASTEXITCODE" -ForegroundColor Red
}
