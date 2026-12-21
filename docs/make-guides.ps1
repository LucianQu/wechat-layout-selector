Add-Type -AssemblyName System.Drawing
$root=(Resolve-Path 'docs/screenshots').Path
$marks=@{
 'layout.png'=@(@(18,96,530,35),@(18,364,530,32));
 'background.png'=@(@(18,213,530,31),@(18,97,530,32));
 'text-color.png'=@(@(18,142,530,32),@(18,460,530,32));
 'preview.png'=,(15,92,286,42)
}
foreach($entry in $marks.GetEnumerator()){
 $file=Join-Path $root $entry.Key; $src=[Drawing.Bitmap]::FromFile($file);$bmp=[Drawing.Bitmap]::new($src);$src.Dispose();
 $g=[Drawing.Graphics]::FromImage($bmp);$pen=[Drawing.Pen]::new([Drawing.Color]::FromArgb(255,64,76),4)
 foreach($r in $entry.Value){$g.DrawRectangle($pen,$r[0],$r[1],$r[2],$r[3])}
 $g.Dispose();$pen.Dispose();$bmp.Save((Join-Path $root ('guide-'+$entry.Key)),[Drawing.Imaging.ImageFormat]::Png);$bmp.Dispose()
}

