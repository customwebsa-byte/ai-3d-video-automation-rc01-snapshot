[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidateSet('runtime','qwen','audit','whisper','customVoice','voiceDesign')]
    [string[]]$Part
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
[void][IO.Directory]::CreateDirectory((Join-Path $root 'runtime-state'))
$locks = Get-Content -Raw -LiteralPath (Join-Path $root 'assets/voice/model-lock.json') | ConvertFrom-Json
$profile = Get-Content -Raw -LiteralPath (Join-Path $root 'assets/voice/sample-audio-narrator-v1.json') | ConvertFrom-Json

function Invoke-SetupCommand($Executable, $Arguments) {
    & $Executable @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Executable exited with $LASTEXITCODE" }
}

function Install-Runtime($Name, $Packages, [switch]$Qwen) {
    $folder = Join-Path $root "Dependencies/$Name"
    New-Item -ItemType Directory -Force $folder | Out-Null
    $python = Join-Path $folder 'python.exe'
    if (!(Test-Path -LiteralPath $python)) {
        $seed = Join-Path $root 'assets/voice/python-bootstrap'
        if (!(Test-Path -LiteralPath (Join-Path $seed 'python312.dll'))) {
            throw 'The 3D-owned Python 3.12 bootstrap was not found'
        }
        Get-ChildItem -LiteralPath $seed -File | Copy-Item -Destination $folder
    }
    @('python312.zip', '.', 'Lib/site-packages', 'import site') |
        Set-Content -LiteralPath (Join-Path $folder 'python312._pth') -Encoding ascii
    $pip = Join-Path $folder 'pip.pyz'
    if (!(Test-Path -LiteralPath $pip)) {
        Invoke-SetupCommand 'curl.exe' @('-fLsS','--retry','2','--connect-timeout','20',
            '-o',"$pip.part",'https://bootstrap.pypa.io/pip/pip.pyz')
        Move-Item -LiteralPath "$pip.part" -Destination $pip
    }
    $env:TMP = $env:TEMP = Join-Path $folder 'scratch'
    New-Item -ItemType Directory -Force $env:TEMP | Out-Null
    $pipArgs = @($pip,'install','--disable-pip-version-check','--timeout','120','--retries','2')
    if ($Qwen) {
        Invoke-SetupCommand $python ($pipArgs + @("torch==$($profile.packages.torch)","torchaudio==$($profile.packages.torch)",'--index-url',
            'https://download.pytorch.org/whl/cu126'))
        Invoke-SetupCommand $python ($pipArgs + @('setuptools','wheel'))
        Invoke-SetupCommand $python ($pipArgs + @('--no-build-isolation','sox==1.5.0'))
    }
    Invoke-SetupCommand $python ($pipArgs + $Packages)
}

function Get-Model($Lock) {
    foreach ($file in $Lock.files) {
        if ($file.sha256 -notmatch '^[0-9a-f]{64}$') { throw "Missing SHA-256 for $($file.path)" }
        $target = Join-Path (Join-Path $root $Lock.local) $file.path
        New-Item -ItemType Directory -Force (Split-Path $target -Parent) | Out-Null
        if (Test-Path -LiteralPath $target) {
            if ((Get-Item -LiteralPath $target).Length -ne $file.size) {
                throw "Incorrect size for $target"
            }
            if ((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -ine $file.sha256) {
                throw "Incorrect SHA-256 for $target"
            }
            continue
        }
        $url = "https://huggingface.co/$($Lock.repo)/resolve/$($Lock.revision)/$($file.path)"
        Write-Host "Downloading $($file.path) ($($file.size) bytes)"
        $temporary = "$target.part"
        if (!(Test-Path -LiteralPath $temporary) -or (Get-Item -LiteralPath $temporary).Length -lt $file.size) {
            Invoke-SetupCommand 'curl.exe' @('-fL','--connect-timeout','20','--speed-limit','1024','--speed-time','60',
                '--retry','2','--continue-at','-','--output',$temporary,$url)
        }
        if ((Get-Item -LiteralPath $temporary).Length -ne $file.size -or
            (Get-FileHash -LiteralPath $temporary -Algorithm SHA256).Hash -ine $file.sha256) {
            throw "Incomplete or mismatched download for $($file.path)"
        }
        Move-Item -LiteralPath $temporary -Destination $target
    }
}

foreach ($item in $Part) {
    switch ($item) {
        'qwen' {
            Get-Model $locks.qwen
            $manifest = Join-Path $root 'assets/voice/base-manifest.json'
            $target = Join-Path (Join-Path $root $locks.qwen.local) 'manifest.json'
            if (!(Test-Path -LiteralPath $target)) { Copy-Item -LiteralPath $manifest -Destination $target }
        }
        'customVoice' { Get-Model $locks.customVoice }
        'voiceDesign' { Get-Model $locks.voiceDesign }
        'whisper' { Get-Model $locks.whisper }
        'runtime' {
            Install-Runtime 'QwenTTS' @("qwen-tts==$($profile.packages.'qwen-tts')",
                "transformers==$($profile.packages.transformers)", "soundfile==$($profile.packages.soundfile)") -Qwen
        }
        'audit' {
            Install-Runtime 'VideoAnalysis' @('faster-whisper==1.2.1', 'numpy==2.5.5',
                "soundfile==$($profile.packages.soundfile)", 'Pillow==12.0.0')
        }
    }
}
