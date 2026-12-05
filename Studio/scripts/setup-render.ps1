[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$nodeHome = Join-Path $root 'Dependencies/Node'
$nodeExe = Join-Path $nodeHome 'node.exe'
$nodeVersion = 'v26.13.1'
$nodeExeHash = 'f5109dc868ec38703ad8f305e0aceece717cb60d4889873f434017af4e96cccb'
$nodeZipHash = 'e2edda75bfb089654705cf65a13b58933bfd5f57148e8ebda916f58a2474f1f7'
if (!(Test-Path -LiteralPath $nodeHome)) {
    $archiveName = "node-$nodeVersion-win-x64"
    $installers = Join-Path $root 'runtime-state/installers'
    [IO.Directory]::CreateDirectory($installers) | Out-Null
    $archive = Join-Path $installers "$archiveName.zip"
    if (!(Test-Path -LiteralPath $archive)) {
        $partial = "$archive.part"
        & curl.exe -fLsS --retry 2 --connect-timeout 20 --continue-at - --output $partial "https://nodejs.org/dist/$nodeVersion/$archiveName.zip"
        if ($LASTEXITCODE) { throw 'Node download was interrupted. Run setup again to resume.' }
        if ((Get-FileHash -LiteralPath $partial).Hash -ine $nodeZipHash) { throw "Node archive checksum failed: $partial" }
        [IO.File]::Move($partial, $archive)
    } elseif ((Get-FileHash -LiteralPath $archive).Hash -ine $nodeZipHash) {
        throw "Node archive checksum failed: $archive"
    }
    $staging = Join-Path $installers ([Guid]::NewGuid().ToString())
    Expand-Archive -LiteralPath $archive -DestinationPath $staging
    $source = (Resolve-Path -LiteralPath (Join-Path $staging $archiveName)).Path
    $destination = [IO.Path]::GetFullPath($nodeHome)
    if ([IO.Path]::GetDirectoryName($source) -ine [IO.Path]::GetFullPath($staging) -or
        [IO.Path]::GetDirectoryName($destination) -ine [IO.Path]::GetFullPath((Join-Path $root 'Dependencies'))) {
        throw 'Node install paths leave the selected staging or dependency directory'
    }
    [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($destination)) | Out-Null
    [IO.Directory]::Move($source, $destination)
    [IO.Directory]::Delete($staging)
}
if (!(Test-Path -LiteralPath $nodeExe) -or (Get-FileHash -LiteralPath $nodeExe).Hash -ine $nodeExeHash -or
    !(Test-Path -LiteralPath (Join-Path $nodeHome 'node_modules/npm/bin/npm-cli.js'))) {
    throw 'The Studio-owned Node installation differs from its tested distribution'
}
$env:Path = "$nodeHome;$env:Path"
$starter = Join-Path $root 'assets/remotion-starter'
$installed = Join-Path $starter 'node_modules'
$shared = Join-Path $root 'node_modules'
if (!(Test-Path -LiteralPath (Join-Path $installed '@remotion/cli/package.json'))) {
    Push-Location $starter
    try {
        npm.cmd ci --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'Installing the locked renderer failed' }
    } finally { Pop-Location }
}
if (Test-Path -LiteralPath $shared) {
    $item = Get-Item -LiteralPath $shared
    if ($item.LinkType -ne 'Junction' -or [IO.Path]::GetFullPath($item.Target) -ne [IO.Path]::GetFullPath($installed)) {
        throw 'An existing root node_modules needs engineering review'
    }
} else {
    New-Item -ItemType Junction -Path $shared -Target $installed | Out-Null
}
$relativeBrowser = '.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64/chrome-headless-shell.exe'
if (!(Test-Path -LiteralPath (Join-Path $root $relativeBrowser)) -and !(Test-Path -LiteralPath (Join-Path $installed $relativeBrowser))) {
    Push-Location $starter
    try {
        & (Join-Path $installed '.bin/remotion.cmd') browser ensure
        if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath (Join-Path $installed $relativeBrowser))) {
            throw 'The locked renderer could not install its managed browser'
        }
    } finally { Pop-Location }
}
Write-Output 'The episode queue resolves the Studio-owned renderer through its parent.'
