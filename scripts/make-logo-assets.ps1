# Builds the small logo images from the full logo.
#   powershell -File scripts/make-logo-assets.ps1 "C:\path\to\targettrace.jpg"
# Output: public/logo-mark.png, public/logo-full.jpg, src/app/icon.png, src/app/apple-icon.png
param([Parameter(Mandatory = $true)][string]$Source)
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$src = [System.Drawing.Bitmap]::FromFile($Source)

# The symbol (house + skyline) sits in this part of the 1254x1254 logo. The words start below y=775.
$sx = 255; $sy = 105; $sw = 740; $sh = 665
$side = 760

function Avg-Row($bmp, $y, $x0, $x1) {
  $r = 0; $g = 0; $b = 0; $n = 0
  for ($x = $x0; $x -lt $x1; $x += 4) { $c = $bmp.GetPixel($x, $y); $r += $c.R; $g += $c.G; $b += $c.B; $n++ }
  [System.Drawing.Color]::FromArgb([int]($r / $n), [int]($g / $n), [int]($b / $n))
}
$top = Avg-Row $src $sy $sx ($sx + $sw)
$bottom = Avg-Row $src ($sy + $sh - 1) $sx ($sx + $sw)

$canvas = New-Object System.Drawing.Bitmap $side, $side
$g = [System.Drawing.Graphics]::FromImage($canvas)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$grad = New-Object System.Drawing.Drawing2D.LinearGradientBrush ([System.Drawing.Point]::new(0, 0)), ([System.Drawing.Point]::new(0, $side)), $top, $bottom
$g.FillRectangle($grad, 0, 0, $side, $side)
$dx = [int](($side - $sw) / 2); $dy = [int](($side - $sh) / 2)
$g.DrawImage($src, [System.Drawing.Rectangle]::new($dx, $dy, $sw, $sh), [System.Drawing.Rectangle]::new($sx, $sy, $sw, $sh), [System.Drawing.GraphicsUnit]::Pixel)
$g.Dispose(); $grad.Dispose()

function Save-Size($bmp, $size, $path) {
  $out = New-Object System.Drawing.Bitmap $size, $size
  $gg = [System.Drawing.Graphics]::FromImage($out)
  $gg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $gg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $gg.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $gg.DrawImage($bmp, 0, 0, $size, $size)
  $gg.Dispose()
  $out.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $out.Dispose()
  "{0}  {1}x{1}  {2:N0} KB" -f $path.Replace($root + "\", ""), $size, ((Get-Item $path).Length / 1KB)
}
Save-Size $canvas 256 "$root\public\logo-mark.png"
Save-Size $canvas 512 "$root\src\app\icon.png"
Save-Size $canvas 180 "$root\src\app\apple-icon.png"
Copy-Item -LiteralPath $Source -Destination "$root\public\logo-full.jpg" -Force
"public\logo-full.jpg  (full logo, copied)"
$canvas.Dispose(); $src.Dispose()
