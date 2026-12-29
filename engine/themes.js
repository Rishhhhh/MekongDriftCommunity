// Region art direction, independent of saved boat, physics and race tuning.
export const themes={
 vn:{en:'Vietnam',vi:'Việt Nam',title:'Cần Thơ',accent:'#ffc854',fog:0xffd39a,sun:0xffc67e,ground:0x879481},
 kh:{en:'Cambodia',vi:'Campuchia',title:'Phnom Penh',accent:'#ff9778',fog:0xf2b39b,sun:0xff9c69,ground:0xa76c64},
 la:{en:'Laos',vi:'Lào',title:'Si Phan Don',accent:'#83edcf',fog:0xa6d6d0,sun:0xffefd7,ground:0x50857d},
 th:{en:'Thailand',vi:'Thái Lan',title:'Mun',accent:'#c7b6ff',fog:0xe2c8ec,sun:0xffddb6,ground:0x806e91}
};
let song,button,lang,ride,mode;
export const radio={
 bind(language){
   lang=language;
   button=document.createElement('button');
   button.id='music';
   button.onclick=()=>{
     localStorage.setItem('river.music',localStorage.getItem('river.music')==='on'?'off':'on');
     this.sync(ride,mode);
   };
   document.querySelector('#plan').append(button);
   this.sync();
   document.addEventListener('visibilitychange',()=>this.sync(ride,mode));
   window.addEventListener('pagehide',()=>song?.pause());
 },
 sync(course,state){
   ride=course;mode=state;
   if(!button)return;
   const on=localStorage.getItem('river.music')==='on';
   button.setAttribute('aria-pressed',on);
   button.textContent='♫ '+(lang==='vi'?(on?'Nhạc bật':'Nhạc tắt'):(on?'Music on':'Music off'));
   if(!on||document.hidden||!ride?.tour||(mode!=='run'&&mode!=='moored')){song?.pause();return}
   const src='/media/'+(ride.river.country||'vn')+'.mp3';
   if(song?.getAttribute('src')!==src){
     song?.pause();song=new Audio(src);song.loop=true;song.volume=.28;
   }
   song.play().catch(()=>{});
 }
};
