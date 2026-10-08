# Turns the black-background logo into transparent PNGs.
#   powershell -File scripts/make-transparent-logo.ps1 "C:\path\to\targettrace.jpg"
# Output (in public/):
#   logo-full-dark.png   full logo for DARK backgrounds   (white + gold, transparent)
#   logo-full-light.png  full logo for LIGHT backgrounds  (white parts become near-black, gold stays)
#   logo-mark-dark.png   symbol only, for dark backgrounds
#   logo-mark-light.png  symbol only, for light backgrounds
param([Parameter(Mandatory = $true)][string]$Source)
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public static class LogoKey {
  // Removes a black background: opacity comes from brightness, colour is "un-darkened".
  // lightVersion = true recolours the white/grey parts near-black so they show on a white page.
  public static Bitmap Run(Bitmap src, bool lightVersion) {
    int w = src.Width, h = src.Height;
    var rect = new Rectangle(0, 0, w, h);
    var inData = src.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
    byte[] buf = new byte[inData.Stride * h];
    Marshal.Copy(inData.Scan0, buf, 0, buf.Length);
    src.UnlockBits(inData);
    const double floor = 26.0; // anything this dark (JPEG noise, vignette) becomes fully transparent
    for (int y = 0; y < h; y++) {
      for (int x = 0; x < w; x++) {
        int i = y * inData.Stride + x * 4;
        double b = buf[i], g = buf[i + 1], r = buf[i + 2];
        double mx = Math.Max(r, Math.Max(g, b));
        double a = (mx - floor) / (255.0 - floor);
        if (a <= 0) { buf[i] = buf[i+1] = buf[i+2] = 0; buf[i + 3] = 0; continue; }
        if (a > 1) a = 1;
        // un-premultiply against black, then stretch so full-brightness pixels stay full
        double k = 255.0 / mx;
        double nr = Math.Min(255, r * k), ng = Math.Min(255, g * k), nb = Math.Min(255, b * k);
        if (lightVersion) {
          double mn = Math.Min(nr, Math.Min(ng, nb));
          double sat = (mx > 0) ? (Math.Max(nr, Math.Max(ng, nb)) - mn) / Math.Max(nr, Math.Max(ng, nb)) : 0;
          if (sat < 0.28) { nr = 18; ng = 18; nb = 20; }   // white / grey -> near-black
          else if (sat < 0.55) { double t = (sat - 0.28) / 0.27; nr = 18 + (nr - 18) * t; ng = 18 + (ng - 18) * t; nb = 20 + (nb - 20) * t; }
        }
        buf[i] = (byte)nb; buf[i + 1] = (byte)ng; buf[i + 2] = (byte)nr; buf[i + 3] = (byte)Math.Round(a * 255);
      }
    }
    var dst = new Bitmap(w, h, PixelFormat.Format32bppArgb);
    var outData = dst.LockBits(rect, ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
    Marshal.Copy(buf, 0, outData.Scan0, buf.Length);
    dst.UnlockBits(outData);
    return dst;
  }
}
"@ -ReferencedAssemblies System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$src = [System.Drawing.Bitmap]::FromFile($Source)

# trim transparent margins so the artwork fills the image, with a small even border
function Trim-Save($bmp, [System.Drawing.Rectangle]$region, [int]$maxSide, [string]$path) {
  $crop = $bmp.Clone($region, $bmp.PixelFormat)
  $minX = $crop.Width; $minY = $crop.Height; $maxX = 0; $maxY = 0
  for ($y = 0; $y -lt $crop.Height; $y += 2) { for ($x = 0; $x -lt $crop.Width; $x += 2) { if ($crop.GetPixel($x, $y).A -gt 24) { if ($x -lt $minX) { $minX = $x }; if ($x -gt $maxX) { $maxX = $x }; if ($y -lt $minY) { $minY = $y }; if ($y -gt $maxY) { $maxY = $y } } } }
  $pad = 14
  $minX = [Math]::Max(0, $minX - $pad); $minY = [Math]::Max(0, $minY - $pad)
  $maxX = [Math]::Min($crop.Width - 1, $maxX + $pad); $maxY = [Math]::Min($crop.Height - 1, $maxY + $pad)
  $tw = $maxX - $minX + 1; $th = $maxY - $minY + 1
  $scale = [Math]::Min(1.0, $maxSide / [Math]::Max($tw, $th))
  $ow = [int]($tw * $scale); $oh = [int]($th * $scale)
  $out = New-Object System.Drawing.Bitmap $ow, $oh, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($out)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($crop, [System.Drawing.Rectangle]::new(0, 0, $ow, $oh), [System.Drawing.Rectangle]::new($minX, $minY, $tw, $th), [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose(); $out.Save($path, [System.Drawing.Imaging.ImageFormat]::Png); $out.Dispose(); $crop.Dispose()
  "{0}  {1}x{2}  {3:N0} KB" -f $path.Replace($root + "\", ""), $ow, $oh, ((Get-Item $path).Length / 1KB)
}

$whole = [System.Drawing.Rectangle]::new(0, 0, $src.Width, $src.Height)
$symbol = [System.Drawing.Rectangle]::new(255, 105, 740, 665)   # house + skyline only, above the words
foreach ($variant in @(@("dark", $false), @("light", $true))) {
  $keyed = [LogoKey]::Run($src, $variant[1])
  Trim-Save $keyed $whole 1000 "$root\public\logo-full-$($variant[0]).png"
  Trim-Save $keyed $symbol 512 "$root\public\logo-mark-$($variant[0]).png"
  $keyed.Dispose()
}
$src.Dispose()
