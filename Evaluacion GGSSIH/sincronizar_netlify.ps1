# ==============================================================================
# sincronizar_netlify.ps1
# Sincroniza los archivos de runtime hacia netlify_deploy/, elimina huérfanos,
# excluye documentación/scripts de desarrollo y genera netlify_deploy/_headers.
# NO despliega automáticamente en Netlify.
# ==============================================================================

[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

$Raiz = $PSScriptRoot
$Destino = Join-Path $Raiz 'netlify_deploy'

$ArchivosRequeridos = @(
  'index.html',
  'javascript\vendor\jspdf.umd.min.js',
  'javascript\servicios\generador-pdf-vectorial.js',
  'javascript\aplicacion-principal.js',
  'estilos\css\principal.css'
)

foreach ($req in $ArchivosRequeridos) {
  $rutaReq = Join-Path $Raiz $req
  if (-not (Test-Path -LiteralPath $rutaReq -PathType Leaf)) {
    throw "Falta archivo de runtime requerido antes de sincronizar: $req"
  }
}

if (-not (Test-Path -LiteralPath $Destino -PathType Container)) {
  New-Item -ItemType Directory -Path $Destino -Force | Out-Null
}

# Recolectar archivos de runtime permitidos (excluyendo *.md, *.ps1, codigo_apps_script.js)
$DirectoriosRuntime = @('activos', 'estilos', 'javascript')
$ArchivosOrigen = New-Object System.Collections.Generic.List[string]
$ArchivosOrigen.Add('index.html')

foreach ($dir in $DirectoriosRuntime) {
  $rutaDir = Join-Path $Raiz $dir
  if (Test-Path -LiteralPath $rutaDir -PathType Container) {
    Get-ChildItem -LiteralPath $rutaDir -Recurse -File | ForEach-Object {
      $ext = $_.Extension.ToLowerInvariant()
      $nombre = $_.Name.ToLowerInvariant()
      if ($ext -eq '.md' -or $ext -eq '.ps1' -or $nombre -eq 'codigo_apps_script.js') {
        return
      }
      $rel = $_.FullName.Substring($Raiz.Length).TrimStart('\', '/')
      $ArchivosOrigen.Add($rel)
    }
  }
}

$ConjuntoEsperado = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::OrdinalIgnoreCase)
$Copiados = 0

foreach ($rel in $ArchivosOrigen) {
  [void]$ConjuntoEsperado.Add($rel)
  $srcPath = Join-Path $Raiz $rel
  $dstPath = Join-Path $Destino $rel
  $dstParent = Split-Path -Path $dstPath -Parent

  if (-not (Test-Path -LiteralPath $dstParent -PathType Container)) {
    New-Item -ItemType Directory -Path $dstParent -Force | Out-Null
  }

  Copy-Item -LiteralPath $srcPath -Destination $dstPath -Force
  $Copiados++
}

# Escribir _headers anti-caché para raíz e index.html (UTF-8 sin BOM, LF)
$HeadersPath = Join-Path $Destino '_headers'
$HeadersContenido = "/`n  Cache-Control: no-cache, must-revalidate`n/index.html`n  Cache-Control: no-cache, must-revalidate`n"
$Utf8SinBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($HeadersPath, $HeadersContenido, $Utf8SinBom)
[void]$ConjuntoEsperado.Add('_headers')

# Eliminar archivos huérfanos en netlify_deploy/
$HuerfanosEliminados = 0
Get-ChildItem -LiteralPath $Destino -Recurse -File | ForEach-Object {
  $relDst = $_.FullName.Substring($Destino.Length).TrimStart('\', '/')
  if (-not $ConjuntoEsperado.Contains($relDst)) {
    Remove-Item -LiteralPath $_.FullName -Force
    $HuerfanosEliminados++
  }
}

# Eliminar carpetas vacías remanentes en netlify_deploy/
Get-ChildItem -LiteralPath $Destino -Recurse -Directory |
  Sort-Object { $_.FullName.Length } -Descending |
  ForEach-Object {
    if ((Get-ChildItem -LiteralPath $_.FullName -Force | Measure-Object).Count -eq 0) {
      Remove-Item -LiteralPath $_.FullName -Force
    }
  }

# Verificación SHA-256 de todos los archivos sincronizados
$Diferencias = 0
foreach ($rel in $ArchivosOrigen) {
  $hSrc = (Get-FileHash -LiteralPath (Join-Path $Raiz $rel) -Algorithm SHA256).Hash
  $hDst = (Get-FileHash -LiteralPath (Join-Path $Destino $rel) -Algorithm SHA256).Hash
  if ($hSrc -ne $hDst) {
    Write-Error "Desajuste SHA-256 en: $rel"
    $Diferencias++
  }
}

# Verificar ausencia de archivos prohibidos en netlify_deploy/
$Prohibidos = Get-ChildItem -LiteralPath $Destino -Recurse -File | Where-Object {
  $_.Extension.ToLowerInvariant() -in @('.md', '.ps1') -or $_.Name.ToLowerInvariant() -eq 'codigo_apps_script.js'
}
if ($Prohibidos) {
  throw ("Archivos prohibidos encontrados en netlify_deploy: " + (($Prohibidos | ForEach-Object { $_.Name }) -join ', '))
}

if ($Diferencias -gt 0) {
  throw "La sincronización finalizó con $Diferencias discrepancias SHA-256."
}

Write-Output "Sincronización netlify_deploy completada con éxito."
Write-Output "  Archivos runtime sincronizados y verificados (SHA-256): $Copiados"
Write-Output "  Archivos huérfanos eliminados: $HuerfanosEliminados"
Write-Output "  Archivo _headers generado: $HeadersPath"
