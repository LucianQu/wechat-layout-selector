const {Plugin, Modal, Notice, MarkdownView, MarkdownRenderer, PluginSettingTab, Setting} = require('obsidian');

// 配色和结构来自本机 wechat-mp-ops 的四套主题及 qu-xinwen 的蓝色预览。
const THEMES = {
  qbit: {name:'清新青绿', text:'#000000', title:'#3e3e3e', accent:'#00997f', accent2:'#3e3e3e', bg:'#ffffff', inner:'#ffffff', quote:'#f8f8f8', quoteBorder:'#00997f', mark:'#e4f5ef', markText:'#00997f', pad:'0 16px 24px', line:'2', qbit:true},
  serif: {name:'墨韵宋体', text:'#3e3e3e', title:'#333333', accent:'#333333', accent2:'#333333', bg:'#ffffff', inner:'#ffffff', quote:'#f7f7f7', quoteBorder:'#555555', mark:'#ededed', markText:'#333333', pad:'0 16px 24px', line:'2', serif:true},
  purple: {name:'紫韵科技', text:'#515f7e', title:'#261538', accent:'#6423b5', accent2:'#261538', bg:'#ffffff', inner:'#ffffff', quote:'#f7f3fc', quoteBorder:'#8c5cff', mark:'#e7d8ff', markText:'#261538', pad:'0 16px 24px', line:'2', purple:true},
  neutral: {name:'简洁中性（排版助手）', text:'#333333', title:'#222222', accent:'#555555', accent2:'#333333', bg:'#ffffff', inner:'#ffffff', quote:'#f7f7f7', quoteBorder:'#bbbbbb', mark:'#fff3bf', markText:'#333333', pad:'8px 16px 24px', line:'1.85'},
  huashu: {name:'奶油珊瑚', text:'#3d3429', title:'#2a2218', accent:'#e07a5f', accent2:'#8b5a45', bg:'linear-gradient(180deg,#fffefb 0%,#fcfaf6 42%,#faf6ee 100%)', inner:'transparent', quote:'#fff8f0', quoteBorder:'#ecd4c4', mark:'#ffeede', markText:'#8a4a32', pad:'18px 10px 28px', line:'2.0'},
  tech: {name:'科技蓝', text:'#243240', title:'#0f2a43', accent:'#2563eb', accent2:'#466b52', bg:'#eef3f8', inner:'#ffffff', quote:'#f0f6ff', quoteBorder:'#2563eb', mark:'#e7f0ff', markText:'#1d4ed8'},
  minimal: {name:'极简', text:'#2b2b2b', title:'#111111', accent:'#333333', accent2:'#555555', bg:'#ffffff', inner:'#ffffff', quote:'#f7f7f7', quoteBorder:'#333333', mark:'#fff3bf', markText:'#8a6d00'},
  baokuan: {name:'爆款风', text:'#2c2c2c', title:'#1a1a1a', accent:'#e63946', accent2:'#1d3557', bg:'#ffffff', inner:'#ffffff', quote:'#fafafa', quoteBorder:'#e0e0e0', mark:'#fff3bf', markText:'#8a6d00'},
  blue: {name:'排版台蓝色', text:'#102235', title:'#102235', accent:'#1683ff', accent2:'#06b6d4', bg:'#ffffff', inner:'#ffffff', quote:'#f4fbff', quoteBorder:'#1683ff', mark:'#fff2a8', markText:'#102235', blue:true}
};

// 图片排版：默认设置与可选样式。
const IMAGE_DEFAULTS = {perRow:1, frame:'cream', caption:true};
const IMAGE_FRAMES = {
  cream: {name:'奶油卡片（参考文章同款）'},
  theme: {name:'主题浅底卡片'},
  line: {name:'仅细边框'},
  none: {name:'无边框'}
};
const THEME_FRAME = {
  qbit:{bg:'#F0FAF7', border:'#C6E9DF', cap:'#7E9C94'},
  neutral:{bg:'#F8F8F8', border:'#E3E3E3', cap:'#8C8C8C'},
  purple:{bg:'#F7F3FC', border:'#E3D5F7', cap:'#8E82A6'},
  serif:{bg:'#FAF8F2', border:'#E4DCCB', cap:'#998F7E'},
  huashu:{bg:'#FFF8F0', border:'#ECD4C4', cap:'#A6917F'},
  tech:{bg:'#F1F6FC', border:'#D3E3F5', cap:'#8494A6'},
  minimal:{bg:'#F7F7F7', border:'#E2E2E2', cap:'#8E8E8E'},
  baokuan:{bg:'#F7F7F7', border:'#E4E4E4', cap:'#8E8E8E'},
  blue:{bg:'#F4FBFF', border:'#CFE6F7', cap:'#7D94A8'}
};

function resolveImageFrame(themeKey, name) {
  if (name === 'theme') {
    const f = THEME_FRAME[themeKey] || THEME_FRAME.neutral;
    return {bg:f.bg, border:'1px solid ' + f.border, cap:f.cap};
  }
  if (name === 'line') return {bg:'#FFFFFF', border:'1px solid #DDD7CC', cap:'#948E82'};
  if (name === 'none') return {bg:'transparent', border:'none', cap:'#8C8C8C'};
  // cream：参考文章中的奶油底圆角卡片（文章原样式只有背景，这里按需求补上一圈浅描边）。
  return {bg:'#FFF8EC', border:'1px solid #F1DFC5', cap:'#A89F94'};
}

