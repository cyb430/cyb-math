$ErrorActionPreference = 'Stop'
$net = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$out = Join-Path $PSScriptRoot 'build'
New-Item -ItemType Directory -Path $out -Force | Out-Null
& "$net\csc.exe" /nologo /codepage:65001 /target:winexe /platform:x64 /optimize+ /r:System.Numerics.dll /r:System.Xaml.dll "/r:$net\WPF\WindowsBase.dll" "/r:$net\WPF\PresentationCore.dll" "/r:$net\WPF\PresentationFramework.dll" "/win32icon:$PSScriptRoot\..\assets\icon.ico" "/out:$out\CYB-Desk.exe" "$PSScriptRoot\Desk.cs" "$PSScriptRoot\Exact.cs"
if ($LASTEXITCODE -ne 0) { throw 'WPF compilation failed' }
if ($env:CYB_DESK_TEST -eq '1') {
  $testFolder = Join-Path $out ("qa-"+[guid]::NewGuid().ToString("N"))
  $p = Start-Process -WindowStyle Hidden -FilePath "$out\CYB-Desk.exe" -ArgumentList @($testFolder,'en','--test') -Wait -PassThru
  if ($p.ExitCode -ne 0) { throw "Native desk test failed $($p.ExitCode)" }
  Write-Output 'PASS WPF arithmetic, reuse, tool filtering, pin and history'
}
