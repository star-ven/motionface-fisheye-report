import {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const out = Easing.bezier(.14,.67,.15,1);
const fonts = '"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",Arial,sans-serif';
type CardSize = {width: number; height: number};
type Lens = {distortion: number; moire: number; vignette: number; skew: number};
type ReportKind = 'study' | 'episode';

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function label(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color: string, weight = 500) {
  ctx.font = `${weight} ${size}px ${fonts}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function marker(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, amount: number) {
  if (amount <= .001) return;
  ctx.fillStyle = '#e5b830';
  ctx.beginPath();
  ctx.moveTo(x, y+2);
  ctx.lineTo(x+w*amount, y);
  ctx.lineTo(x+w*amount, y+h);
  ctx.lineTo(x+1, y+h-2);
  ctx.fill();
}

function drawStudy(ctx: CanvasRenderingContext2D, {width:w, height:h}:CardSize, seconds: number) {
  const u = w/720;
  ctx.save();
  ctx.scale(u, u);
  const h0=h/u;
  ctx.fillStyle='#08090b';
  ctx.fillRect(0,0,720,h0);
  rounded(ctx, -90, -120, 900, 342, 85, '#181a1e');
  rounded(ctx, 311, 12, 97, 94, 26, '#303740');
  for(const [i,height] of [18,36,27].entries())rounded(ctx,334+i*15,62-height,10,height,3,'#bfc9d3');
  label(ctx,'数据档案',301,146,29,'#d1dae3',780);
  label(ctx,'月报节选 · 同比口径',249,262,25,'#929da7');
  rounded(ctx,-18,345,761,304,40,'#2a2d32');
  label(ctx,'经营月报｜2026 年 10 月',47,399,40,'#f4f5f7',700);
  label(ctx,'海外可统计市场零售持续增长',47,465,39,'#f5f5f7',640);
  const reveal=interpolate(seconds,[1.06,1.62],[0,1],{...clamp,easing:out});
  marker(ctx,46,507,245,53,reveal);
  label(ctx,'同比增长',49,535,40,reveal>.55?'#1b170a':'#f5f5f7',800);
  label(ctx,'｜周期与口径见原始披露',232,535,36,'#f5f5f7',570);
  label(ctx,'原始资料 · 固定构图',49,602,30,'#bdc4cc');
  ctx.restore();
}

function drawEpisode(ctx: CanvasRenderingContext2D, {width:w, height:h}:CardSize, seconds: number) {
  const u=w/944;
  ctx.save();
  ctx.scale(u,u);
  const h0=h/u;
  const gradient=ctx.createLinearGradient(20,60,938,h0);
  gradient.addColorStop(0,'#142535');
  gradient.addColorStop(1,'#07121e');
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,944,h0);
  ctx.strokeStyle='#42627a';
  ctx.lineWidth=2;
  ctx.strokeRect(1,1,942,h0-2);
  label(ctx,'2026 年 1–10 月',57,106,42,'#c1d9eb',760);
  label(ctx,'当地销量 · 海外可统计市场',57,173,30,'#90aabd',520);
  const reveal=interpolate(seconds,[3.92,4.52],[0,1],{...clamp,easing:out});
  ctx.save();
  ctx.globalAlpha=reveal;
  marker(ctx,56,247,263,128,reveal);
  label(ctx,'481',65,312,115,'#181b22',850);
  label(ctx,'万辆',338,329,57,'#f4f8fb',740);
  ctx.restore();
  const yoy=interpolate(seconds,[5.43,5.82],[0,1],{...clamp,easing:out});
  ctx.save();ctx.globalAlpha=yoy;
  label(ctx,'同比',649,280,32,'#abd5e9');
  label(ctx,'+71%',647,343,67,'#83dcf1',850);
  ctx.restore();
  ctx.fillStyle='#304d65';ctx.fillRect(55,453,836,2);
  label(ctx,'10 月单月',57,530,36,'#bad1e3',670);
  label(ctx,'53.1 万辆',433,530,45,'#e8f4fa',780);
  label(ctx,'同比 +48%',702,530,31,'#a9c3d6',710);
  ctx.restore();
}

function lensAt(seconds: number, kind:ReportKind): Lens {
  if (kind === 'study') {
    return {distortion: .33, moire: .095, vignette: .73,
      skew: interpolate(seconds,[0,1.26,2.03],[-.089,.109,.062],{...clamp,easing:out})};
  }
  const amount = interpolate(seconds,[0,.24,.90],[1,.76,0],{...clamp,easing:out});
  return {distortion: .28*amount, moire: .085*amount, vignette: .52*amount, skew: -.065*amount};
}

// The sampling surface is entirely generated for the study. The lens never resamples a source disclosure.
function applyLens(ctx: CanvasRenderingContext2D, input: ImageData, lens: Lens, seconds: number) {
  const {width:w,height:h,data:src}=input;
  const output=ctx.createImageData(w,h);
  const dst=output.data;
  const cx=(w-1)/2,cy=(h-1)/2;
  for(let y=0;y<h;y++){
    const q=(y-cy)/cy;
    for(let x=0;x<w;x++){
      const p=(x-cx)/cx;
      const radius=p*p+q*q;
      const stretch=1+lens.distortion*radius;
      const depth=1+lens.skew*p;
      const sx=cx+(p*stretch+q*lens.skew)*cx/depth;
      const sy=cy+(q*stretch-lens.skew*p*.84)*cy/depth;
      const d=(y*w+x)*4;
      dst[d+3]=255;
      if(sx<0||sx>=w-1||sy<0||sy>=h-1){
        dst[d]=5;dst[d+1]=7;dst[d+2]=11;continue;
      }
      const left=Math.floor(sx), top=Math.floor(sy);
      const fx=sx-left,fy=sy-top;
      const a=(top*w+left)*4,b=a+4,c=a+w*4,e=c+4;
      const line=Math.cos(sy*1.82+sx*.016+seconds*2);
      const interference=Math.sin(sy*.39+sx*.27)*Math.cos(sy*.041-sx*.083+seconds*1.4);
      const dim=(1-lens.vignette*Math.min(.95,radius*.50))*(1+lens.moire*(line*.62+interference*.81));
      for(let color=0;color<3;color++){
        const v0=src[a+color]*(1-fx)+src[b+color]*fx;
        const v1=src[c+color]*(1-fx)+src[e+color]*fx;
        dst[d+color]=(v0*(1-fy)+v1*fy)*dim;
      }
    }
  }
  ctx.putImageData(output,0,0);
}

function LensReport({kind, size}: {kind: ReportKind; size: CardSize}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const source=useRef<HTMLCanvasElement | null>(null);
  const frame=useCurrentFrame();
  const {fps}=useVideoConfig();
  const seconds=frame/fps;
  const {width:w,height:h}=size;
  useLayoutEffect(()=>{
    const node=ref.current;
    if(!node)return;
    if(!source.current)source.current=document.createElement('canvas');
    const buffer=source.current;
    if(buffer.width!==w||buffer.height!==h){buffer.width=w;buffer.height=h;}
    const paint=buffer.getContext('2d',{willReadFrequently:true});
    const target=node.getContext('2d');
    if(!paint||!target)throw new Error('Canvas 2D is required for the lens study.');
    if(kind==='study')drawStudy(paint,size,seconds);else drawEpisode(paint,size,seconds);
    const lens=lensAt(seconds,kind);
    if(lens.distortion===0){target.drawImage(buffer,0,0);return;}
    applyLens(target,paint.getImageData(0,0,w,h),lens,seconds);
  },[w,h,seconds,kind,size]);
  return <canvas ref={ref} width={w} height={h} style={{width:'100%',height:'100%',display:'block'}}/>;
}

const studySize = {width:720,height:735};
const episodeSize = {width:944,height:643};
export function FisheyeStudy() {
  return <AbsoluteFill style={{background:'#08090b'}}><LensReport kind="study" size={studySize}/></AbsoluteFill>;
}

export function EpisodeData() {
  return <AbsoluteFill style={{
    background: 'radial-gradient(ellipse at 50% 44%,#17344b,#061524 69%)',
    fontFamily: fonts, color: '#f5f8ff',
  }}>
    <div style={{position:'absolute',top:247,left:0,width:'100%',textAlign:'center',color:'#93d4ee',fontSize:32}}>中国自主品牌 · 海外可统计市场</div>
    <div style={{position:'absolute',top:318,left:0,width:'100%',textAlign:'center',fontSize:70,fontWeight:850}}>前 10 个月卖了多少？</div>
    <div style={{position:'absolute',left:68,top:486,width:944,height:643,borderRadius:25,overflow:'hidden'}}>
      <LensReport kind="episode" size={episodeSize}/>
    </div>
    <div style={{position:'absolute',top:1163,left:0,width:'100%',textAlign:'center',color:'#a6bbd0',fontSize:25}}>来源　乘联分会崔东树 · 第一财经</div>
    <div style={{position:'absolute',top:1456,left:0,width:'100%',textAlign:'center',color:'#8da2b5',fontSize:32,fontWeight:800}}>物界前沿</div>
  </AbsoluteFill>;
}