// 图注取图片的 alt 文字；只有文件名（如 p1.png、Pasted image 2026….png）不算图注。
function imageCaptionOf(img) {
  let alt = (img.getAttribute('alt') || '').trim();
  if (!alt && img.parentElement) alt = (img.parentElement.getAttribute('alt') || '').trim();
  if (!alt) return '';
  if (/\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i.test(alt)) return '';
  if (/^Pasted image \d+/i.test(alt)) return '';
  return alt;
}

function buildImageRow(doc, items, cols, opts, themeKey) {
  const single = cols === 1;
  const width = single ? 100 : (cols === 2 ? 48.6 : 32.2);
  const f = resolveImageFrame(themeKey, opts.frame);
  const framed = opts.frame !== 'none';
  const pad = framed ? (single ? '10px 10px 12px' : '6px 6px 6px') : '0';
  const radius = framed ? (single ? '14px' : '10px') : '0';
  const imgRadius = single ? '8px' : '6px';

  const row = doc.createElement('section');
  row.setAttribute('style', `margin:${single ? '8px 0 24px' : '4px 0 14px'};text-align:center;font-size:0;line-height:0;`);

  for (const item of items) {
    const col = doc.createElement('section');
    col.setAttribute('style', single
      ? 'display:block;width:100%;margin:0;text-align:center;font-size:0;line-height:0;'
      : `display:inline-block;width:${width}%;vertical-align:top;margin:0 0.5% 10px;text-align:center;font-size:0;line-height:0;`);

    const card = doc.createElement('section');
    card.setAttribute('style', `background:${f.bg};border:${f.border};border-radius:${radius};padding:${pad};text-align:center;line-height:normal;`);

    const img = doc.createElement('img');
    img.setAttribute('src', item.src);
    if (item.alt) img.setAttribute('alt', item.alt);
    img.setAttribute('style', `width:100%;max-width:100%;height:auto;display:block;margin:0 auto;border-radius:${imgRadius};`);
    card.appendChild(img);

    if (opts.caption !== false && item.caption) {
      const p = doc.createElement('p');
      p.setAttribute('style', `margin:${single ? '10px 0 0' : '6px 0 0'};font-size:${single ? '13px' : '12px'};line-height:1.55;color:${f.cap};text-align:center;letter-spacing:0;font-weight:normal;word-break:break-word;`);
      p.textContent = item.caption;
      card.appendChild(p);
    }

    col.appendChild(card);
    row.appendChild(col);
  }
  return row;
}

// 把连续的“仅含图片”的段落按每行张数重排成并排卡片，并为每张图片加居中卡片与图注。
function layoutImages(doc, body, options, themeKey) {
  const opts = Object.assign({}, IMAGE_DEFAULTS, options || {});
  const perRow = Math.min(3, Math.max(1, parseInt(opts.perRow, 10) || 1));

  const isImageOnlyBlock = el => {
    if (!el.querySelector('img')) return false;
    if (el.textContent.replace(/\s+/g, '') !== '') return false;
    return true;
  };
  const candidates = [];
  body.querySelectorAll('p,figure').forEach(el => {
    if (!isImageOnlyBlock(el)) return;
    if ([...el.querySelectorAll('p,figure')].some(d => isImageOnlyBlock(d))) return;
    candidates.push(el);
  });
  if (!candidates.length) return;

  const nextAfter = (el) => {
    let n = el;
    while (n && n !== body) {
      if (n.nextElementSibling) return n.nextElementSibling;
      n = n.parentElement;
    }
    return null;
  };
  const adjacent = (a, b) => {
    const n = nextAfter(a);
    return !!n && (n === b || n.contains(b));
  };

  const groups = [];
  let current = [];
  let prev = null;
  for (const el of candidates) {
    if (prev && adjacent(prev, el)) current.push(el);
    else { if (current.length) groups.push(current); current = [el]; }
    prev = el;
  }
  if (current.length) groups.push(current);

  for (const group of groups) {
    const items = [];
    for (const block of group) {
      block.querySelectorAll('img').forEach(img => {
        items.push({
          src: img.getAttribute('src') || '',
          alt: img.getAttribute('alt') || '',
          caption: imageCaptionOf(img)
        });
      });
    }
    if (!items.length) continue;
    const cols = Math.min(perRow, items.length);
    const anchor = group[0];
    const parent = anchor.parentNode;
    if (!parent) continue;
    for (let i = 0; i < items.length; i += cols) {
      const row = buildImageRow(doc, items.slice(i, i + cols), cols, opts, themeKey);
      parent.insertBefore(row, anchor);
    }
    group.forEach(block => block.remove());
  }
}

