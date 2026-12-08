<#
.SYNOPSIS
    Validates and packages BundleStacker into a Chrome Web Store-ready ZIP in dist/.
#>
[CmdletBinding()]
param(
    [string]$OutDir = "dist"
)

$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$ManifestPath = Join-Path $RootDir "manifest.json"

if (-not (Test-Path $ManifestPath)) {
    throw "manifest.json not found at $ManifestPath"
}

$Manifest = Get-Content -Path $ManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json

if ($Manifest.manifest_version -ne 3) {
    throw "manifest_version must be 3 (found: $($Manifest.manifest_version))"
}
if ([string]::IsNullOrWhiteSpace($Manifest.name)) {
    throw "manifest.json is missing 'name'"
}
if ([string]::IsNullOrWhiteSpace($Manifest.version)) {
    throw "manifest.json is missing 'version'"
}
if ($Manifest.description.Length -gt 132) {
    throw "manifest.json description exceeds 132 characters ($($Manifest.description.Length))"
}

# Verify icon files referenced by manifest.json exist
$IconPaths = @()
if ($Manifest.icons) {
    $IconPaths += $Manifest.icons.PSObject.Properties.Value
}
if ($Manifest.action -and $Manifest.action.default_icon) {
    $IconPaths += $Manifest.action.default_icon.PSObject.Properties.Value
}
foreach ($RelIcon in ($IconPaths | Select-Object -Unique)) {
    $FullIcon = Join-Path $RootDir $RelIcon
    if (-not (Test-Path $FullIcon)) {
        throw "Referenced icon file not found: $RelIcon"
    }
}

$SafeName = ($Manifest.name -replace '[^a-zA-Z0-9_-]', '-').ToLower()
$TargetOutDir = Join-Path $RootDir $OutDir
if (-not (Test-Path $TargetOutDir)) {
    New-Item -ItemType Directory -Path $TargetOutDir | Out-Null
}

$ZipName = "$SafeName-v$($Manifest.version).zip"
$ZipPath = Join-Path $TargetOutDir $ZipName
if (Test-Path $ZipPath) {
    Remove-Item -Path $ZipPath -Force
}

# Only ship runtime extension files required by Chrome
$IncludePaths = @(
    "manifest.json",
    "background",
    "content",
    "popup",
    "icons\icon-16.png",
    "icons\icon-48.png",
    "icons\icon-128.png"
)

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$FileStream = [System.IO.File]::Open($ZipPath, [System.IO.FileMode]::Create)
try {
    $Archive = New-Object System.IO.Compression.ZipArchive(
        $FileStream,
        [System.IO.Compression.ZipArchiveMode]::Create,
        $false
    )
    try {
        foreach ($RelPath in $IncludePaths) {
            $FullPath = Join-Path $RootDir $RelPath
            if (-not (Test-Path $FullPath)) {
                throw "Expected extension path missing: $RelPath"
            }
            if ((Get-Item $FullPath).PSIsContainer) {
                $Files = Get-ChildItem -Path $FullPath -Recurse -File
            } else {
                $Files = @(Get-Item $FullPath)
            }
            foreach ($File in $Files) {
                $EntryName = $File.FullName.Substring($RootDir.Length + 1) -replace '\\', '/'
                [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                    $Archive,
                    $File.FullName,
                    $EntryName,
                    [System.IO.Compression.CompressionLevel]::Optimal
                ) | Out-Null
            }
        }
    } finally {
        $Archive.Dispose()
    }
} finally {
    $FileStream.Dispose()
}

$SizeKB = [math]::Round((Get-Item $ZipPath).Length / 1KB, 2)
Write-Host "Packaged $ZipPath ($SizeKB KB)"
