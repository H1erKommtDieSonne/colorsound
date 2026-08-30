'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Expand, ListMusic, Pause, Play, Plus, RotateCcw, SkipBack, SkipForward, Volume2, Waves } from 'lucide-react';

type Track = { id: string; name: string; artist: string; url: string };
type VisualMode = 'cosmos' | 'core' | 'singularity' | 'waves' | 'particles' | 'sphere' | 'tunnel';
const formatTime = (value: number) => Number.isFinite(value) ? `${Math.floor(value / 60)}:${Math.floor(value % 60).toString().padStart(2, '0')}` : '0:00';

export default function Home() {
  const audioRef = useRef<HTMLAudioElement>(null), canvasRef = useRef<HTMLCanvasElement>(null), fileRef = useRef<HTMLInputElement>(null);
  const contextRef = useRef<AudioContext | null>(null), analyserRef = useRef<AnalyserNode | null>(null), frameRef = useRef(0), tracksRef = useRef<Track[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]), [active, setActive] = useState(0), [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0), [current, setCurrent] = useState(0), [volume, setVolume] = useState(.82);
  const [mode, setMode] = useState<VisualMode>('core');
  tracksRef.current = tracks;

  const initAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || analyserRef.current) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const context = new AudioCtx(), analyser = context.createAnalyser();
    analyser.fftSize = 512; analyser.smoothingTimeConstant = .84;
    context.createMediaElementSource(audio).connect(analyser); analyser.connect(context.destination);
    contextRef.current = context; analyserRef.current = analyser;
  }, []);

  const chooseTrack = async (index: number, autoplay = true) => {
    setActive(index); setCurrent(0);
    if (autoplay) requestAnimationFrame(async () => { initAudio(); await contextRef.current?.resume(); await audioRef.current?.play(); });
  };
  const moveTrack = (delta: number) => tracks.length && chooseTrack((active + delta + tracks.length) % tracks.length);
  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio || !tracks.length) return fileRef.current?.click();
    initAudio(); await contextRef.current?.resume();
    if (audio.paused) await audio.play(); else audio.pause();
  };

  useEffect(() => () => { cancelAnimationFrame(frameRef.current); tracksRef.current.forEach(t => URL.revokeObjectURL(t.url)); contextRef.current?.close(); }, []);
  useEffect(() => {
    const canvas = canvasRef.current, ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let phase = 0;
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), width = canvas.clientWidth, height = canvas.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) { canvas.width = width * dpr; canvas.height = height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
      const analyser = analyserRef.current, bins = new Uint8Array(analyser?.frequencyBinCount || 128); analyser?.getByteFrequencyData(bins);
      const energy = bins.reduce((s, v) => s + v, 0) / bins.length / 255, bass = bins.slice(0, 16).reduce((s, v) => s + v, 0) / 16 / 255; phase += .006 + energy * .03;
      const gradient = ctx.createRadialGradient(width * .52, height * .48, 0, width * .5, height * .5, width * .7);
      gradient.addColorStop(0, `rgba(16,49,56,${.2 + bass * .25})`); gradient.addColorStop(.48, '#07171c'); gradient.addColorStop(1, '#03090b'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
      if (mode === 'cosmos') {
        const cx=width/2,cy=height/2,radius=Math.min(width,height)*(.13+bass*.025);
        for(let i=0;i<240;i++){const bin=bins[(i*13)%bins.length]/255,depth=(i%31)/31,angle=i*2.399+phase*(.08+depth*.16),orbit=radius*1.4+depth*Math.max(width,height)*.58,x=cx+Math.cos(angle)*orbit,y=cy+Math.sin(angle*1.03)*orbit*.48,size=.35+bin*3.2+(i%11===0?2:0);ctx.fillStyle=i%13===0?`rgba(255,112,74,${.2+bin*.7})`:`rgba(138,242,225,${.12+bin*.72})`;ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill()}
        for(let ring=0;ring<6;ring++){ctx.beginPath();for(let step=0;step<=100;step++){const a=step/100*Math.PI*2+phase*.18,wave=(bins[(step*2+ring*17)%bins.length]/255)*18,r=radius*(1.5+ring*.28)+wave,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*(.34+ring*.035);step?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle=ring%2?`rgba(255,105,62,${.1+energy*.28})`:`rgba(92,241,205,${.13+energy*.35})`;ctx.stroke()}
        for(let ring=0;ring<12;ring++){const depth=(ring/12+phase*.05)%1,size=8+depth*radius*.8,sides=3+ring%3;ctx.beginPath();for(let side=0;side<=sides;side++){const a=side/sides*Math.PI*2+phase+depth,x=cx+Math.cos(a)*size,y=cy+Math.sin(a)*size*.58;side?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle=`rgba(105,245,215,${(1-depth)*.32})`;ctx.stroke()}
        ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.strokeStyle=`rgba(92,241,205,${.18+energy*.5})`;ctx.lineWidth=1.5;ctx.shadowBlur=22;ctx.shadowColor='#5cf1cd';ctx.stroke();
      } else if (mode === 'core') {
        const cx=width/2,cy=height/2,radius=Math.min(width,height)*(.24+bass*.065);ctx.lineWidth=1;
        for(let lat=-8;lat<=8;lat++){ctx.beginPath();for(let step=0;step<=72;step++){const a=step/72*Math.PI*2,b=lat/17*Math.PI,pulse=1+(bins[(step*5+lat*9+256)%bins.length]/255)*.22;let x=Math.cos(b)*Math.cos(a)*radius*pulse,y=Math.sin(b)*radius*pulse,z=Math.cos(b)*Math.sin(a)*radius*pulse;const rot=phase*.8,rx=x*Math.cos(rot)-z*Math.sin(rot),rz=x*Math.sin(rot)+z*Math.cos(rot),scale=1.1+rz/radius*.22;x=cx+rx*scale;y=cy+y*scale;step?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle=lat%4===0?`rgba(255,101,63,${.2+energy*.65})`:`rgba(89,244,210,${.16+energy*.62})`;ctx.shadowBlur=16+bass*25;ctx.shadowColor=lat%4===0?'#ff653f':'#5cf1cd';ctx.stroke()}
        for(let i=0;i<110;i++){const bin=bins[(i*11)%bins.length]/255,a=i*2.399+phase*(.45+(i%3)*.12),orbit=radius*(1.25+(i%13)/14),x=cx+Math.cos(a)*orbit,y=cy+Math.sin(a)*orbit*.42,size=.7+bin*4+(i%9===0?2.5:0);ctx.fillStyle=i%7===0?`rgba(255,105,62,${.28+bin*.7})`:`rgba(132,255,225,${.18+bin*.78})`;ctx.beginPath();if(i%4===0)ctx.rect(x-size,y-size,size*2,size*2);else ctx.arc(x,y,size,0,Math.PI*2);ctx.fill()}
      } else if (mode === 'singularity') {
        const cx=width/2,cy=height/2,edge=Math.min(width,height)*.31;
        for(let ring=0;ring<30;ring++){const depth=(ring/30+phase*(.055+energy*.05))%1,size=4+depth*Math.max(width,height)*.69,sides=3+ring%5,twist=phase*1.4+depth*3.5;ctx.beginPath();for(let side=0;side<=sides;side++){const a=side/sides*Math.PI*2+twist,wobble=1+(bins[(ring*7+side*13)%bins.length]/255)*.22,x=cx+Math.cos(a)*size*wobble,y=cy+Math.sin(a)*size*.57*wobble;side?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle=ring%5===0?`rgba(255,91,48,${(1-depth)*.9})`:`rgba(74,233,207,${(1-depth)*.58})`;ctx.lineWidth=.7+(1-depth)*2.1;ctx.stroke()}
        const halo=ctx.createRadialGradient(cx,cy,0,cx,cy,edge);halo.addColorStop(0,'rgba(0,0,0,.96)');halo.addColorStop(.55,'rgba(0,5,6,.9)');halo.addColorStop(.78,`rgba(255,91,48,${.08+bass*.28})`);halo.addColorStop(.82,`rgba(92,241,205,${.16+energy*.4})`);halo.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=halo;ctx.beginPath();ctx.arc(cx,cy,edge,0,Math.PI*2);ctx.fill();
        for(let i=0;i<90;i++){const a=i*2.399+phase*.7,orbit=edge*(.72+(i%17)/25),bin=bins[(i*9)%bins.length]/255,x=cx+Math.cos(a)*orbit,y=cy+Math.sin(a)*orbit*.34;ctx.fillStyle=`rgba(170,255,235,${.08+bin*.7})`;ctx.beginPath();ctx.arc(x,y,.4+bin*2.6,0,Math.PI*2);ctx.fill()}
      } else if (mode === 'waves') {
        for (let layer = 0; layer < 7; layer++) { ctx.beginPath(); for (let i = 0; i <= 180; i++) { const x=i/180*width, bin=bins[Math.floor(i/180*bins.length)]/255, y=height*(.39+layer*.04)+Math.sin(i*.07+phase*(2.2+layer*.13)+layer)*(30+layer*12)+bin*(62+layer*13)-bass*45; i?ctx.lineTo(x,y):ctx.moveTo(x,y); } ctx.strokeStyle=layer%2?`rgba(255,105,62,${.1+energy*.5})`:`rgba(87,238,205,${.13+energy*.65})`;ctx.lineWidth=layer?1:2.2;ctx.shadowBlur=18+bass*25;ctx.shadowColor=layer%2?'#ff663f':'#4ef0cc';ctx.stroke(); }
      } else if (mode === 'particles') {
        for (let i=0;i<190;i++){const bin=bins[(i*7)%bins.length]/255,orbit=45+(i%17)*Math.min(width,height)/24,angle=i*2.399+phase*(.2+(i%5)*.07),x=width/2+Math.cos(angle)*orbit*(1+bass*.25),y=height/2+Math.sin(angle*1.07)*orbit*.55,size=.6+bin*(2+i%5)+bass*(i%8)*.35;ctx.fillStyle=i%5===0?`rgba(255,105,62,${.12+bin*.75})`:`rgba(115,255,222,${.1+bin*.8})`;ctx.strokeStyle=ctx.fillStyle;ctx.beginPath();if(i%3===0)ctx.rect(x-size,y-size,size*2,size*2);else if(i%3===1){ctx.moveTo(x,y-size*1.5);ctx.lineTo(x+size*1.3,y+size);ctx.lineTo(x-size*1.3,y+size);ctx.closePath()}else ctx.arc(x,y,size,0,Math.PI*2);i%4?ctx.fill():ctx.stroke()}
      } else if (mode === 'sphere') {
        const radius=Math.min(width,height)*(.22+bass*.055),cx=width/2,cy=height/2;ctx.lineWidth=1;
        for(let lat=-6;lat<=6;lat++){ctx.beginPath();for(let step=0;step<=64;step++){const a=step/64*Math.PI*2,b=lat/13*Math.PI,pulse=1+(bins[(step*3+lat*5+256)%bins.length]/255)*.18;let x=Math.cos(b)*Math.cos(a)*radius*pulse,y=Math.sin(b)*radius*pulse,z=Math.cos(b)*Math.sin(a)*radius*pulse;const rot=phase*.65,rx=x*Math.cos(rot)-z*Math.sin(rot),rz=x*Math.sin(rot)+z*Math.cos(rot),scale=1.15+rz/radius*.2;x=cx+rx*scale;y=cy+y*scale;step?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle=`rgba(${lat%3?'90,244,211':'255,105,62'},${.14+energy*.65})`;ctx.shadowBlur=13;ctx.shadowColor=lat%3?'#5cf1cd':'#ff6847';ctx.stroke()}
        for(let lon=0;lon<12;lon++){ctx.beginPath();for(let step=0;step<=40;step++){const b=-Math.PI/2+step/40*Math.PI,a=lon/12*Math.PI*2+phase*.65;let x=Math.cos(b)*Math.cos(a)*radius,y=Math.sin(b)*radius,z=Math.cos(b)*Math.sin(a)*radius;const scale=1.15+z/radius*.2;x=cx+x*scale;y=cy+y*scale;step?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}
      } else {
        const cx=width/2,cy=height/2;for(let ring=0;ring<22;ring++){const depth=(ring/22+phase*.08)%1,size=20+depth*Math.max(width,height)*.72,sides=3+ring%4,twist=phase+depth*2.2;ctx.beginPath();for(let side=0;side<=sides;side++){const a=side/sides*Math.PI*2+twist,wobble=1+(bins[(ring*11+side*5)%bins.length]/255)*.18,x=cx+Math.cos(a)*size*wobble,y=cy+Math.sin(a)*size*.58*wobble;side?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle=ring%4===0?`rgba(255,105,62,${(1-depth)*.7})`:`rgba(92,241,205,${(1-depth)*.48})`;ctx.lineWidth=1+(1-depth)*1.4;ctx.stroke()}
      }
      ctx.shadowBlur = 0;
      frameRef.current = requestAnimationFrame(draw);
    };
    draw(); return () => cancelAnimationFrame(frameRef.current);
  }, [mode]);

  const onFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const added = Array.from(files).filter(f => f.type.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|flac)$/i.test(f.name)).map(f => ({ id: `${f.name}-${f.lastModified}-${f.size}`, name: f.name.replace(/\.[^.]+$/, ''), artist: 'Локальный файл', url: URL.createObjectURL(f) }));
    if (!added.length) return; const wasEmpty = !tracks.length; setTracks(v => [...v, ...added]); if (wasEmpty) setActive(0);
  };
  const track = tracks[active];
  return <main className="player-shell">
    <audio ref={audioRef} src={track?.url} volume={volume} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={e => setCurrent(e.currentTarget.currentTime)} onLoadedMetadata={e => setDuration(e.currentTarget.duration)} onEnded={() => moveTrack(1)} />
    <input ref={fileRef} className="sr-only" type="file" accept="audio/*,.flac" multiple onChange={e => onFiles(e.target.files)} />
    <section className="visual-stage"><canvas ref={canvasRef} aria-label="Музыкальная визуализация" />
      <div className="stage-top"><div className="brand"><span className="brand-mark"><Waves size={18}/></span><span>AURA</span><small>LOCAL PLAYER</small></div><button className="ghost-button" onClick={() => fileRef.current?.click()}><Plus size={17}/> Добавить музыку</button></div>
      <div className="visual-modes" aria-label="Режим визуализации">{([['cosmos','Космос'],['core','Ядро'],['singularity','Сингулярность'],['waves','Волны'],['particles','Частицы'],['sphere','Сфера'],['tunnel','Туннель']] as [VisualMode,string][]).map(([value,label])=><button key={value} className={mode===value?'active':''} onClick={()=>setMode(value)}>{label}</button>)}</div>
      <div className="now-playing"><span>Сейчас играет</span><h1>{track?.name || 'Выберите свою музыку'}</h1><p>{track?.artist || 'MP3, WAV, M4A, OGG и FLAC'}</p></div>
      <button className="fullscreen" aria-label="Полноэкранный режим" onClick={() => document.documentElement.requestFullscreen?.()}><Expand size={18}/></button>
    </section>
    <section className="control-deck">
      <div className="timeline"><span>{formatTime(current)}</span><input aria-label="Позиция трека" type="range" min="0" max={duration || 0} step=".1" value={current} onChange={e => { const v=Number(e.target.value); if(audioRef.current) audioRef.current.currentTime=v; setCurrent(v); }}/><span>{formatTime(duration)}</span></div>
      <div className="transport-row"><div className="track-mini"><div className="mini-art"><Waves size={22}/></div><div><strong>{track?.name || 'Нет трека'}</strong><small>{track?.artist || 'Добавьте аудиофайлы'}</small></div></div>
        <div className="transport"><button aria-label="С начала" onClick={() => {if(audioRef.current) audioRef.current.currentTime=0}}><RotateCcw size={18}/></button><button aria-label="Предыдущий" onClick={() => moveTrack(-1)}><SkipBack size={22} fill="currentColor"/></button><button className="play" aria-label={playing?'Пауза':'Воспроизвести'} onClick={toggle}>{playing?<Pause size={25} fill="currentColor"/>:<Play size={25} fill="currentColor"/>}</button><button aria-label="Следующий" onClick={() => moveTrack(1)}><SkipForward size={22} fill="currentColor"/></button><button aria-label="Очередь"><ListMusic size={20}/></button></div>
        <div className="volume"><Volume2 size={18}/><input aria-label="Громкость" type="range" min="0" max="1" step=".01" value={volume} onChange={e => {const v=Number(e.target.value);setVolume(v);if(audioRef.current)audioRef.current.volume=v}}/></div>
      </div>
    </section>
    <aside className="playlist"><div className="playlist-head"><div><small>Библиотека</small><h2>Очередь</h2></div><span>{tracks.length}</span></div>{tracks.length?<div className="track-list">{tracks.map((item,index)=><button key={item.id} className={index===active?'active':''} onClick={()=>chooseTrack(index)}><span className="track-number">{index===active&&playing?'◼':String(index+1).padStart(2,'0')}</span><span><strong>{item.name}</strong><small>{item.artist}</small></span></button>)}</div>:<button className="empty-library" onClick={()=>fileRef.current?.click()}><Plus size={28}/><strong>Добавить треки</strong><span>Музыка останется только на этом устройстве</span></button>}</aside>
  </main>;
}

declare global { interface Window { webkitAudioContext: typeof AudioContext } }