function applyInline(html, theme, background, imageOptions) {
  const t = THEMES[theme]; if (!t) return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const body = doc.body;
  const style = (selector, value) => body.querySelectorAll(selector).forEach(el => { el.style.cssText += ';' + value; });
  style('h1', `font-size:24px;font-weight:bold;color:${t.title};line-height:1.4;margin:0 0 22px;text-align:${t.blue?'center':'left'};`);
  style('h2', t.blue ? `font-size:20px;font-weight:800;color:${t.text};line-height:1.45;margin:30px 0 16px;padding:10px 14px;background:#eaf6ff;border-left:5px solid ${t.accent};border-right:4px solid ${t.accent2};text-align:left;` : `font-size:19px;font-weight:bold;color:${t.accent2};line-height:1.45;margin:36px 0 14px;padding:2px 0 2px 12px;border-left:3px solid ${t.accent};background:transparent;text-align:left;`);
  style('h3,h4,h5,h6', `font-size:17px;font-weight:bold;color:${t.blue?t.accent:t.accent2};line-height:1.5;margin:26px 0 10px;text-align:left;`);
  style('p', `font-size:16px;line-height:${t.line||'1.9'};color:${t.text};margin:0 0 16px;letter-spacing:0.3px;text-align:justify;overflow-wrap:break-word;`);
  style('ul,ol', `font-size:16px;line-height:1.9;color:${t.text};padding-left:24px;margin:0 0 18px;text-align:left;`);
  style('li', 'margin:4px 0;');
  style('blockquote', `background:${t.quote};border-left:3px solid ${t.quoteBorder};padding:10px 14px;margin:16px 0;color:${t.text};font-size:15px;line-height:1.75;`);
  style('a', `color:${t.accent};overflow-wrap:anywhere;`);
  style('mark', `background:${t.mark};color:${t.markText};padding:2px 5px;`);
  style('img', 'max-width:100%;height:auto;');
  style('pre', 'white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;background:#f6f8fa;');
  style('pre,pre code', 'font-size:14px;line-height:1.7;');
  style('table', 'border-collapse:collapse;width:100%;font-size:14px;');
  style('td,th', 'border:1px solid #dddddd;padding:6px;');
  if(t.qbit){
    style('p', 'font-family:Arial,"Microsoft YaHei",sans-serif;font-size:16px;line-height:32px;letter-spacing:1px;word-spacing:1px;color:#000;margin:20px 0;padding:0;text-align:justify;overflow-wrap:break-word;');
    style('h2', 'font-family:system-ui,"PingFang SC",STHeiti,sans-serif;font-size:20px;line-height:30px;letter-spacing:1px;word-spacing:1px;font-weight:700;color:#3e3e3e;margin:40px 0;padding:0;border:0;background:transparent;text-align:left;');
    body.querySelectorAll('h2').forEach(h=>{const span=doc.createElement('span');span.setAttribute('style','display:inline-block;border-left:6px solid #00997f;padding-left:15px;line-height:24px;vertical-align:middle;');while(h.firstChild)span.appendChild(h.firstChild);h.appendChild(span);});
    style('strong,b', 'color:#00997f;font-weight:700;');
    body.querySelectorAll('p').forEach(p=>{if(p.querySelector('img')&&!p.textContent.trim())p.style.textAlign='center';});
  }
  if(t.purple){
    style('p','font-family:Arial,"Microsoft YaHei",sans-serif;font-size:16px;line-height:2;letter-spacing:0.3px;color:#515f7e;margin:0 0 28px;text-align:justify;overflow-wrap:break-word;');
    style('h2','font-family:Arial,"Microsoft YaHei",sans-serif;font-size:20px;line-height:1.4;font-weight:700;color:#261538;margin:36px 0 22px;padding:0;border:0;background:transparent;text-align:left;');
    style('h3,h4,h5,h6','font-family:Arial,"Microsoft YaHei",sans-serif;font-size:20px;line-height:1.4;font-weight:700;color:#6423b5;margin:38px 0 20px;text-align:left;');
    style('strong,b','font-weight:700;color:#261538;border-bottom:4px solid #e4d5ff;');
    body.querySelectorAll('p').forEach(p=>{if(p.querySelector('img')&&!p.textContent.trim())p.style.textAlign='center';});
  }
  if(t.serif){
    const font='"Songti SC",SimSun,"Noto Serif CJK SC",serif';
    style('p',`font-family:${font};font-size:16px;line-height:2;letter-spacing:1px;color:#3e3e3e;margin:0 0 30px;text-align:justify;overflow-wrap:break-word;`);
    style('h2',`font-family:${font};font-size:20px;line-height:1.5;font-weight:700;color:#333;margin:55px 0 42px;padding:0;border:0;background:transparent;text-align:center;`);
    body.querySelectorAll('h2').forEach(h=>{const span=doc.createElement('span');span.setAttribute('style','display:inline-block;min-width:140px;padding:0 12px 16px;border-bottom:2px solid #333333;');while(h.firstChild)span.appendChild(h.firstChild);h.appendChild(span);});
    style('h3',`font-family:${font};font-size:19px;line-height:1.4;font-weight:700;color:#333;margin:42px 0 26px;padding:0 0 2px 12px;border-left:5px solid #333;border-bottom:1px dashed #333;text-align:left;`);
    body.querySelectorAll('p').forEach(p=>{if(p.querySelector('img')&&!p.textContent.trim())p.style.textAlign='center';});
  }
  // 已有的插件虚线也按新的细线输出，不改动文章原文。
  body.querySelectorAll('span[style]').forEach(el=>{const v=el.style.borderBottom;if(/(?:1|2|3)px/.test(v)&&/dashed/.test(v)&&/(#00997f|rgb\(0,\s*153,\s*127\))/i.test(v))el.style.borderBottom='1.5px dashed #00997f';});
  // 图片统一按“居中卡片 + 图注 + 每行 N 张并排”重排。
  layoutImages(doc, body, imageOptions, theme);
  const outer=doc.createElement('section'); outer.setAttribute('style',`background:${background||t.bg};padding:0;font-size:16px;color:${t.text};max-width:100%;text-align:left;`);
  const inner=doc.createElement('section'); inner.setAttribute('style',`background:${background||t.inner};padding:${t.pad||'8px 14px 24px'};border:none;`);
  while(body.firstChild) inner.appendChild(body.firstChild); outer.appendChild(inner);
  // 删除插件产生的界面标识和不可用样式；正文、链接、图片与代码内容保持原序。
  outer.querySelectorAll('script,style,iframe,object,embed,link,form').forEach(el=>el.remove());
  outer.querySelectorAll('*').forEach(el=>{
    for(const attr of [...el.attributes]) {
      const name=attr.name.toLowerCase(), value=attr.value;
      if(name==='class'||name==='id'||name==='srcdoc'||name.startsWith('on')||((name==='href'||name==='src')&&/^\s*(javascript|vbscript):/i.test(value))) el.removeAttribute(attr.name);
    }
    if(el.hasAttribute('style')) {
      const s=el.style;
      for(let i=s.length-1;i>=0;i--){const p=s[i],v=s.getPropertyValue(p);if(p.startsWith('--')||/var\s*\(|expression\s*\(|@import|@keyframes/i.test(v)||(p==='position'&&/fixed|absolute|sticky/i.test(v))||(p==='display'&&/grid/i.test(v)))s.removeProperty(p);}
      if(!s.cssText)el.removeAttribute('style');
    }
  });
  return outer.outerHTML;
}

function insertContentBox(editor, scrollable, height=220) {
  const selected=editor.getSelection();
  const text=selected || (scrollable?'在这里输入需要上下滑动的长文本。':'在这里输入提示内容。');
  // 插入文本而不解释 HTML，换行以 br 保留。
  const safe=text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\r\n|\r|\n/g,'<br>');
  const frame=scrollable
    ? `max-height:${height}px;overflow-y:auto;-webkit-overflow-scrolling:touch;border-left:3px solid #dddddd;padding:4px 12px;color:#888888;font-size:15px;line-height:1.9;`
    : 'border:1px solid #cccccc;border-radius:6px;background-color:#fcfcf8;padding:18px 20px;color:#444444;font-size:16px;line-height:1.9;';
  editor.replaceSelection(`\n<section style="${frame}">${safe}</section>\n`);
  new Notice(scrollable?'已插入滚动文本框，粘贴公众号后请检查滚动效果':'已插入边框提示框');
}

class ScrollBoxModal extends Modal {
  constructor(app,editor,view){super(app);this.editor=editor;this.view=view;this.file=view.file;this.from=editor.getCursor('from');this.to=editor.getCursor('to');this.selected=editor.getSelection();}
  onOpen(){
    this.titleEl.setText('插入上下滚动文本框');
    this.contentEl.createEl('p',{text:'设置框的最大高度（80–1000 像素）。内容超过这个高度时可以滚动。'});
    const label=this.contentEl.createEl('label',{text:'最大高度（像素） '});
    const input=label.createEl('input',{type:'number',value:'220'});input.min='80';input.max='1000';input.step='10';
    this.contentEl.createEl('p',{text:'可先选中文字，也可以插入后替换提示文字。已有 Markdown 格式以文字形式放入框中。'});
    const button=this.contentEl.createEl('button',{text:'插入滚动框'});
    button.onclick=()=>{
      const height=Number(input.value);
      if(!Number.isInteger(height)||height<80||height>1000){new Notice('请输入 80 到 1000 之间的整数');return;}
      if(this.view.file!==this.file||this.editor.getRange(this.from,this.to)!==this.selected){new Notice('选中的内容已变化，请重新选择');this.close();return;}
      this.editor.setSelection(this.from,this.to);insertContentBox(this.editor,true,height);this.close();
    };
  }
  onClose(){this.contentEl.empty();}
}

class ArticleCheck extends Modal {
  constructor(app,view,plugin){super(app);this.view=view;this.plugin=plugin;this.file=view.file;this.markdown=view.editor.getValue();}
  async onOpen(){
    this.titleEl.setText('公众号文章排版检查');
    this.contentEl.createEl('p',{text:'仅提供写作提示，不修改文章。行数会随手机宽度、文字和字号变化，最终请用手机预览确认。'});
    const result=this.contentEl.createDiv();const staging=document.createElement('div');
    try {
      await MarkdownRenderer.render(this.app,this.markdown,staging,this.file.path,this.plugin);
      if(this.view.file!==this.file){result.setText('文章已切换，请重新运行检查。');return;}
      const paras=[...staging.querySelectorAll('p')].filter(p=>!p.closest('pre,blockquote,li,table')&&p.textContent.trim());
      const long=paras.filter(p=>[...p.textContent.trim()].length>80);
      const mixed=paras.filter(p=>/https?:\/\//i.test(p.textContent)&&p.textContent.replace(/https?:\/\/\S+/gi,'').trim().length>0);
      const list=result.createEl('ul');
      list.createEl('li',{text:`${paras.length} 个普通段落；${long.length} 段超过 80 个字符，建议检查手机上是否过长。80 字只是粗略提示，并非 4 行的准确判定。`});
      long.slice(0,5).forEach(p=>list.createEl('li',{text:'长段落：'+p.textContent.trim().slice(0,60)+'…'}));
      if(long.length>5) list.createEl('li',{text:`还有 ${long.length-5} 个长段落，请在正文中检查。`});
      list.createEl('li',{text:`${mixed.length} 段可能将网址与其他文字写在一起，请按需检查是否独立成段。带文字标签的链接不在此统计中。`});
      list.createEl('li',{text:'请人工核对图文对应、重点内容、中英文和标点、代码及视频；这些项目无法可靠自动判断。'});
    } catch(e){result.setText('检查失败：'+e.message);}
  }
  onClose(){this.contentEl.empty();}
}

class Preview extends Modal {
  constructor(app,plugin,view,key){super(app);this.plugin=plugin;this.view=view;this.key=key;}
  async onOpen(){
    this.titleEl.setText('公众号排版预览 · '+THEMES[this.key].name);
    this.modalEl.addClass('wechat-layout-preview-modal');
    this.contentEl.createEl('p',{text:'预览使用当前 Markdown 渲染；复制结果和公众号粘贴效果请再次核对。'});
    const bar=this.contentEl.createDiv({cls:'wechat-layout-toolbar'});
    const phone=bar.createEl('button',{text:'手机宽度'}), desktop=bar.createEl('button',{text:'桌面宽度'}), copy=bar.createEl('button',{text:'复制正文 HTML'});
    const panel=this.contentEl.createDiv({cls:'wechat-layout-preview-panel'}); panel.addClass('is-mobile');
    phone.onclick=()=>panel.addClass('is-mobile'); desktop.onclick=()=>panel.removeClass('is-mobile');
    copy.onclick=()=>this.plugin.copyView(this.view);
    const staging=document.createElement('div');
    try { await MarkdownRenderer.render(this.app,this.view.editor.getValue(),staging,this.view.file.path,this.plugin); panel.innerHTML=applyInline(staging.innerHTML,this.key,this.plugin.data.backgrounds[this.view.file.path],this.plugin.imageOptions(this.view.file.path)); }
    catch(error){panel.setText('预览生成失败：'+error.message);}
  }
  onClose(){this.contentEl.empty();}
}

class Picker extends Modal {
  constructor(app, plugin, view) { super(app); this.plugin=plugin; this.view=view; }
  onOpen() {
    this.titleEl.setText('选择公众号排版');
    this.contentEl.createEl('p',{text:'仅作用于当前文章，可随时切换；不会改动 Markdown 正文。'});
    for (const [key,t] of Object.entries(THEMES).filter(([key])=>['qbit','neutral','purple','serif'].includes(key))) {
      const b=this.contentEl.createEl('button',{text:t.name, cls:'wechat-layout-choice'});
      b.onclick=async()=>{await this.plugin.choose(this.view,key);this.close();};
    }
    const background=this.contentEl.createEl('button',{text:'选择当前文章背景色',cls:'wechat-layout-choice'});
    background.onclick=()=>{this.close();new BackgroundPicker(this.app,this.plugin,this.view).open();};
    const images=this.contentEl.createEl('button',{text:'设置当前文章图片排版（边框 · 图注 · 每行张数）',cls:'wechat-layout-choice'});
    images.onclick=()=>{this.close();new ImageLayoutModal(this.app,this.plugin,this.view).open();};
    const reset=this.contentEl.createEl('button',{text:'取消当前文章排版',cls:'wechat-layout-choice'});
    reset.onclick=async()=>{await this.plugin.choose(this.view,null);this.close();};
  }
  onClose(){this.contentEl.empty();}
}

class BackgroundPicker extends Modal {
  constructor(app,plugin,view){super(app);this.plugin=plugin;this.view=view;this.file=view.file;}
  onOpen(){
    this.titleEl.setText('选择当前文章背景色');
    this.contentEl.createEl('p',{text:'仅作用于当前文章；预览和复制 HTML 时也会使用。'});
    const colors=[['模板默认',null],['纯白','#ffffff'],['暖白','#fffdf6'],['浅米色','#faf5eb'],['浅灰','#f5f5f5'],['淡绿','#f2f9f4'],['淡蓝','#f1f7fd'],['淡粉','#fff4f5'],['淡紫','#f7f4fc']];
    for(const [name,color] of colors){
      const button=this.contentEl.createEl('button',{text:name,cls:'wechat-layout-choice'});
      if(color){button.style.backgroundColor=color;button.style.color='#222';button.style.borderLeft='6px solid '+color;}
      button.onclick=async()=>{if(this.view.file!==this.file){new Notice('文章已切换，请重新选择');this.close();return;}await this.plugin.chooseBackground(this.view,color,name);this.close();};
    }
  }
  onClose(){this.contentEl.empty();}
}

class ImageLayoutModal extends Modal {
  constructor(app,plugin,view){super(app);this.plugin=plugin;this.view=view;this.file=view.file;}
  onOpen(){
    this.titleEl.setText('图片排版设置 · 当前文章');
    this.modalEl.addClass('wechat-image-modal');
    const old=this.plugin.imageOptions(this.file.path);
    this.state={perRow:Number(old.perRow)||1, frame:old.frame||'cream', caption:old.caption!==false};
    this.contentEl.createEl('p',{text:'只作用于当前文章。预览和复制 HTML 时，图片会自动居中、加边框；图注写在图片的说明文字里。'});
    const group=(title,items,key,describe)=>{
      this.contentEl.createEl('h3',{text:title});
      const wrap=this.contentEl.createDiv({cls:'wechat-image-options'});
      items.forEach(([value,label])=>{
        const b=wrap.createEl('button',{text:label,cls:'wechat-layout-choice'});
        if(this.state[key]===value)b.addClass('is-active');
        b.onclick=()=>{this.state[key]=value;wrap.querySelectorAll('button').forEach(x=>x.removeClass('is-active'));b.addClass('is-active');};
      });
      if(describe)this.contentEl.createEl('p',{text:describe,cls:'wechat-image-hint'});
    };
    group('每行图片数',[[1,'1 张（通栏）'],[2,'2 张并排'],[3,'3 张并排']],'perRow','连续放在一起的多张图片会自动按这个张数并排；中间隔着文字的单张图片保持通栏居中。');
    group('图片边框',[['cream','奶油卡片（参考文章同款）'],['theme','主题浅底卡片'],['line','仅细边框'],['none','无边框']],'frame','奶油卡片为参考文章中的浅米色圆角底卡，并补了一圈浅描边。');
    group('图注',[[true,'显示图注'],[false,'不显示图注']],'caption','图注取自图片的说明文字：![[图片.png|这里写图注]] 或 ![这里写图注](图片路径)。写成文件名时不会显示图注。');
    const save=this.contentEl.createEl('button',{text:'保存到当前文章',cls:'mod-cta'});
    save.style.marginTop='14px';
    save.onclick=async()=>{
      if(this.view.file!==this.file){new Notice('文章已切换，请重新打开设置');this.close();return;}
      await this.plugin.setImageOptions(this.view,Object.assign({},this.state));this.close();
    };
  }
  onClose(){this.contentEl.empty();}
}

const IMAGE_EXTS=/\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i;
class InsertImageModal extends Modal {
  constructor(app,plugin,editor,view){super(app);this.plugin=plugin;this.editor=editor;this.view=view;this.file=view.file;}
  onOpen(){
    this.titleEl.setText('插入图片（居中 · 带边框 · 可写图注）');
    this.contentEl.createEl('p',{text:'选择仓库里的图片并填写图注；插入后会自动居中、加边框，图注显示在图片下方。'});
    const capLabel=this.contentEl.createEl('label',{text:'图片说明（可留空）：'});
    const capInput=capLabel.createEl('input',{type:'text',placeholder:'例如：销售流程的八个阶段'});
    capInput.style.cssText='display:block;width:100%;margin:6px 0 12px;';
    const search=this.contentEl.createEl('input',{type:'search',placeholder:'搜索图片文件名…'});
    search.style.cssText='display:block;width:100%;margin:0 0 8px;';
    const list=this.contentEl.createDiv({cls:'wechat-image-list'});
    const files=this.app.vault.getFiles().filter(f=>IMAGE_EXTS.test(f.name)).sort((a,b)=>(b.stat&&b.stat.mtime||0)-(a.stat&&a.stat.mtime||0));
    const render=()=>{
      list.empty();
      const q=search.value.trim().toLowerCase();
      const shown=files.filter(f=>!q||f.path.toLowerCase().includes(q)).slice(0,40);
      if(!files.length){list.createEl('p',{text:'仓库里还没有图片文件。'});return;}
      if(!shown.length){list.createEl('p',{text:'没有匹配的图片。'});return;}
      shown.forEach(f=>{
        const b=list.createEl('button',{text:f.path,cls:'wechat-layout-choice'});
        b.onclick=()=>this.insert(f,capInput.value);
      });
    };
    search.oninput=render;
    render();
  }
  insert(file,caption){
    const link=(this.app.metadataCache.fileToLinktext?this.app.metadataCache.fileToLinktext(file,this.view.file.path,false):file.name)||file.name;
    const cap=String(caption||'').trim().replace(/[\r\n]+/g,' ').replace(/\|/g,'｜').replace(/\]\]/g,'] ]');
    const md=cap?`![[${link}|${cap}]]`:`![[${link}]]`;
    const editor=this.editor;
    const from=editor.getCursor('from'), to=editor.getCursor('to');
    const line=editor.getLine(from.line)||'';
    const prefix=line.slice(0,from.ch).trim()?'\n':'';
    editor.replaceRange(prefix+md+'\n',from,to);
    new Notice('已插入图片'+(cap?'（图注会显示在图片下方）':'（未填写图注，可在源码里给图片加说明文字）'));
    this.close();
  }
  onClose(){this.contentEl.empty();}
}

class ColorPicker extends Modal {
  constructor(app,editor,view){super(app);this.editor=editor;this.view=view;this.file=view.file;this.from=editor.getCursor('from');this.to=editor.getCursor('to');this.selected=editor.getSelection();}
  onOpen(){
    this.titleEl.setText('为选中文字选择颜色');
    this.modalEl.addClass('wechat-color-modal');
    this.contentEl.createEl('p',{text:'已选中：'+(this.selected.length>40?this.selected.slice(0,40)+'…':this.selected)});
    this.contentEl.createEl('h3',{text:'文字装饰'});
    const underline=this.contentEl.createEl('button',{text:'清新青绿虚线下划线',cls:'wechat-layout-choice'});
    underline.style.borderBottom='1.5px dashed #00997f';
    underline.onclick=()=>{
      if(this.view.file!==this.file || this.editor.getRange(this.from,this.to)!==this.selected){new Notice('选中的文字已变化，请重新选择');this.close();return;}
      this.editor.replaceRange(`<span style="border-bottom:1.5px dashed #00997f;">${this.selected}</span>`,this.from,this.to);
      new Notice('已添加青绿色虚线下划线');this.close();
    };
    this.contentEl.createEl('h3',{text:'文字颜色'});
    const colors=[['柔和灰色','#8f8f8f'],['清新青绿','#00997f'],['红色','#e63946'],['蓝色','#2563eb'],['橙色','#e07a5f'],['紫色','#8054b0'],['黑色','#000000']];
    for(const [name,color] of colors){
      const button=this.contentEl.createEl('button',{text:name,cls:'wechat-layout-choice'});
      button.style.borderLeft='6px solid '+color;
      button.onclick=()=>{
        if(this.view.file!==this.file || this.editor.getRange(this.from,this.to)!==this.selected){new Notice('选中的文字已变化，请重新选择');this.close();return;}
        this.editor.replaceRange(`<span style="color:${color};">${this.selected}</span>`,this.from,this.to);
        new Notice('已设置'+name);this.close();
      };
    }
    this.contentEl.createEl('h3',{text:'文字背景色'});
    for(const [name,color] of [['淡黄','#fff3bf'],['浅绿','#e5f5e9'],['浅蓝','#e7f1ff'],['浅粉','#ffebef'],['浅紫','#f0eaff'],['暖橙','#ffeddf']]){
      const button=this.contentEl.createEl('button',{text:name,cls:'wechat-layout-choice'});
      button.style.backgroundColor=color;button.style.color='#222222';button.style.borderLeft='6px solid '+color;
      button.onclick=()=>{
        if(this.view.file!==this.file || this.editor.getRange(this.from,this.to)!==this.selected){new Notice('选中的文字已变化，请重新选择');this.close();return;}
        this.editor.replaceRange(`<span style="background-color:${color};padding:0 2px;">${this.selected}</span>`,this.from,this.to);
        new Notice('已设置'+name+'背景');this.close();
      };
    }
  }
  onClose(){this.contentEl.empty();}
}

class ImageLayoutSettingTab extends PluginSettingTab {
  constructor(app,plugin){super(app,plugin);this.plugin=plugin;}
  display(){
    const {containerEl}=this;containerEl.empty();
    containerEl.createEl('h2',{text:'公众号排版选择器'});
    containerEl.createEl('p',{text:'下面三项是“新文章默认设置”；单篇文章可以在左侧调色盘或命令面板中单独调整。'});
    new Setting(containerEl).setName('新文章默认：每行图片数').setDesc('连续放在一起的多张图片会自动按这个张数并排。')
      .addDropdown(d=>d.addOptions({'1':'1 张（通栏）','2':'2 张并排','3':'3 张并排'}).setValue(String(this.plugin.data.imageDefaults.perRow)).onChange(async v=>{this.plugin.data.imageDefaults.perRow=Number(v);await this.plugin.saveData(this.plugin.data);}));
    new Setting(containerEl).setName('新文章默认：图片边框').setDesc('奶油卡片为参考文章同款浅米色圆角底卡。')
      .addDropdown(d=>d.addOptions({cream:'奶油卡片（参考文章同款）',theme:'主题浅底卡片',line:'仅细边框',none:'无边框'}).setValue(this.plugin.data.imageDefaults.frame).onChange(async v=>{this.plugin.data.imageDefaults.frame=v;await this.plugin.saveData(this.plugin.data);}));
    new Setting(containerEl).setName('新文章默认：显示图注').setDesc('图注取自图片说明文字；写成文件名时不显示。')
      .addToggle(t=>t.setValue(this.plugin.data.imageDefaults.caption!==false).onChange(async v=>{this.plugin.data.imageDefaults.caption=v;await this.plugin.saveData(this.plugin.data);}));
  }
}

module.exports=class WechatLayout extends Plugin {
  async onload() {
    this.data=Object.assign({files:{},backgrounds:{},images:{},imageDefaults:Object.assign({},IMAGE_DEFAULTS)},await this.loadData());
    this.data.files=this.data.files||{};
    this.data.backgrounds=this.data.backgrounds||{};
    this.data.images=this.data.images||{};
    this.data.imageDefaults=Object.assign({},IMAGE_DEFAULTS,this.data.imageDefaults||{});
    this.addRibbonIcon('palette','选择公众号排版',()=>this.openPicker());
    this.addCommand({id:'choose',name:'选择当前文章的排版',callback:()=>this.openPicker()});
    this.addCommand({id:'choose-background',name:'选择当前文章背景色',callback:()=>this.openBackgroundPicker()});
    this.addCommand({id:'image-layout',name:'设置当前文章的图片排版（边框/图注/每行张数）',callback:()=>this.openImageLayout()});
    this.addCommand({id:'insert-image',name:'插入图片（居中/带边框/可写图注）',editorCallback:(editor,view)=>{if(!view||!view.file){new Notice('请先打开一篇 Markdown 文章');return;}new InsertImageModal(this.app,this,editor,view).open();}});
    this.addCommand({id:'copy',name:'按当前排版复制文章',callback:()=>this.copyCurrent()});
    this.addCommand({id:'preview',name:'预览当前文章的公众号排版',callback:()=>this.previewCurrent()});
    this.addCommand({id:'insert-framed-box',name:'插入边框提示框（可先选中文字）',editorCallback:(editor)=>insertContentBox(editor,false)});
    this.addCommand({id:'insert-scroll-box',name:'插入上下滚动文本框（可先选中文字）',editorCallback:(editor,view)=>new ScrollBoxModal(this.app,editor,view).open()});
    this.addCommand({id:'choose-text-color',name:'为选中文字选择颜色',hotkeys:[{modifiers:['Mod','Alt'],key:'Y'}],editorCallback:(editor,view)=>{
      const selected=editor.getSelection();
      if(!selected){new Notice('请先选中需要设置颜色的文字');return;}
      if(/[\r\n]/.test(selected)){new Notice('请分别选择同一段内的文字设置颜色');return;}
      new ColorPicker(this.app,editor,view).open();
    }});
    this.addCommand({id:'check-article',name:'检查公众号文章排版',callback:()=>this.checkArticle()});
    this.addSettingTab(new ImageLayoutSettingTab(this.app,this));
    this.registerEvent(this.app.workspace.on('active-leaf-change',()=>{this.refresh();this.hookCopy();}));
    this.registerEvent(this.app.workspace.on('layout-change',()=>{this.refresh();this.hookCopy();}));
    this.registerEvent(this.app.vault.on('rename',async(file,old)=>{let changed=false;for(const map of [this.data.files,this.data.backgrounds,this.data.images]){if(map[old]){map[file.path]=map[old];delete map[old];changed=true;}}if(changed){await this.saveData(this.data);this.refresh();}}));
    this.registerEvent(this.app.vault.on('delete',async(file)=>{let changed=false;for(const map of [this.data.files,this.data.backgrounds,this.data.images]){if(map[file.path]){delete map[file.path];changed=true;}}if(changed)await this.saveData(this.data);}));
    this.app.workspace.onLayoutReady(()=>{this.refresh();this.hookCopy();});
  }
  current(){return this.app.workspace.getActiveViewOfType(MarkdownView);}
  imageOptions(path){return Object.assign({},IMAGE_DEFAULTS,this.data.imageDefaults||{},this.data.images[path]||{});}
  async setImageOptions(view,opts){if(!view.file)return;const clean={perRow:Math.min(3,Math.max(1,parseInt(opts.perRow,10)||1)),frame:IMAGE_FRAMES[opts.frame]?opts.frame:'cream',caption:opts.caption!==false};this.data.images[view.file.path]=clean;await this.saveData(this.data);const names={1:'1 张通栏',2:'2 张并排',3:'3 张并排'};new Notice('已保存图片排版：'+names[clean.perRow]+' · '+IMAGE_FRAMES[clean.frame].name+(clean.caption?' · 显示图注':' · 不显示图注'));}
  checkArticle(){const view=this.current();if(!view||!view.file){new Notice('请先打开一篇 Markdown 文章');return;}new ArticleCheck(this.app,view,this).open();}
  openPicker(){const view=this.current();if(!view||!view.file){new Notice('请先打开一篇 Markdown 文章');return;}new Picker(this.app,this,view).open();}
  openBackgroundPicker(){const view=this.current();if(!view||!view.file){new Notice('请先打开一篇 Markdown 文章');return;}if(!this.data.files[view.file.path]){new Notice('请先为当前文章选择排版');return;}new BackgroundPicker(this.app,this,view).open();}
  openImageLayout(){const view=this.current();if(!view||!view.file){new Notice('请先打开一篇 Markdown 文章');return;}new ImageLayoutModal(this.app,this,view).open();}
  async chooseBackground(view,color,name){if(!view.file)return;if(color)this.data.backgrounds[view.file.path]=color;else delete this.data.backgrounds[view.file.path];await this.saveData(this.data);this.refresh();new Notice('文章背景：'+name);}
  async choose(view,key){if(!view.file)return;if(key)this.data.files[view.file.path]=key;else delete this.data.files[view.file.path];await this.saveData(this.data);this.refresh();new Notice(key?'已切换：'+THEMES[key].name:'已取消当前文章排版');}
  refresh(){this.app.workspace.getLeavesOfType('markdown').forEach(leaf=>{const view=leaf.view, key=view.file&&this.data.files[view.file.path];if(key&&THEMES[key])view.containerEl.setAttribute('data-wechat-layout',key);else view.containerEl.removeAttribute('data-wechat-layout');const bg=view.file&&this.data.backgrounds[view.file.path];if(key&&THEMES[key]&&bg){view.containerEl.setAttribute('data-wechat-background','custom');view.containerEl.style.setProperty('--wx-custom-bg',bg);}else{view.containerEl.removeAttribute('data-wechat-background');view.containerEl.style.removeProperty('--wx-custom-bg');}});}
  hookCopy(){
    const other=this.app.plugins.getPlugin('copy-document-as-html');
    if(!other || typeof other.doCopy!=='function')return false;
    if(this.hooked===other)return true;
    const original=other.doCopy; const self=this;
    async function wrapper(markdown,path,name,isFull){
      const key=self.data.files[path]; if(!key||!THEMES[key])return original.call(this,markdown,path,name,isFull);
      if(self.copyBusy){new Notice('正在复制，请稍候');return;}
      self.copyBusy=true;
      const clipboard=navigator.clipboard, prior=Object.getOwnPropertyDescriptor(clipboard,'write'), write=clipboard.write.bind(clipboard);
      try {
        Object.defineProperty(clipboard,'write',{configurable:true,value:async(items)=>{
          const transformed=[];
          for(const item of items){
            const types={};for(const type of item.types){const blob=await item.getType(type);types[type]=type==='text/html'?new Blob([applyInline(await blob.text(),key,self.data.backgrounds[path],self.imageOptions(path))],{type:'text/html'}):blob;}
            if(types['text/html']){const clean=await types['text/html'].text();const plain=new DOMParser().parseFromString(clean,'text/html').body.innerText;types['text/plain']=new Blob([plain||new DOMParser().parseFromString(clean,'text/html').body.textContent],{type:'text/plain'});}
            transformed.push(new ClipboardItem(types));
          }
          return write(transformed);
        }});
        return await original.call(this,markdown,path,name,isFull);
      } finally {if(prior)Object.defineProperty(clipboard,'write',prior);else delete clipboard.write;self.copyBusy=false;}
    }
    this.hooked=other;this.original=original;this.wrapper=wrapper;other.doCopy=wrapper;return true;
  }
  copyView(view){if(!view||!view.file){new Notice('请先打开一篇 Markdown 文章');return;}if(!this.hookCopy()){new Notice('请先启用 Copy document as HTML 插件');return;}if(!this.data.files[view.file.path]){new Notice('请先为当前文章选择排版');return;}this.hooked.copyFromView(view,false);}
  copyCurrent(){this.copyView(this.current());}
  previewCurrent(){const view=this.current();if(!view||!view.file){new Notice('请先打开一篇 Markdown 文章');return;}const key=this.data.files[view.file.path];if(!THEMES[key]){new Notice('请先为当前文章选择排版');return;}new Preview(this.app,this,view,key).open();}
  onunload(){if(this.hooked&&this.hooked.doCopy===this.wrapper)this.hooked.doCopy=this.original;this.app.workspace.getLeavesOfType('markdown').forEach(l=>{l.view.containerEl.removeAttribute('data-wechat-layout');l.view.containerEl.removeAttribute('data-wechat-background');l.view.containerEl.style.removeProperty('--wx-custom-bg');});}
};
