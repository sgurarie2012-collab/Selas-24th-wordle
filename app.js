/* Sela's 24th Wordle — local-first edition.
   To enable shared live play across phones, configure Supabase using README.md and schema.sql. */
const BARS = ["Flying Iguana","Angie's","Upstairs Lounge","The Grande","Pete's"];
const DEFAULT_PUZZLES = [
  {bar:BARS[0],answer:"JUICE",clue:"A little something to kick off the night."},
  {bar:BARS[1],answer:"GYASI",clue:"Someone who knows Sela well might know this one."},
  {bar:BARS[2],answer:"PILOT",clue:"A big part of Sela's world."},
  {bar:BARS[3],answer:"TRACK",clue:"A chapter of Sela's college life."},
  {bar:BARS[4],answer:"PARIS",clue:"A place on Sela's travel wish list."}
];
const HOST_PIN = "2424";
const $ = id => document.getElementById(id);
const load = (k,d) => {try{return JSON.parse(localStorage.getItem("sela24_"+k)) ?? d}catch{return d}};
const save = (k,v) => localStorage.setItem("sela24_"+k,JSON.stringify(v));
let teams=load("teams",["Team 1","Team 2","Team 3"].map((name,i)=>({id:"t"+i,name})));
let puzzles=load("puzzles",DEFAULT_PUZZLES);
let unlocked=load("unlocked",1), teamId=null, round=1, guess="", guesses=[], finished=false, keyStates={};
let backend=null;

