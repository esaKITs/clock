/* Exact reviewed workbook rows, not a second set of language generators. */
'use strict';
window.ClockData = {
  tables: {}, metadata: null, loaded: false, error: null,
  language: l => l === 'zh-Hant' ? 'zh' : l,
  types: ['everyday','daypart','formal24','relative','special','military_us'],
  row(l, n) { return this.tables[this.language(l)]?.[((n % 1440) + 1440) % 1440]; },
  form(l, n, type) {
    const a = this.row(l,n)?.[this.types.indexOf(type)];
    if (!a) return null;
    return {type, text:a[0], kana:l==='ja'?a[1]:null,
      traditional:this.language(l)==='zh'?a[1]:null, latin:a[2]};
  },
  allowedVariant(v) {
    return !/未確認|要専門家確認/.test(v['状態']) &&
      !/保留/.test(v['提供設定']) && /選択|用途限定|音声参照/.test(v['提供設定']);
  },
  forms(l, n, types, flags={}) {
    const forms = types.map(k=>this.form(l,n,k)).filter(Boolean);
    const language=this.language(l);
    const classes={'Alternative Expressions':'alternative','Pronunciation Variants':'pronunciation','Word-form Variants':'wordform'};
    const variants=this.metadata?.variants.filter(v=>v.lang===language&&this.allowedVariant(v))||[];
    for(const v of variants) {
      const kind=classes[v['分類']]; if(!flags[kind]) continue;
      // Military readings are a separate explicitly selected teaching use.
      if(v['提供設定']==='用途限定') continue;
      const base=v['基本形（候補含む）'], alt=v['異形・別表現（候補含む）'];
      const scope=v['時刻・対象'], time=/^(\d{1,2}):(\d{2})$/.exec(scope);
      const regional=v['状態']==='使用域・地域差あり';
      for(const f of forms.slice()) {
        if(f.variantClass) continue;
        let g=null;
        if(language==='ja'&&kind==='pronunciation') {
          // Minute examples denote the minute compound at any hour. Hour
          // variants replace a complete kana token, never part of 17時, etc.
          if(time&&+time[1]===0&&n%60!==+time[2]) continue;
          const token=new RegExp('(^|\\s)'+base+'(?=\\s|$)');
          if(!token.test(f.kana||'')) continue;
          const latinBase={
            'じゅっぷん':'juppun','にじゅっぷん':'nijuppun','さんじゅっぷん':'sanjuppun',
            'よんじゅっぷん':'yonjuppun','ごじゅっぷん':'gojuppun','はっぷん':'happun',
            'じゅうはっぷん':'jūhappun','にじゅうはっぷん':'nijūhappun','さんじゅうはっぷん':'sanjūhappun',
            'よんじゅうはっぷん':'yonjūhappun','ごじゅうはっぷん':'gojūhappun',
            'しちじ':'shichiji','じゅうしちじ':'jūshichiji'}[base];
          g={...f,kana:f.kana.replace(token,(_,space)=>space+alt),
            latin:f.latin?.replace(new RegExp('(^|\\s)'+latinBase+'(?=\\s|$)'),(_,space)=>space+v['補助表記・繁体字'])};
        } else if(kind==='wordform' && !time) {
          const tokens=f.text.split(/(\s+)/); if(!tokens.includes(base)) continue;
          g={...f,text:tokens.map(x=>x===base?alt:x).join('')};
          if(f.latin) {
            const bg={'единайсет':['edinayset','edinadeset'],'дванайсет':['dvanayset','dvanadeset'],
              'тринайсет':['trinayset','trinadeset'],'четиринайсет':['chetirinayset','chetirinadeset'],
              'петнайсет':['petnayset','petnadeset'],'шестнайсет':['shestnayset','shestnadeset'],
              'седемнайсет':['sedemnayset','sedemnadeset'],'осемнайсет':['osemnayset','osemnadeset'],
              'деветнайсет':['devetnayset','devetnadeset'],'двайсет':['dvayset','dvadeset'],
              'трийсет':['triyset','trideset'],'четирийсет':['chetiriyset','chetirideset']};
            const pair=bg[base]||({'چهار':['chahâr','châr'],'شش':['shesh','shish']})[base];
            g.latin=pair?f.latin.split(' ').map(x=>x===pair[0]?pair[1]:x).join(' '):null;
          }
        } else if(language==='zh'&&kind==='pronunciation') {
          if((f.latin||'').includes(base)) g={...f,latin:f.latin.replace(base,alt)};
        } else {
          if(!time) continue;
          const target=+time[1]*60+(+time[2]);
          if(n!==target&&!(target>=60&&target<720&&n===target+720)) continue;
          if(f.text.toLocaleLowerCase()!==base.toLocaleLowerCase()) continue;
          // Reuse workbook readings when the alternative is another main form.
          const known=this.types.map(k=>this.form(l,n,k)).find(x=>x?.text===alt);
          g=known?{...known,type:f.type}:{...f,text:alt,kana:null,traditional:null,latin:null};
          const aux=v['補助表記・繁体字'];
          if(aux) {
            const parts=aux.split(/\s*\/\s*/);
            if(language==='ja') {g.kana=parts[0];g.latin=parts[1]||g.latin;}
            else if(language==='zh') {g.traditional=parts[0];g.latin=parts[1]||g.latin;}
            else if(language==='ko') g.latin=parts.at(-1);
            else g.latin=aux;
          }
        }
        if(g) forms.push({...g,variantClass:kind,regional,source:v['出典ID'],scope:v['提供設定'],variantId:this.metadata.variants.indexOf(v)});
      }
    }
    return forms;
  }
};
ClockData.ready=(async()=>{
  try {
    const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path+': '+r.status);return r.json()};
    const metadata=await get('data/review.json');
    const tables=await Promise.all(metadata.languages.map(async l=>[l,await get('data/'+l+'.json')]));
    for(const [l,table] of tables){if(table.length!==1440)throw Error('Incomplete '+l);ClockData.tables[l]=table;}
    ClockData.metadata=metadata;ClockData.loaded=true;
  }catch(e){ClockData.error=e;console.error('Clock language data:',e);}
})();
