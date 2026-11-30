const promptInput=document.querySelector("#prompt");
const charCount=document.querySelector("#char-count");
const generateButton=document.querySelector("#generate");
const errorMessage=document.querySelector("#error-message");
const stageHint=document.querySelector("#stage-hint");
const sceneSvg=document.querySelector("#scene");
const playButton=document.querySelector("#play");
const replayButton=document.querySelector("#replay");
const progressBar=document.querySelector("#progress");
const playState=document.querySelector("#play-state");
const durationLabel=document.querySelector("#duration");
const previewTag=document.querySelector("#preview-tag");
const sceneDescription=document.querySelector("#scene-description");
let animationFrame=null,startTime=0,elapsed=0,duration=6,playing=false,sceneData=null;

promptInput.addEventListener("input",()=>charCount.textContent=promptInput.value.length+" / 1200");
document.querySelector("#clear-prompt").addEventListener("click",()=>{promptInput.value="";promptInput.dispatchEvent(new Event("input"));promptInput.focus()});
document.querySelectorAll(".example-chip").forEach(button=>button.addEventListener("click",()=>{promptInput.value=button.dataset.prompt;promptInput.dispatchEvent(new Event("input"))}));

function safeText(value,fallback=""){return typeof value==="string"?value:fallback}
function clamp(value,min,max){return Math.max(min,Math.min(max,Number(value)||0))}
function escapeXml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]))}
function objectMarkup(object,index){
  const x=clamp(object.x,30,770),y=clamp(object.y,35,415),size=clamp(object.size||60,12,180);
  const color=/^#[0-9a-fA-F]{6}$/.test(object.color||"")?object.color:"#f2a65a";
  const type=["circle","person","tree","house","star","car","butterfly","cloud","sun","flower","box"].includes(object.type)?object.type:"circle";
  let shape="";
  if(type==="person") shape=`<circle cx="0" cy="-${size*.48}" r="${size*.19}" fill="#f4c8a0"/><path d="M0 ${-size*.25} L0 ${size*.23} M0 ${-size*.08} L-${size*.27} ${size*.12} M0 ${-size*.08} L${size*.27} ${size*.12} M0 ${size*.23} L-${size*.2} ${size*.5} M0 ${size*.23} L${size*.2} ${size*.5}" stroke="${color}" stroke-width="${size*.12}" stroke-linecap="round" fill="none"/>`;
  else if(type==="tree") shape=`<path d="M0 0 L0 ${size*.55}" stroke="#80543b" stroke-width="${size*.18}"/><circle cx="0" cy="-${size*.15}" r="${size*.42}" fill="${color}"/>`;
  else if(type==="house") shape=`<path d="M-${size*.5} 0 L0 -${size*.5} L${size*.5} 0 V${size*.48} H-${size*.5}Z" fill="${color}"/><rect x="-${size*.12}" y="${size*.18}" width="${size*.24}" height="${size*.3}" fill="#594a46"/>`;
  else if(type==="star") shape=`<path d="M0 -${size*.55} L${size*.14} -${size*.16} L${size*.55} -${size*.16} L${size*.22} ${size*.1} L${size*.34} ${size*.5} L0 ${size*.27} L-${size*.34} ${size*.5} L-${size*.22} ${size*.1} L-${size*.55} -${size*.16} L-${size*.14} -${size*.16}Z" fill="${color}"/>`;
  else if(type==="car") shape=`<rect x="-${size*.55}" y="-${size*.18}" width="${size*1.1}" height="${size*.38}" rx="${size*.12}" fill="${color}"/><path d="M-${size*.3} -${size*.18} L-${size*.12} -${size*.42} H${size*.25} L${size*.42} -${size*.18}" fill="${color}"/><circle cx="-${size*.3}" cy="${size*.22}" r="${size*.12}" fill="#27303b"/><circle cx="${size*.3}" cy="${size*.22}" r="${size*.12}" fill="#27303b"/>`;
  else if(type==="butterfly") shape=`<ellipse cx="-${size*.2}" cy="0" rx="${size*.22}" ry="${size*.3}" fill="${color}"/><ellipse cx="${size*.2}" cy="0" rx="${size*.22}" ry="${size*.3}" fill="${color}"/><path d="M0 -${size*.25} V${size*.25}" stroke="#34313b" stroke-width="3"/>`;
  else if(type==="cloud") shape=`<path d="M-${size*.5} ${size*.15} Q-${size*.62} -${size*.1} -${size*.25} -${size*.16} Q-${size*.12} -${size*.55} ${size*.12} -${size*.32} Q${size*.48} -${size*.42} ${size*.48} 0 Q${size*.65} ${size*.2} ${size*.35} ${size*.2} H-${size*.3}Z" fill="${color}"/>`;
  else if(type==="sun") shape=`<circle r="${size*.36}" fill="${color}"/><circle r="${size*.52}" fill="none" stroke="${color}" stroke-width="4" stroke-dasharray="3 12"/>`;
  else if(type==="flower") shape=`<path d="M0 0 V${size*.55}" stroke="#477e4d" stroke-width="5"/><circle cx="0" cy="0" r="${size*.13}" fill="#f5cf58"/>${[0,1,2,3,4].map(i=>`<circle cx="${Math.cos(i*1.256)*size*.2}" cy="${Math.sin(i*1.256)*size*.2}" r="${size*.14}" fill="${color}"/>`).join("")}`;
  else if(type==="box") shape=`<rect x="-${size*.4}" y="-${size*.4}" width="${size*.8}" height="${size*.8}" rx="5" fill="${color}"/>`;
  else shape=`<circle r="${size*.38}" fill="${color}"/>`;
  return `<g id="obj-${index}" transform="translate(${x} ${y})">${shape}</g>`;
}
function renderScene(data){
  const bg=/^#[0-9a-fA-F]{6}$/.test(data.background||"")?data.background:"#dce9dc";
  const objects=Array.isArray(data.objects)?data.objects.slice(0,14):[];
  sceneSvg.innerHTML=`<rect width="800" height="450" fill="${bg}"/><path d="M0 350 Q180 315 360 355 T800 345 V450 H0Z" fill="${data.groundColor&&/^#[0-9a-fA-F]{6}$/.test(data.groundColor)?data.groundColor:"#9fbd91"}"/>${objects.map(objectMarkup).join("")}`;
  sceneSvg.hidden=false;stageHint.hidden=true;
  duration=clamp(data.duration||6,3,15);durationLabel.textContent="0:"+String(Math.round(duration)).padStart(2,"0");
  sceneDescription.textContent=safeText(data.description,"A new scene, ready to play.");
  sceneData={...data,objects};elapsed=0;updateProgress();
  playButton.disabled=false;replayButton.disabled=false;previewTag.textContent="SCENE GENERATED";playState.textContent="Ready to play";
  animateTo(0);
}
function animateTo(time){
  if(!sceneData)return;
  sceneData.objects.forEach((object,index)=>{
    const node=document.querySelector("#obj-"+index);if(!node)return;
    const motion=object.motion||"float";
    const phase=(time/duration)*Math.PI*2+(index*.9);
    const baseX=clamp(object.x,30,770),baseY=clamp(object.y,35,415);
    let dx=0,dy=0,rotation=0;
    if(motion==="left-to-right")dx=Math.sin(time/duration*Math.PI*2)*95;
    else if(motion==="right-to-left")dx=-Math.sin(time/duration*Math.PI*2)*95;
    else if(motion==="walk"){dx=Math.sin(phase)*55;dy=Math.abs(Math.sin(phase*2))*-5;rotation=Math.sin(phase*2)*5}
    else if(motion==="bounce")dy=-Math.abs(Math.sin(phase))*32;
    else if(motion==="spin")rotation=time/duration*360;
    else if(motion==="float"){dy=Math.sin(phase)*12;dx=Math.cos(phase)*7}
    else if(motion==="pulse"){const scale=1+Math.sin(phase)*.12;node.setAttribute("transform",`translate(${baseX} ${baseY}) rotate(0) scale(${scale})`);return}
    node.setAttribute("transform",`translate(${baseX+dx} ${baseY+dy}) rotate(${rotation})`);
  });
}
function updateProgress(){progressBar.style.width=(elapsed/duration*100)+"%"}
function stop(){playing=false;if(animationFrame)cancelAnimationFrame(animationFrame);animationFrame=null;playButton.textContent="▶";playButton.setAttribute("aria-label","Play animation")}
function tick(now){
  if(!playing)return;
  elapsed=Math.min((now-startTime)/1000,duration);animateTo(elapsed);updateProgress();
  if(elapsed>=duration){stop();playState.textContent="Animation complete";return}
  animationFrame=requestAnimationFrame(tick);
}
function play(){if(!sceneData)return;if(elapsed>=duration)elapsed=0;playing=true;startTime=performance.now()-elapsed*1000;playButton.textContent="Ⅱ";playButton.setAttribute("aria-label","Pause animation");playState.textContent="Playing";animationFrame=requestAnimationFrame(tick)}
playButton.addEventListener("click",()=>playing?stop():(play(),null));
playButton.addEventListener("click",()=>{if(!playing&&elapsed<duration)playState.textContent="Paused"});
replayButton.addEventListener("click",()=>{stop();elapsed=0;animateTo(0);updateProgress();playState.textContent="Playing";play()});

generateButton.addEventListener("click",async()=>{
  const prompt=promptInput.value.trim();
  errorMessage.hidden=true;errorMessage.textContent="";
  if(!prompt){errorMessage.textContent="Write a short animation idea first.";errorMessage.hidden=false;promptInput.focus();return}
  generateButton.disabled=true;generateButton.innerHTML="<span>✦</span> Creating your scene...";previewTag.textContent="DREAMING UP A SCENE";
  try{
    const response=await fetch("/api/generate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt})});
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||"Couldn't generate the animation. Try again.");
    if(!result.scene||!Array.isArray(result.scene.objects))throw new Error("The AI returned an incomplete scene. Try a simpler prompt.");
    renderScene(result.scene);
  }catch(error){
    errorMessage.textContent=error.message||"Something went wrong. Please try again.";errorMessage.hidden=false;previewTag.textContent="GENERATION FAILED";
  }finally{generateButton.disabled=false;generateButton.innerHTML="<span>✦</span> Generate animation <span class=\"button-arrow\">↗</span>"}
});
