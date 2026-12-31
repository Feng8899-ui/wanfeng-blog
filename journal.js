/* 晚风手记。只在原站解锁并完成页面渲染后工作，不接触口令或写入凭据。 */
(() => {
  'use strict';
  const $ = (s, root=document) => root.querySelector(s);
  const all = (s, root=document) => [...root.querySelectorAll(s)];
  const app = $('#app'), html = document.documentElement;
  const repo = 'feng8899-ui/wanfeng-blog', github = 'https://github.com/' + repo;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const clean = str => {
    const t = document.createElement('template');
    t.innerHTML = str || '';
    return t.content.textContent.replace(/\s+/g,' ').trim();
  };
  const url = str => /^(https:\/\/|assets\/)[^\s"'<>]+$/i.test(str || '') ? esc(str) : '';
  const postLink = p => '#/post/'+encodeURIComponent(p.id);
  const date = item => String(item.date || '').replace(/[./年]/g,'-').replace('月','-').replace('日','');
  const newest = list => [...list].sort((a,b)=>date(b).localeCompare(date(a)));
  const concerts = () => newest(typeof CONCERTS==='undefined'?[]:CONCERTS);
  const trips = () => newest(typeof TRAVELS==='undefined'?[]:TRAVELS);
  const unique = arr => [...new Set(arr.filter(Boolean))];
  const cities = items => unique(items.map(i=>i.city));
  const thisYear = String(new Date().getFullYear());
  const external = (href, label) => `<a target="_blank" rel="noopener noreferrer" href="${href}">${esc(label)} ↗</a>`;

  // ===== 现场票根配色：按歌手应援色上色（逐位核对过的版本，2026-12-31 修订） =====
  // 表：歌手 → 应援色，依据见每行注释。有争议或查不到统一应援色的不硬塞颜色：
  //   · 标题里出现歌手名即命中（长名优先），同一歌手多场演唱会自动同色；
  //   · 表里没有的歌手（例：陈粒、周柏豪查不到公开统一的应援色）→ 彩虹色条 + 米白底（.is-rainbow），
  //     不随便猜一个颜色；以后有了明确说法，在下面加一行 "歌手": "#色值" 就会覆盖。
  const ARTIST_TONES = {
    "周杰伦": "#ff8fc0",                     // 粉：媒体、百科均记「周杰伦 粉色」
    "孙燕姿": "#ffd23e",                     // 黄：克卜勒巡演官方统一黄色荧光棒（「就在日落以后」官方周边是天空蓝/日落粉橘，未另定统一色）
    "王力宏": "#ff4d4d",                     // 红：王力宏「红色火力全开」
    "林宥嘉": "#34c759",                     // 绿：百科「应援色 绿色」
    "G.E.M.邓紫棋": "#a55bff", "邓紫棋": "#a55bff", // 紫：百科 / QQ 音乐资料
    "李荣浩": "#2f7bff",                     // 蓝：百科（粉丝名鲸鱼）
    "周深": "#2f9bff",                       // 蓝：QQ 音乐资料（粉丝名生米）
    "袁娅维": "#74b3ff",                     // 蓝
    "袁一琦": "#3b82f6",                     // 蓝：粉丝名元气弹，粉丝安利指南写「应援色：蓝色」，现场是蓝海应援
    "陶喆": "#2e86ff",                       // 蓝：Soul Power II 应援色是蓝 + 橙（蓝专 / 黑色柳丁），这里取主色蓝
    "蔡依林": "#ff8a1f",                     // 橙：官方歌迷会「依林在线」——橙色是 JOLIN 亲选的应援色 🧡
    "张韶涵": "#ffa63d",                     // 橘黄：官方授权后援会「涵情脉脉」回复的应援色（另一后援会「韶先队」是蓝，她本人偏好紫）
    "张惠妹": "#ff3b30", "五月天": "#3f7bff", "苏打绿": "#33c26e",
    "梁静茹": "#ff8fb3", "李宇春": "#ffd93b", "华晨宇": "#ff4438"
  };
  const hexToRgb = hex => {
    let h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h.replace(/./g, c => c + c);
    return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
  };
  const mixHex = (hex, to, t) => {
    const a = hexToRgb(hex), b = hexToRgb(to);
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  function artistTone(title) {
    const s = String(title || '').trim();
    const low = s.toLowerCase();
    const keys = Object.keys(ARTIST_TONES).sort((a, b) => b.length - a.length);
    const hit = keys.find(k => low.includes(k.toLowerCase()));
    if (hit) {
      const hex = ARTIST_TONES[hit];
      return { name: hit, hex, soft: mixHex(hex, '#ffffff', 0.68), ink: mixHex(hex, '#1f1726', 0.55), rainbow: false };
    }
    return { name: s.split(/[\s「《『（(\-—:：/]/)[0].trim() || '未知歌手', hex: '#d9d3c7', soft: '#fff8ea', ink: '#5a5563', rainbow: true };
  }
  // 票根内联样式：--tone 主色（顶部色条）/ --tone-soft 淡底 / --tone-ink 深色（条形码、日期）
  const toneStyle = t => `--tone:${t.hex};--tone-soft:${t.soft};--tone-ink:${t.ink}`;

  const insert = (el, text, where='beforeend') => el.insertAdjacentHTML(where,text);
  const settings = key => {try {return localStorage.getItem('journal.'+key)} catch {return null}};
  function save(key,val) {try{localStorage.setItem('journal.'+key,val)}catch{}}
  let dispose = ()=>{}, initialized=false, homePage=1;
  function appearance(){
    html.dataset.theme = settings('theme')==='paper'?'paper':'night';
    html.dataset.scene = settings('scene')||'photo';
    html.classList.toggle('reading',!!$('article.content-card') && settings('reading')==='on');
    const btn = $('#readMode');
    if(btn) btn.textContent = html.classList.contains('reading')?'退出专注':'专注阅读';
  }
  function dialog(body) {
    const box=document.createElement('dialog');
    box.className='journal-modal';
    box.innerHTML='<button class="j-close" aria-label="关闭">×</button>'+body;
    document.body.append(box);
    $('.j-close',box).onclick=()=>box.close();
    box.onclick=e=>{if(e.target===box)box.close()};
    box.onclose=()=>box.remove();
    box.showModal();
    return box;
  }
  function options(){
    const box=dialog(`<h2>外观</h2><label>配色<select id="theme"><option value="night">深色</option><option value="paper">浅色</option></select></label>
      <label>背景<select id="scene"><option value="photo">站点照片</option><option value="stars">星空</option><option value="plain">纯色</option></select></label>
      <label>点击星光<input type="checkbox" id="spark"></label><small>偏好仅保存在此浏览器。</small>`);
    for (const key of ['theme','scene','spark']){
      const el=$('#'+key,box);
      if(key==='spark') el.checked=settings(key)==='on';
      else el.value=html.dataset[key];
      el.onchange=()=>{save(key,key==='spark'?(el.checked?'on':'off'):el.value);appearance()};
    }
  }
  function init(){
    initialized=true;
    $('.brand-name').textContent=[SITE.owner,SITE.name].filter(Boolean).join(' · ');
    for(const [target,label] of [['works','作品'],['year','年度'],['guest','留言'],['friends','友链']]){
      const a=`<a href="#/${target}" data-nav="${target}">${label}</a>`;
      insert($('.nav-links [data-nav="'+(target==='works'?'archive':'about')+'"]').parentElement,'<li>'+a+'</li>','beforebegin');
      insert($('#mobileMenu'),a);
    }
    if(!NOTES.length) all('a[href="#/notes"]').forEach(a=>(a.closest('li')||a).hidden=true);
    insert($('#menuBtn'),'<button id="j-options" aria-label="外观设置" title="外观设置">◐</button>','beforebegin');
    $('#j-options').onclick=options;
    const adminLink=$('.footer-link');
    if(adminLink&&!$('#j-admin')){
      const fab=document.createElement('a');
      fab.id='j-admin';fab.className='j-admin';fab.href='#/admin';
      fab.setAttribute('aria-label','写作后台');
      fab.innerHTML='<span class="j-admin-ico" aria-hidden="true">✎</span><span class="j-admin-txt"><b>写作后台</b><small>WRITE · ADMIN</small></span><i class="j-admin-arrow" aria-hidden="true">↗</i>';
      const syncAdmin=()=>{fab.hidden=adminLink.hidden||/^#\/admin/.test(location.hash)};
      syncAdmin();
      document.body.append(fab);
      new MutationObserver(syncAdmin).observe(adminLink,{attributes:true,attributeFilter:['hidden']});
      addEventListener('hashchange',syncAdmin);
    }
    document.addEventListener('pointerdown',e=>{
      if(settings('spark')!=='on'||matchMedia('(prefers-reduced-motion: reduce)').matches||location.hash==='#/admin')return;
      const star=document.createElement('span');star.className='j-spark';star.textContent='✦';
      star.style.left=e.clientX+'px';star.style.top=e.clientY+'px';
      document.body.append(star);setTimeout(()=>star.remove(),700);
    });
  }
  // 摘要：优先停在一句话结束处；句子过长时退到逗号 / 顿号层级并补省略号，不切在词或字中间
  function clipSummary(text,max){
    const s=String(text||'').replace(/\s+/g,' ').trim();
    if(s.length<=max) return s;
    const head=s.slice(0,max);
    const sent=head.match(/^(.*[。！？!?；;…])[」』”’）)】]*/);
    if(sent&&sent[0].length>=Math.floor(max*.45)) return sent[0].trim();
    const cut=head.replace(/[，,、：:（(「『“《\s]+$/,'');
    const i=Math.max(cut.lastIndexOf('，'),cut.lastIndexOf(','),cut.lastIndexOf('、'),cut.lastIndexOf('：'),cut.lastIndexOf(':'),cut.lastIndexOf('；'),cut.lastIndexOf(';'));
    if(i>=Math.floor(max*.5)) return cut.slice(0,i).replace(/[，,、：:；;\s]+$/,'')+'…';
    let out=cut;
    if(/[A-Za-z0-9]$/.test(out)&&/[A-Za-z0-9]/.test(s.charAt(out.length))){
      const sp=out.lastIndexOf(' ');
      if(sp>max*.6) out=out.slice(0,sp);
    }
    return out.replace(/[，,、：:；;（(「『“《\s]+$/,'')+'…';
  }
  const summary = p => clipSummary(((clean(p.excerpt)!==p.title && clean(p.excerpt))||clean(p.content.replace(/<(pre|table|figure)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<\/\w+>/g,' $&')).split(/\s*\|\s*/)[0]||p.category).replace(/^核心一句话[：:]\s*/,''),76);
  const isWork = p => !/桌宠/.test(p.title) && /项目|作品|开源|工具|助手|倒计时|监控|小程序|实战/.test(p.category+' '+p.title+' '+p.tags.join(' '));
  function workCard(p,index){
    const tmp=document.createElement('template');tmp.innerHTML=p.content;
    const src=url($('img',tmp.content)?.getAttribute('src'));
    const tech=[...new Map([...p.tags,...(clean(p.content).match(/\b(?:Python|STM32\w*|ESP32\w*|JavaScript|TypeScript|FreeRTOS|LVGL|Vue|Electron|Rust|C\+\+|Qt)\b/gi)||[])].map(t=>[t.toLowerCase(),t])).values()];
    const links=unique([...(p.content.match(/https:\/\/[^\s<>"'，。；）\]]+/g)||[])].map(s=>s.replace(/[).,]+$/,'')));
    const git=links.find(s=>/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+/.test(s));
    const file=links.find(s=>/\.(zip|exe|apk|dmg|msi)$/i.test(s));
    const demo=p.content.match(/(?:演示|体验)[：:\s]+(https:\/\/[^\s<>"'，。]+)/)?.[1];
    const status=clean(p.content).match(/(?:状态|进度)[：:]\s*(开发中|已完成|已上线|维护中|已发布|已归档|测试中|暂停维护|规划中|持续更新)/)?.[1]||'项目手记';
    return `<section class="j-work"><a href="${postLink(p)}"><div class="work-art">${src?`<img loading="lazy" src="${src}" alt="">`:`<span>${/倒计时/.test(p.title)?'⌛︎':/监控/.test(p.title)?'⌁':'✳'}</span>`}<small>PROJECT / ${String(index+1).padStart(2,'0')}</small></div>
      <div class="work-info"><small>${esc(p.date)}　·　${esc(status)}</small><h3>${esc(p.title)}</h3><p>${esc(summary(p))}</p><b>${esc(tech.slice(0,4).join(' · ')||p.category)}</b></div></a>
      <footer><a href="${postLink(p)}">查看详情 →</a>${git?external(url(git),'GitHub'):''}${file?external(url(file),'下载'):''}${demo?external(url(demo),'演示'):''}</footer></section>`;
  }
  function works(limit){
    const list=POSTS.filter(isWork).slice(0,limit);
    return list.length?'<div class="j-works">'+list.map(workCard).join('')+'</div>':'<p>作品整理中。</p>';
  }
  function home(){
    const name=SITE.owner||'';
    $('.profile-name').textContent=[name,SITE.name].filter(Boolean).join(' · ');
    const recent=newest([...concerts().map(c=>({...c,caption:'最近的现场 · '+c.city})),...POSTS.map(p=>({...p,caption:'最近写了 · '+p.title})),...trips().map(t=>({...t,caption:'最近去过 · '+t.city}))])[0];
    insert($('.profile-rule'),`<div class="j-bio">白天调单片机，晚上听周杰伦。<br><a href="#/about">${esc(recent?.caption||'关于我')} →</a></div>`,'beforebegin');
    const [git,mail,sub]=all('.socials a');
    git.href=github.split('/').slice(0,4).join('/');git.target='_blank';git.rel='noreferrer';
    const email=String(SITE.contact||'').match(/[\w.+-]+@[\w.-]+\.\w+/)?.[0];
    mail.href=email?'mailto:'+email:'#/guest';
    sub.href=github; sub.title='在 GitHub 选择 Watch 订阅仓库更新';sub.target='_blank';sub.rel='noreferrer';
    // 播放器交给 assets/player.js（双模式：本地音乐 / QQ 音乐）接管；这里不再暂停音频，切路由也不中断播放
    dispose=()=>{};
    const stats=$('.col-right .tone-sage');
    $('.stat-sub',stats).before(...all('.card-star .stat-row'));
    $('.card-star').remove();
    for(const [selector,list,route] of [['#homeConcert',concerts(),'concerts'],['#homeTravel',trips(),'travels']]){
      const card=$(selector);if(!card||!list.length)continue;
      const names=cities(list);
      const preview=`<a href="#/${route}" class="j-stops">${names.slice(0,5).reverse().map(n=>`<span>${esc(n)}</span>`).join('')}${names.length>5?'…':''}</a>`;
      all('.concert-map,.concert-map-status',card).forEach(n=>n.remove());
      insert($('.home-concert-head',card),preview,'afterend');
    }
    const list=$('.col-mid .list-card');
    const pageSize=6,pages=Math.max(1,Math.ceil(POSTS.length/pageSize));
    homePage=Math.min(Math.max(1,homePage),pages);
    const row=p=>`<a class="post-row" href="${postLink(p)}"><span class="post-title">${esc(p.title)}</span><span class="post-date">${esc(String(p.date||'').replace(/-/g,'.'))}</span><span class="j-summary">${esc(summary(p))}</span><small>${esc(unique([p.category,...p.tags]).slice(0,4).join('　·　'))}</small></a>`;
    function showPage(){
      all('.post-row,.j-pager',list).forEach(n=>n.remove());
      const rows=POSTS.slice((homePage-1)*pageSize,homePage*pageSize);
      const pager=pages>1?`<nav class="j-pager" aria-label="文章分页"><button type="button" data-go="prev"${homePage<=1?' disabled':''}>← 上一页</button><span>第 ${homePage} / ${pages} 页</span><button type="button" data-go="next"${homePage>=pages?' disabled':''}>下一页 →</button></nav>`:'';
      insert(list,rows.map(row).join('')+pager);
      all('.j-pager button',list).forEach(b=>b.onclick=()=>{homePage+=b.dataset.go==='next'?1:-1;showPage()});
    }
    showPage();
    $('.list-head small',list).innerHTML=`<a href="#/archive">全部 ${POSTS.length} 篇 →</a>`;
    insert($('.col-mid'),`<div class="j-section"><h2>我的作品</h2><a href="#/works">作品墙 ↗</a></div>${works(2)}`);
    insert($('.col-right'),'<a class="card tone-lemon j-year skin-year" href="#/year">年度手记　↗</a>');
  }
  // 旧编辑器可能把表头、分隔线和各行保存成分段或连在一起的文本。
  function markdown(root){
    for(const p of all('p,h2,h3,h4',root)){
      if(!root.contains(p)||p.querySelector('img'))continue;
      if(p.matches('p') && /^>\s/.test(p.textContent)){
        const q=document.createElement('blockquote');q.textContent=p.textContent.slice(2);
        q.style.cssText='margin:20px 0;padding:14px 18px;border-left:4px solid #9861ce;background:#eae2f4';p.replaceWith(q);continue;
      }
      const text=p.textContent.trim();
      if(/^```/.test(text)){
        let raw=text, last=p;
        while(!/```$/.test(raw.slice(3)) && last.nextElementSibling?.matches('p')){
          last=last.nextElementSibling;raw+='\n'+last.textContent;
        }
        const m=raw.match(/^```([\w#+-]*)\s+([\s\S]*?)\s*```$/);
        if(m){
          const pre=document.createElement('pre');pre.textContent=m[2];
          pre.dataset.lang=m[1];while(p!==last){const prev=last.previousElementSibling;last.remove();last=prev}
          p.replaceWith(pre);
        }
        continue;
      }
      if(!/^\|.*\|$/s.test(text))continue;
      const chunks=[p];
      let n=p.nextElementSibling;
      while(n?.matches('p,h2,h3,h4') && /^\|.*\|$/s.test(n.textContent.trim())&&!n.querySelector('img')){
        chunks.push(n);n=n.nextElementSibling;
      }
      const rows=chunks.map(c=>c.textContent.trim()).join('\n').split(/(?<=\|)\s+(?=\|)/)
        .map(line=>line.slice(1,-1).split(/(?<!\\)\|/).map(c=>c.trim().replace(/\\\|/g,'|')));
      if(rows.length<2||!rows[1].every(c=>/^:?-{2,}:?$/.test(c))||rows.some(r=>r.length!==rows[0].length))continue;
      const tr=(r,tag)=>'<tr>'+r.map(c=>`<${tag}>${esc(c)}</${tag}>`).join('')+'</tr>';
      insert(p,`<div class="j-table" tabindex="0"><table><thead>${tr(rows[0],'th')}</thead><tbody>${rows.slice(2).map(r=>tr(r,'td')).join('')}</tbody></table></div>`,'beforebegin');
      chunks.forEach(c=>c.remove());
    }
    all('pre',root).forEach(pre=>{
      const raw=pre.textContent;
      const button=document.createElement('button');
      button.textContent='复制代码';button.onclick=async()=>{
        try{await navigator.clipboard.writeText(raw);button.textContent='已复制'}
        catch{const range=document.createRange();range.selectNodeContents(pre);getSelection().removeAllRanges();getSelection().addRange(range);button.textContent='已选中，请手动复制'}
        setTimeout(()=>button.textContent='复制代码',2000);
      };
      const pattern=/(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:int|char|bool|static|void|const|volatile|uint\d+_t|float|struct|enum|class|let|var|function|async|await|return|if|else|switch|case|break|continue|for|while|def|import|from|in|True|False|null|true|false)\b|\b(?:0x[\da-fA-F]+|\d+)\b)/g;
      pre.innerHTML=raw.split(pattern).map((s,i)=>i%2?`<span class="tok${ /^[#/]/.test(s)?1:/^['"]/.test(s)?2:/^\d/.test(s)?3:4}">${esc(s)}</span>`:esc(s)).join('');
      insert(pre,`<div class="j-code">${esc(pre.dataset.lang||'CODE')}</div>`,'beforebegin');
      pre.previousElementSibling.append(button);
    });
  }
  function discussion(root,id=''){
    // 只发起公开仓库的通用查询，筛选与匹配均在本地完成。
    const marker=id?'[文章 '+id+']':'[留言]';
    const search=github+'/issues?q='+encodeURIComponent('is:issue in:title "'+marker+'"');
    const create=github+'/issues/new?title='+encodeURIComponent(marker+' ');
    insert(root,`<section class="j-discuss"><h2>${id?'文章讨论':'访客留言'}</h2><p>这里使用公开的 GitHub Issues。任何人都能看到你的账号、留言和回复。请勿粘贴站内私密内容、口令或联系方式。</p><div>${external(esc(create),id?'发表评论':'写留言')}　${external(esc(search),'查看全部讨论')}</div><button type="button">在此加载公开讨论</button><div aria-live="polite"></div></section>`);
    const btn=$('.j-discuss button',root),out=btn.nextElementSibling;
    btn.onclick=async()=>{
      btn.disabled=true;out.textContent='正在读取公开讨论…';
      try{
        const res=await fetch('https://api.github.com/repos/'+repo+'/issues?state=all&per_page=100&sort=updated',{credentials:'omit',referrerPolicy:'no-referrer'});
        if(!res.ok)throw Error();
        const items=(await res.json()).filter(t=>!t.pull_request&&t.title.startsWith(marker));
        out.innerHTML=items.map(t=>`<aside><b>${esc(t.user?.login)} · ${esc(t.created_at.slice(0,10))}</b><p>${esc(t.title.slice(marker.length))} ${esc(t.body?.slice(0,500))}</p>${external(github+'/issues/'+Number(t.number),t.comments+' 条回复')}</aside>`).join('')||'最近更新的 100 个话题中暂无相关留言。';
      }catch{out.textContent='暂时无法读取，请通过上方链接查看。'}
      finally{btn.disabled=false;btn.textContent='刷新公开讨论'}
    };
  }
  function article(p){
    const body=$('.article-body'),card=body.closest('article');
    markdown(body);
    const words=(body.textContent.match(/[\u3400-\u9fff]|[\w]+/g)||[]).length;
    insert($('.article-meta'),`<span>约 ${words} 字 · ${Math.max(1,Math.ceil(words/350))} 分钟</span><button id="readMode"></button>`);
    $('#readMode').onclick=()=>{save('reading',settings('reading')==='on'?'off':'on');appearance()};
    all('img',body).forEach(img=>{
      img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','放大图片 '+img.alt);
      img.onclick=()=>{const box=dialog('<div class="j-lightbox"></div>');$('.j-lightbox',box).append(img.cloneNode());$('.j-lightbox img',box).onclick=()=>box.close()};
      img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}};
    });
    const headings=all('h1,h2,h3,h4',body);
    insert(card,'<div class="j-reading"><aside class="j-toc"><b>文章目录</b></aside></div>','beforebegin');
    const wrap=$('.j-reading'),toc=$('.j-toc');
    wrap.prepend(card);toc.hidden=!headings.length;
    headings.forEach(h=>{
      const b=document.createElement('button');b.textContent=h.textContent;
      b.onclick=()=>h.scrollIntoView({block:'start'});toc.append(b);
    });
    const bar=document.createElement('div');bar.id='j-progress';document.body.append(bar);
    const buttons=all('button',toc);
    function progress(){
      const rect=body.getBoundingClientRect();
      bar.style.transform='scaleX('+Math.min(1,Math.max(0,(innerHeight-rect.top)/Math.max(1,rect.height)))+')';
      const active=Math.max(0,headings.findLastIndex(h=>h.getBoundingClientRect().top<145));
      buttons.forEach((b,i)=>b.classList.toggle('current',i===active));
    }
    addEventListener('scroll',progress,{passive:true});addEventListener('resize',progress);
    const ro=new ResizeObserver(progress);ro.observe(body);
    dispose=()=>{removeEventListener('scroll',progress);removeEventListener('resize',progress);ro.disconnect();bar.remove()};
    const i=POSTS.indexOf(p),near=[POSTS[i+1],POSTS[i-1]];
    const score=q=>Number(q.category===p.category)+q.tags.filter(t=>p.tags.includes(t)).length*2;
    const related=POSTS.filter(q=>q!==p&&!near.includes(q)&&score(q)).sort((a,b)=>score(b)-score(a)).slice(0,3);
    insert(card,'<nav class="j-next">'+[...near,...related].map((q,k)=>q?`<a href="${postLink(q)}"><small>${['上一篇','下一篇'][k]||'相关阅读'}</small> ${esc(q.title)}</a>`:'').join('')+'</nav>');
    discussion(card,p.id);
  }
  // 只展示站长明确标记的回忆字段，旧的自由备注可能包含座位号。
  function field(c,key){
    return String(c.note||'').split(/[；;]/).map(s=>s.trim()).find(s=>s.startsWith(key+'：'))?.slice(key.length+1).trim()||'';
  }
  const artist=c=>field(c,'歌手')||String(c.title||'').split(/[\s《【[(（]/)[0].replace(/演唱会$|世界巡回.*$/,'');
  function liveReport(list){
    const names=list.map(artist).filter(Boolean);
    const freq=unique(names).map(n=>[n,names.filter(x=>x===n).length]).sort((a,b)=>b[1]-a[1]);
    const first=list.filter(c=>/^\d{4}-\d\d-\d\d/.test(date(c))).at(-1);
    const days=first?Math.floor((Date.now()-new Date(date(first).slice(0,10)+'T00:00:00'))/86400000):null;
    const best=list.find(c=>field(c,'难忘'));
    return `<div class="j-numbers">${[[list.length,'场现场'],[cities(list).length,'座城市'],[freq.length,'组艺人'],[freq.length?freq.filter(f=>f[1]===freq[0][1]).map(f=>f[0]).slice(0,3).join(' / '):'—','常见面 · '+(freq[0]?.[1]||0)+' 场']].map(([a,b])=>`<div><strong>${esc(a)}</strong>${esc(b)}</div>`).join('')}</div>
    <small>艺人按演出名称估算，优先采用备注中的歌手。${days>=0&&days!==null?'距所选范围内第一场已有 '+days+' 天。':''}</small>${best?`<p>难忘的瞬间 · ${esc(best.title)}　${esc(field(best,'难忘'))}</p>`:''}`;
  }
  function ticketWall(){
    const list=concerts();
    if(!list.length)return;
    all('.concert-note',app).forEach(n=>n.remove());
    insert($('.page-head'),`<section class="j-album"><div class="j-section"><h2>现场票根</h2><select aria-label="演唱会年份" id="liveYear"><option value="">历年</option>${unique(list.map(c=>date(c).slice(0,4))).filter(y=>/^\d{4}$/.test(y)).map(y=>'<option>'+y+'</option>').join('')}</select></div><div id="j-live"></div><div class="j-tickets"></div></section>`,'afterend');
    function show(){
      const chosen=list.filter(c=>date(c).startsWith($('#liveYear').value));
      $('#j-live').innerHTML=liveReport(chosen);
      $('.j-tickets').innerHTML=chosen.map(c=>{const t=artistTone(c.title||c.venue);return `<button class="j-ticket${t.rainbow?' is-rainbow':''}" style="${toneStyle(t)}"><small>LIVE　/　${esc(c.date)}</small><strong>${esc(c.title||c.venue)}</strong><span>${esc(c.city)}　${esc(c.venue)}</span><b>No. ${String(list.length-list.indexOf(c)).padStart(3,'0')}　 ↗</b></button>`}).join('');
      all('.j-ticket').forEach((btn,i)=>btn.onclick=()=>{
        const c=chosen[i];
        const media=String(c.note||'').split(/[；;]/).map(s=>s.trim()).map(s=>{
          const src=url(s.slice(3).trim());if(!src)return '';
          if(s.startsWith('照片：'))return `<img loading="lazy" src="${src}" alt="现场照片" referrerpolicy="no-referrer">`;
          if(s.startsWith('视频：'))return `<video controls preload="none" src="${src}"></video>`;
          return '';
        }).join('');
        const story=POSTS.find(p=>date(p)===date(c)&&/现场|演唱会|巡演/.test(p.title+p.category));
        dialog(`<small>LIVE　/　${esc(c.date)}</small><h2>${esc(c.title)}</h2><p>${esc(c.city)} · ${esc(c.venue)}</p>${['心情','回忆','难忘'].map(k=>field(c,k)?`<p>${k}　${esc(field(c,k))}</p>`:'').join('')}${media}${story?`<a href="${postLink(story)}">阅读现场手记 →</a>`:''}`);
      });
    }
    $('#liveYear').onchange=show;show();
  }

  // ===== 旅行信封：把去过的每个地方做成一只信封（邮票 + 邮戳 + 封口章），在 #/travels 页代替原来的文字时间线 =====
  const ENV_PAPERS = ["#ffe3b3", "#ffeaa6", "#cdeec6", "#c3e6ff", "#dbd2ff", "#ffc9dc", "#c5f0e8", "#ffe0c9", "#e4eec0", "#cfe0ff"];
  const ENV_POSTMARK = "data:image/svg+xml," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 54'><g fill='none' stroke='#17161c' stroke-width='2.2' stroke-linecap='round'>" +
    "<circle cx='27' cy='27' r='21'/><circle cx='27' cy='27' r='14.5' stroke-dasharray='3 3.4' stroke-width='1.6'/>" +
    "<path d='M50 17c5-5 9 5 14 0s9 5 14 0 9 5 14 0'/><path d='M50 27c5-5 9 5 14 0s9 5 14 0 9 5 14 0'/><path d='M50 37c5-5 9 5 14 0s9 5 14 0 9 5 14 0'/></g></svg>"
  ).replace(/'/g, "%27");
  // 每个城市一份稳定的信封纸色：--env 纸面 / --env-flap 封口折页 / --env-deep 邮票与封口章
  function envTone(city) {
    const s = String(city || "旅行");
    let h = 0;
    for (const ch of s) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    const hex = ENV_PAPERS[h % ENV_PAPERS.length];
    return { hex, flap: mixHex(hex, "#7a5a34", 0.18), deep: mixHex(hex, "#1f1726", 0.56) };
  }
  function envelopeWall() {
    const list = trips();
    const wrap = $('.concert-timeline');
    if (!list.length || !wrap) return;
    const years = [], byYear = {};
    list.forEach((t) => {
      const y = date(t).slice(0, 4) || '未标日期';
      if (!byYear[y]) { byYear[y] = []; years.push(y); }
      byYear[y].push(t);
    });
    const ordered = years.flatMap((y) => byYear[y]);
    wrap.innerHTML = years.map((y) =>
      `<div class="group-title">${esc(y)}<span>${byYear[y].length} 次</span></div>` +
      '<div class="j-envelopes">' + byYear[y].map((t) => {
        const tone = envTone(t.city);
        const no = String(list.length - list.indexOf(t)).padStart(3, '0');
        const ch0 = Array.from(String(t.city || '旅').trim())[0] || '旅';
        return `<button type="button" class="j-env" style="--env:${tone.hex};--env-flap:${tone.flap};--env-deep:${tone.deep}">` +
          '<span class="env-flap" aria-hidden="true"></span>' +
          '<span class="env-no">No. ' + no + '</span>' +
          '<span class="env-stamp" aria-hidden="true"><i>' + esc(ch0) + '</i></span>' +
          `<span class="env-post" aria-hidden="true" style="background-image:url('${ENV_POSTMARK}')"></span>` +
          '<span class="env-seal" aria-hidden="true">' + esc(ch0) + '</span>' +
          '<span class="env-body">' +
            '<b class="env-city">' + esc(t.city || '未填城市') + '</b>' +
            (t.spot ? '<em class="env-spot">' + esc(t.spot) + '</em>' : '') +
            '<span class="env-date">' + esc(date(t).replace(/-/g, '.') || '未标日期') + '</span>' +
            (t.note ? '<span class="env-note">' + esc(t.note) + '</span>' : '') +
          '</span>' +
        '</button>';
      }).join('') + '</div>'
    ).join('');
    all('.j-env', wrap).forEach((btn, i) => btn.onclick = () => {
      const t = ordered[i]; if (!t) return;
      const media = String(t.note || '').split(/[；;]/).map((s) => s.trim()).map((s) => {
        const src = url(s.slice(3).trim()); if (!src) return '';
        if (s.startsWith('照片：')) return `<img loading="lazy" src="${src}" alt="旅行照片" referrerpolicy="no-referrer">`;
        if (s.startsWith('视频：')) return `<video controls preload="none" src="${src}"></video>`;
        return '';
      }).join('');
      const story = POSTS.find((p) => date(p) === date(t) && /旅行|游记|去过/.test(p.title + p.category));
      dialog(`<small>TRAVEL　/　${esc(date(t))}</small><h2>${esc(t.city || '旅行')}${t.spot ? ' · ' + esc(t.spot) : ''}</h2>${t.note ? `<p>${esc(t.note)}</p>` : ''}${media}${story ? `<a href="${postLink(story)}">阅读旅行手记 →</a>` : ''}`);
    });
  }
  function yearPage(){
    const allYears=unique([thisYear,...[...POSTS,...NOTES,...trips(),...concerts()].map(c=>date(c).slice(0,4))]).filter(y=>/^\d{4}$/.test(y)).sort().reverse();
    insert(app,`<section class="j-album"><div class="j-section"><h2>这一年的足迹</h2><select id="j-year" aria-label="选择年份">${allYears.map(y=>'<option>'+y+'</option>').join('')}</select></div><div id="report"></div></section>`);
    const select=$('#j-year');
    function render(){
      const y=select.value,filter=c=>date(c).startsWith(y);
      const ps=POSTS.filter(filter),ns=NOTES.filter(filter),ls=concerts().filter(filter),ts=trips().filter(filter);
      const start=new Date(Date.UTC(+y,0,1)), days=(Date.UTC(+y+1,0,1)-start)/86400000;
      const activity=[...ps,...ns], counts=new Map();
      activity.forEach(item=>counts.set(date(item),(counts.get(date(item))||0)+1));
      let heat='';
      for(let i=0;i<days;i++){
        const d=new Date(+start+i*86400000).toISOString().slice(0,10),count=counts.get(d)||0;
        heat+=`<i title="${d} · ${count} 篇" data-level="${Math.min(4,count)}" ${i?'':'style="grid-row:'+((start.getUTCDay()+6)%7+1)+'"'}></i>`;
      }
      $('#report').innerHTML=`<p>${y} 年，用 ${counts.size} 天写下 ${ps.length} 篇文章和 ${ns.length} 条随笔。${ts.length} 次旅行，去过 ${cities(ts).length} 座城市。</p><h3>写作热力图</h3><div class="j-heat">${heat}</div><small>每格一天，颜色越深，更新越多。包括文章与随笔。</small>
      <h3>听过的现场</h3>${liveReport(ls)}<h3>旅行线路</h3><p>${esc(ts.reverse().map(t=>t.city).filter(Boolean).join(' → ')||'暂无旅行记录')}</p>
      <h3>按月回看</h3>${Array.from({length:12},(_,i)=>{
        const m=y+'-'+String(i+1).padStart(2,'0'),match=c=>date(c).startsWith(m);
        const labels=[...ps.filter(match).map(p=>`<a href="${postLink(p)}">${esc(p.title)}</a>`),...ls.filter(match).map(c=>`<a href="#/concerts">${esc(c.title)}</a>`),...ts.filter(match).map(t=>`<a href="#/travels">${esc(t.city)}</a>`)];
        if(ns.some(match))labels.push('<a href="#/notes">随笔 × '+ns.filter(match).length+'</a>');
        return labels.length?`<div class="j-month"><b>${i+1} 月</b><div>${labels.join('')}</div></div>`:'';
      }).join('')}`;
    }
    select.onchange=render;render();
  }
  function about(){
    const first=newest(POSTS).at(-1),trip=trips().at(-1),live=concerts().at(-1);
    const milestones=[first&&[first.date,'写下第一篇文章',first.title],trip&&[trip.date,'旅行记录的起点',trip.city],live&&[live.date,'第一张现场票根',live.title],[SITE.since,'小站上线',SITE.name]].filter(Boolean).sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
    insert($('.about-grid .article-body'),`<p>这里收藏着调试板子时踩过的坑，也留着从演唱会回来的夜晚。想看做过的小工具，可以从<a href="#/works">作品墙</a>开始。</p><h3>我的时间线</h3>${milestones.map(([d,h,v])=>`<div class="j-milestone"><small>${esc(d)}</small><b>${h}</b>${esc(v)}</div>`).join('')}
    <h3>最近关注</h3>${esc(unique(POSTS.flatMap(p=>p.tags)).slice(0,6).join(' · '))}<h3>常听的歌</h3>${esc((typeof PLAYLIST==='undefined'?[]:PLAYLIST).slice(0,4).map(s=>s.title).join(' · '))}
    <h3>今年的目标</h3>${esc(NOTES.find(n=>date(n).startsWith(thisYear)&&n.text.startsWith('年度目标：'))?.text.slice(5)||'多做几个有用的小工具，多写几篇实战复盘，也给喜欢的现场留点时间。')}<p><a href="#/year">查看年度手记 →</a></p>`);
  }
  function friends(){
    const links=NOTES.map(n=>n.text.match(/^友链[：:]\s*(.+?)\s+(https:\/\/\S+)$/)).filter(m=>m&&url(m[2]));
    insert(app,`<section class="j-album"><h2>朋友的小站</h2>${links.map(m=>external(url(m[2]),m[1])).join('　')||'<p>第一位邻居的席位还空着。欢迎到<a href="#/guest">留言板</a>介绍你的小站。</p>'}<h3>常去的技术社区</h3>${external('https://community.st.com/','STM32 社区')}　${external('https://forum.lvgl.io/','LVGL 论坛')}　${external('https://www.esp32.com/','ESP32 论坛')}</section>`);
  }
  function adminHelp(){
    for(const [sel,help] of [
      ['#setConcerts','旧备注默认不在页面显示。要公开回忆，请在备注里用中文分号分隔，例如 歌手：艺名；心情：开心；回忆：现场感想；难忘：安可；照片：https://…；视频：https://… 。照片可重复，媒体地址应允许公开访问。'],
      ['#noteText','添加友链请写「友链：站名 https://…」。添加本年目标请写「年度目标：…」。它们也会出现在随笔墙。'],
      ['#fBody','首页「最近更新」每页显示 6 篇文章，其余在列表下方翻页查看。标签「作品」收录到作品墙。作品正文支持「状态：开发中」「演示：https://…」和 GitHub、安装包链接。']
    ]){
      const el=$(sel);if(!el||el.dataset.help)return;
      el.dataset.help='1';insert(el,`<div class="admin-hint">${esc(help)}</div>`,'afterend');
    }
  }
  const pages={works:['作品墙',()=>insert(app,works())],year:['年度手记',yearPage],guest:['留言板',()=>discussion(app)],friends:['友链',friends]};
  // 原站所有路由都替换主容器内容。仅处理新页面的根节点，避免地图与播放器触发二次初始化。
  let previous;
  function render(){
    if(!app.firstElementChild||typeof SITE==='undefined'||typeof POSTS==='undefined')return;
    if(location.hash==='#/admin'){
      adminHelp();
      if(app.lastElementChild!==previous){
        dispose();dispose=()=>{};previous=app.lastElementChild;
        const observer=new MutationObserver(records=>{
          adminHelp();
          const preview=$('#previewBox');
          if(preview&&records.some(r=>r.target===preview&&[...r.addedNodes].some(n=>n.nodeName==='P')))markdown(preview);
        });
        observer.observe(previous,{childList:true,subtree:true});
        dispose=()=>observer.disconnect();
      }
      return;
    }
    if(previous===app.firstElementChild)return;
    dispose();dispose=()=>{};
    all('.journal-modal').forEach(d=>d.close());
    if(!initialized)init();
    const route=location.hash.replace(/^#\/?/,'');
    html.dataset.view=route.split('/')[0];
    if(Object.hasOwn(pages,route)){
      const [label,fn]=pages[route];
      app.innerHTML=`<div class="page-head"><div class="page-kicker">${esc(SITE.name)}　 /　 JOURNAL</div><h1 class="page-title">${label}</h1></div>`;
      all('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===route));fn();
    }else if($('.home-grid'))home();
    else if(route==='concerts')ticketWall();
    else if(route==='travels')envelopeWall();
    else if(route==='about')about();
    else if(route.startsWith('post/')&&$('article.content-card'))article(POSTS.find(p=>postLink(p)===location.hash));
    else if(route==='notes'&&!NOTES.length)insert(app,'<p>还没有随笔，先去看看<a href="#/archive">文章归档 →</a></p>');
    else if(route==='archive')insert($('.page-head'),'<a class="j-year-link" href="#/year">写作热力图 · 年度回顾 ↗</a>');
    previous=app.firstElementChild;
    document.title=[$('.page-title')?.textContent,SITE.name].filter(Boolean).join(' · ');
    appearance();
  }
  new MutationObserver(render).observe(app,{childList:true});
  addEventListener('hashchange',()=>{
    if(location.hash==='#/admin'){html.dataset.view='admin';html.classList.remove('reading');document.querySelectorAll('.journal-modal').forEach(d=>d.close())}
  });
})();