function show(id){["welcome","game","scores","host"].forEach(x=>$(x).classList.toggle("hidden",x!==id))}
function route(){ $("route").innerHTML=BARS.map((b,i)=>`<div class="route-item"><span>${i+1}. ${b}</span><small>${i+1<=unlocked?"UNLOCKED":"LOCKED"}</small></div>`).join("");}
function refreshTeams(){}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function puzzle(){return puzzles[round-1]||DEFAULT_PUZZLES[round-1]}
function progress(){return load("progress",{});}
function saveProgress(p){save("progress",p)}
function teamProgress(){return progress()[teamId]||{}}
function begin(){
  const name=$("teamName").value.trim().replace(/\\s+/g," ");
  if(!name){$("connectionNote").textContent="Enter a team name to get started.";return;}
  if(name.length>24){$("connectionNote").textContent="Team names can be up to 24 characters.";return;}
  let team=teams.find(t=>t.name.toLowerCase()===name.toLowerCase());
  if(!team){
    if(teams.length>=8){$("connectionNote").textContent="The game is set for up to 8 teams. Ask the host for help.";return;}
    team={id:"t"+Date.now(),name};
    teams.push(team);save("teams",teams);
  }
  teamId=team.id;
  $("connectionNote").textContent="";
  round=1;
  while(round<unlocked && teamProgress()[round]?.done)round++;
  if(round>unlocked)round=unlocked;
  openRound(round);
}
function openRound(n){round=n;guess="";guesses=[];finished=false;keyStates={};const saved=teamProgress()[round];if(saved?.done){guesses=saved.guesses||[];finished=true;}$("activeTeam").textContent=teams.find(t=>t.id===teamId)?.name||"Team";$("roundLabel").textContent=`STOP ${round} OF 5`;$("barName").textContent=puzzle().bar;$("puzzleClue").textContent=puzzle().clue||"Solve the birthday puzzle.";show("game");render();}
function render(){const answer=puzzle().answer.toUpperCase().replace(/[^A-Z]/g,"");const max=6;const rows=[];for(let r=0;r<max;r++){const val=guesses[r]|| (r===guesses.length?guess:"");let tiles="";for(let c=0;c<answer.length;c++){const ch=val[c]||"";let cls=ch?"filled":"";if(guesses[r]){const status=grade(guesses[r],answer)[c];cls=status;}tiles+=`<div class="tile ${cls}">${esc(ch)}</div>`;}rows.push(`<div class="tile-row" style="grid-template-columns:repeat(${answer.length},1fr)">${tiles}</div>`);} $("board").style.maxWidth=Math.min(340,answer.length*48+(answer.length-1)*5)+"px";$("board").innerHTML=rows.join("");renderKeyboard();$("nextBtn").classList.toggle("hidden",!finished||round>=5||round>=unlocked);$("gameMessage").textContent=finished?(guesses[guesses.length-1]===answer?"Nailed it!":"The answer was "+answer+"."):`${guesses.length} of 6 guesses used • ${Math.max(0,6-guesses.length)} penalties possible`;}
function grade(g,a){let out=Array(a.length).fill("absent"),left={};for(let i=0;i<a.length;i++){if(g[i]===a[i])out[i]="correct";else left[a[i]]=(left[a[i]]||0)+1;}for(let i=0;i<a.length;i++){if(out[i]!=="correct"&&left[g[i]]>0){out[i]="present";left[g[i]]--;}}return out;}
function renderKeyboard(){const rows=["QWERTYUIOP","ASDFGHJKL","ZXCVBNM"];$("keyboard").innerHTML=rows.map((row,ri)=>`<div class="key-row">${ri===2?'<button class="key wide" data-key="ENTER">ENTER</button>':""}${[...row].map(k=>`<button class="key ${keyStates[k]||""}" data-key="${k}">${k}</button>`).join("")}${ri===2?'<button class="key wide" data-key="BACK">⌫</button>':""}</div>`).join("");}
function key(k){if(finished)return;const a=puzzle().answer.toUpperCase().replace(/[^A-Z]/g,"");if(k==="BACK"){guess=guess.slice(0,-1);}else if(k==="ENTER"){if(guess.length!==a.length){$("gameMessage").textContent=`Enter ${a.length} letters.`;return;}submitGuess();return;}else if(/^[A-Z]$/.test(k)&&guess.length<a.length){guess+=k;}render();}
function submitGuess(){const a=puzzle().answer.toUpperCase().replace(/[^A-Z]/g,"");const g=guess.toUpperCase();guesses.push(g);grade(g,a).forEach((s,i)=>{const k=g[i];if(!keyStates[k]||({absent:0,present:1,correct:2}[s]>{absent:0,present:1,correct:2}[keyStates[k]]))keyStates[k]=s;});guess="";if(g===a||guesses.length>=6){finished=true;const p=progress();p[teamId]=p[teamId]||{};p[teamId][round]={done:true,guesses:[...guesses],solved:g===a,penalties:g===a?guesses.length-1:6};saveProgress(p);const scores=load("scores",{});scores[teamId]=(scores[teamId]||0)+(g===a?Math.max(0,100-(guesses.length-1)*10):0);save("scores",scores);const penalties=load("penalties",{});penalties[teamId]=(penalties[teamId]||0)+(g===a?guesses.length-1:6);save("penalties",penalties);}render();}
$("keyboard").addEventListener("click",e=>{const b=e.target.closest("[data-key]");if(b)key(b.dataset.key);});
document.addEventListener("keydown",e=>{if($("game").classList.contains("hidden"))return;if(e.key==="Enter")key("ENTER");else if(e.key==="Backspace")key("BACK");else if(/^[a-z]$/i.test(e.key))key(e.key.toUpperCase());});
$("startBtn").onclick=begin;$("backBtn").onclick=()=>show("welcome");$("nextBtn").onclick=()=>{if(round<unlocked)openRound(round+1);else{$("gameMessage").textContent="The next stop has not been unlocked by the host yet.";}};$("scoresBtn").onclick=showScores;$("hostBtn").onclick=()=>{show("host");$("hostGate").classList.remove("hidden");$("hostTools").classList.add("hidden");};
document.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>{route();show("welcome");});
function showScores(){const scores=load("scores",{}),pen=load("penalties",{});$("scoreRows").innerHTML=teams.map(t=>({...t,score:scores[t.id]||0,pen:pen[t.id]||0})).sort((a,b)=>b.score-a.score).map((t,i)=>`<div class="score-row"><strong>${i+1}. ${esc(t.name)}</strong><span>${t.score} pts • ${t.pen} penalties</span></div>`).join("");show("scores");}
$("unlockHost").onclick=()=>{if($("hostPin").value!==HOST_PIN){$("hostPin").value="";$("hostPin").placeholder="Incorrect PIN — try again";return;}$("hostGate").classList.add("hidden");$("hostTools").classList.remove("hidden");renderHost();};
function renderHost(){$("teamAdmin").innerHTML=teams.map(t=>`<div class="team-admin-row">${esc(t.name)}<button data-remove="${t.id}">REMOVE</button></div>`).join("");$("unlockRound").value=String(unlocked);$("puzzleEditors").innerHTML=puzzles.map((p,i)=>`<div class="puzzle-editor"><strong>STOP ${i+1} — ${BARS[i]}</strong><input data-clue="${i}" value="${esc(p.clue||"")}" placeholder="Clue"><input class="answer" data-answer="${i}" value="${esc(p.answer||"")}" placeholder="Answer (letters only)"></div>`).join("");}
$("teamAdmin").onclick=e=>{const id=e.target.dataset.remove;if(!id)return;teams=teams.filter(t=>t.id!==id);save("teams",teams);refreshTeams();renderHost();};
$("addTeam").onclick=()=>{const name=$("newTeam").value.trim();if(!name)return;if(teams.length>=8){alert("You can have up to 8 teams.");return;}teams.push({id:"t"+Date.now(),name});$("newTeam").value="";save("teams",teams);refreshTeams();renderHost();};
$("saveUnlock").onclick=()=>{unlocked=Number($("unlockRound").value);save("unlocked",unlocked);route();alert("Stop "+unlocked+" is now unlocked.");};
$("savePuzzles").onclick=()=>{const next=puzzles.map((p,i)=>({bar:BARS[i],clue:document.querySelector(`[data-clue="${i}"]`).value.trim(),answer:document.querySelector(`[data-answer="${i}"]`).value.toUpperCase().replace(/[^A-Z]/g,"")}));if(next.some(p=>p.answer.length<2)){alert("Each answer must have at least 2 letters.");return;}puzzles=next;save("puzzles",puzzles);alert("All five puzzles saved.");};
$("resetGame").onclick=()=>{if(!confirm("Reset all teams' scores and progress on this device?"))return;["progress","scores","penalties"].forEach(k=>localStorage.removeItem("sela24_"+k));alert("Scores and progress reset on this device.");};
function init(){route();refreshTeams();$("connectionNote").textContent="Each team uses one phone and enters its own team name. For shared live play across multiple phones, connect the Supabase project using the setup guide included with the files.";}
init();
