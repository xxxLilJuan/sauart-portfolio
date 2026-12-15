// Run from the repository root with FFmpeg.
import {execFileSync} from "node:child_process";
import {mkdirSync,writeFileSync,mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
process.chdir("assets/projects/livestream-graphics");
mkdirSync("hd",{recursive:true});
const run=(...args)=>execFileSync(process.env.FFMPEG || "ffmpeg",["-hide_banner","-loglevel","error","-y",...args],{stdio:"inherit"});
const encode=["-an","-c:v","libx264","-crf","15","-preset","fast","-pix_fmt","yuv420p","-movflags","+faststart"];
const grid="nullsrc=s=1920x1080:r=25,geq=lum='82+10*mod(floor(X/32)+floor(Y/32),2)':cb=128:cr=128,trim=end_frame=1,loop=loop=-1:size=1,setpts=N/25/TB";
const scale="scale=1920:1080:flags=lanczos";
// The export stops at frame 62 with the lower bar still moving.
// Extend the original flat fill over the soft ends, then hold both edges.
const barX="if(between(Y,36,77)*between(X,288,295),280,if(between(Y,84,103)*between(X,264,min(295,264+16*(N-62))),252,X))";
const nameFinish="crop=320:130:460:8,tpad=stop_mode=clone:stop=3,format=yuv444p,"+
  "geq=lum='lum("+barX+",Y)':cb='cb("+barX+",Y)':cr='cr("+barX+",Y)':enable='gte(n,63)'";
const sources={
 "starting-soon":[5,scale],
 "pip-1":[7,scale],
 "pip-2":[7,scale],
 "name-card-nothing":[6,nameFinish],
 "titlecard":[6,"trim=end_frame=41,crop=340:140:470:66"],
 "subcount":[6,"crop=180:168:540:0"],
 "pip-camera":[7,"format=rgba"],
 "stinger":[2,"null"],
 "ending-soon":[5,scale]
};
// The source MP4 has black baked in. Estimate coverage against the
// fully covered frame at each pixel, preserving the original blurred ends.
const temp=mkdtempSync(join(tmpdir(),"sauart-"));
process.on("exit",()=>rmSync(temp,{recursive:true,force:true}));
const wipe=join(temp,"wipe.rgba");
const pixels=execFileSync(process.env.FFMPEG || "ffmpeg",["-loglevel","error","-i","stinger.mp4","-f","rawvideo","-pix_fmt","rgba","pipe:1"],{maxBuffer:220*1024*1024});
const stride=1280*720*4;
for(let frame=0;frame<50;frame++){
 if(frame>=11 && frame<=38) continue;
 for(let j=0;j<stride;j+=4){
   const i=frame*stride+j, ref=24*stride+j;
   const light=pixels[i]+pixels[i+1]+pixels[i+2];
   const solid=pixels[ref]+pixels[ref+1]+pixels[ref+2];
   const coverage=light<15?0:Math.min(1,light/Math.max(1,solid));
   pixels[i+3]=Math.round(coverage*255);
   if(coverage<1) for(let c=0;c<3;c++) pixels[i+c]=pixels[ref+c];
 }
}
writeFileSync(wipe,pixels);
const poster=(key,t)=>run("-ss",String(t),"-i",key==="stinger"?"stinger.mp4":"hd/"+key+".mp4","-frames:v","1","-quality","96","hd/"+key+".webp");
// Estimate edge alpha before scaling. Undo the black matte once, then
// hold the last clean frame instead of freezing a moving edge.
const cardFinish=",format=rgba,colorkey=black:0.025:0.16,unpremultiply=inplace=1:planes=7,scale=iw*3:ih*3:flags=lanczos,tpad=stop_mode=clone:stop_duration=6";
for(const [key,[sec,filter]] of Object.entries(sources)){
 if(process.env.ONLY && !process.env.ONLY.split(",").includes(key)) continue;
 if(key==="stinger"){poster(key,.4);continue;}
 const camera=key==="pip-camera", pip=/^pip-\d/.test(key);
 const graph=[];
 let out="[0:v]"+filter;
 if(pip){
   // Match the inside edges of the original rails on the even 4:2:0 grid.
   const windows=key==="pip-1"?[[194,1532]]:[[194,764],[962,764]];
   for(const [x,w] of windows){
     graph.push(out+"[p"+x+"]",grid+",format=yuv420p,crop="+w+":860:0:0[g"+x+"]");
     out="[p"+x+"][g"+x+"]overlay=x="+x+":y=78";
   }
 }else if(camera){
   graph.push(grid+"[bg]");out="[bg][0:v]overlay";
 }else if(!key.endsWith("soon")){
   graph.push(out+cardFinish+"[card]",grid+"[bg]");
   out="[bg][card]overlay=(W-w)/2:(H-h)/2";
 }
 graph.push(out+"[out]");
 run("-i",key+(camera?".webp":".mp4"),"-filter_complex",graph.join(";"),"-map","[out]","-t",String(sec),...encode,"hd/"+key+".mp4");
 poster(key,key.endsWith("soon")?0:4);
}

// Render a single continuous programme.
const tracks=["starting-soon","pip-1","pip-2","pip-camera","ending-soon"];
const args=[...tracks.map(k=>"hd/"+k+".mp4"),"name-card-nothing.mp4","subcount.mp4","titlecard.mp4"].flatMap(file=>["-i",file]);
args.push("-f","rawvideo","-pixel_format","rgba","-video_size","1280x720","-framerate","25","-i",wipe);
const mix=["[0:v][1:v][2:v][3:v][4:v]concat=n=5:v=1:a=0[base]"];
let prev="base";
for(const [i,key,x,y,start] of [[5,"name-card-nothing",218,704,5],[6,"subcount",1410,112,12],[7,"titlecard",1290,90,19]]){
 const card=sources[key][1]+cardFinish;
 if(i!==6) run("-i",key+".mp4","-vf",card+",trim=start=4","-frames:v","1","hd/"+key+".png");
 // Wait until the outgoing stinger has fully cleared the card.
 const enter=start+1.24;
 mix.push("["+i+":v]"+card+",scale=iw/2:ih/2:flags=lanczos,setpts=PTS+"+enter+"/TB[c"+i+"]",
 "["+prev+"][c"+i+"]overlay="+x+":"+y+":enable='between(t,"+enter+","+(start+7)+")'[v"+i+"]");
 prev="v"+i;
}
mix.push("[8:v]"+scale+",split=4[a][b][c][d]");
for(const [i,t] of [4,11,18,25].entries()){
 mix.push("["+"abcd"[i]+"]setpts=PTS+"+t+"/TB[w"+i+"]","["+prev+"][w"+i+"]overlay=eof_action=pass[m"+i+"]");
 prev="m"+i;
}
run(...args,"-filter_complex",mix.join(";"),"-map","["+prev+"]",...encode,"hd/program.mp4");
poster("program",0);

