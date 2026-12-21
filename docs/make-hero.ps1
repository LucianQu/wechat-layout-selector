Add-Type -AssemblyName System.Drawing
$bmp=[Drawing.Bitmap]::new(1600,760)
$g=[Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode=[Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint=[Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$bg=[Drawing.Drawing2D.LinearGradientBrush]::new([Drawing.Rectangle]::new(0,0,1600,760),[Drawing.Color]::FromArgb(14,34,50),[Drawing.Color]::FromArgb(14,80,76),20)
$g.FillRectangle($bg,0,0,1600,760)
$white=[Drawing.SolidBrush]::new([Drawing.Color]::White); $soft=[Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(191,220,217)); $mint=[Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(79,222,185))
$font1=[Drawing.Font]::new('Microsoft YaHei',30,[Drawing.FontStyle]::Bold); $font2=[Drawing.Font]::new('Microsoft YaHei',16); $font3=[Drawing.Font]::new('Microsoft YaHei',11,[Drawing.FontStyle]::Bold); $small=[Drawing.Font]::new('Segoe UI',11,[Drawing.FontStyle]::Bold)
$g.DrawString('OBSIDIAN  ×  WECHAT', $small,$mint,80,75)
$g.DrawString('公众号排版选择器',$font1,$white,78,145)
$g.DrawString('写完文章，选择你的排版。',$font2,$soft,82,258)
$g.DrawString('模板切换  /  文章背景  /  文字配色', $font3,$white,82,340)
$g.DrawString('预览效果  /  复制 HTML  /  粘贴草稿', $font3,$white,82,387)
$g.DrawString('真实插件预览 · 示例文章', $font3,$mint,82,625)
$g.DrawString('清新青绿', $font3,$white,920,80); $g.DrawString('排版台蓝色', $font3,$white,1265,80)
$im1=[Drawing.Image]::FromFile((Resolve-Path 'docs/screenshots/sample-green.png')); $im2=[Drawing.Image]::FromFile((Resolve-Path 'docs/screenshots/sample-blue.png'))
$g.DrawImage($im1,[Drawing.Rectangle]::new(850,130,315,510),[Drawing.Rectangle]::new(285,140,390,584),[Drawing.GraphicsUnit]::Pixel)
$g.DrawImage($im2,[Drawing.Rectangle]::new(1200,130,315,510),[Drawing.Rectangle]::new(285,140,390,544),[Drawing.GraphicsUnit]::Pixel)
$im1.Dispose();$im2.Dispose(); $g.Dispose();$bg.Dispose();$bmp.Save((Join-Path (Resolve-Path 'docs') 'hero.png'),[Drawing.Imaging.ImageFormat]::Png);$bmp.Dispose()

