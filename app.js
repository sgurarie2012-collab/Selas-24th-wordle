/* Sela's 24th Wordle — shared Supabase edition. */
const SUPABASE_URL = "https://vyftpsyiqmyiiouuxecq.supabase.co";
const SUPABASE_KEY = "sb_publishable_MI9f3gsch-W8kWVvzQfBIw_0AlNvzGh";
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
let teams=[], puzzles=DEFAULT_PUZZLES.map(p=>({...p})), unlocked=1, results=[];
let teamId=null, round=1, guess="", guesses=[], finished=false, keyStates={};
let backendReady=false, syncBusy=false;

async function db(path, options={}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers:{apikey:SUPABASE_KEY,"Content-Type":"application/json",...(options.headers||{})}
  });
  const body = await response.text();
  if(!response.ok) throw new Error(body || `Supabase error ${response.status}`);
  return body ? JSON.parse(body) : null;
}
const q = value => encodeURIComponent(value);
const rowsForTeam = id => results.filter(r=>r.team_id===id);
const resultFor = (id,n) => results.find(r=>r.team_id===id && Number(r.round)===n);
function show(id){["welcome","game","scores","host"].forEach(x=>$(x).classList.toggle("hidden",x!==id));}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function puzzle(){return puzzles[round-1]||DEFAULT_PUZZLES[round-1];}
function route(){ $("route").innerHTML=BARS.map((b,i)=>`<div class="route-item"><span>${i+1}. ${b}</span><small>${i+1<=unlocked?"UNLOCKED":"LOCKED"}</small></div>`).join(""); }
function teamProgress(){return resultFor(teamId,round);}
function getTeam(id){return teams.find(t=>t.id===id);}
function scoreFor(id){return rowsForTeam(id).reduce((sum,r)=>sum+(r.solved?Math.max(0,100-(Number(r.guesses_used)-1)*10):0),0);}
function penaltiesFor(id){return rowsForTeam(id).reduce((sum,r)=>sum+Number(r.penalties||0),0);}
async function refreshAll(){
  const [t,p,s,r]=await Promise.all([
    db("teams?select=id,name&order=created_at.asc"),
    db("puzzles?select=round,bar,answer,clue&order=round.asc"),
    db("game_settings?select=unlocked_round&id=eq.1"),
    db("results?select=id,team_id,round,solved,guesses_used,penalties,guesses")
  ]);
  teams=t||[];
  if(p&&p.length===5) puzzles=p.map(x=>({bar:x.bar,answer:x.answer,clue:x.clue||""}));
  unlocked=s?.[0]?.unlocked_round||1;
  results=r||[];
  backendReady=true;
  route();
}
async function ensurePuzzles(){
  const existing=await db("puzzles?select=round");
  if(!existing || existing.length===0){
    await db("puzzles",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify(DEFAULT_PUZZLES.map((p,i)=>({round:i+1,...p})))});
  }
}
function showConnection(message){$("connectionNote").textContent=message;}
async function begin(){
  const name=$("teamName").value.trim().replace(/\s+/g," ");
  if(!name){showConnection("Enter a team name to get started.");return;}
  if(name.length>24){showConnection("Team names can be up to 24 characters.");return;}
  try{
    showConnection("Connecting to the shared game…");
    let found=teams.find(t=>t.name.toLowerCase()===name.toLowerCase());
    if(!found){
      if(teams.length>=8){showConnection("The game is set for up to 8 teams. Ask the host for help.");return;}
      const created=await db("teams",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({name})});
      found=created[0];
    }
    teamId=found.id;
    await refreshAll();
    showConnection("");
    round=1;
    while(round<unlocked && resultFor(teamId,round)?.solved!==true && !resultFor(teamId,round)) round++;
    if(round>unlocked)round=unlocked;
    openRound(round);
  }catch(e){showConnection("Couldn't connect to the shared game. Check your internet and try again.");console.error(e);}
}
function openRound(n){round=n;guess="";guesses=[];finished=false;keyStates={};const saved=teamProgress();if(saved){guesses=Array.isArray(saved.guesses)?saved.guesses:[];finished=true;}
  $("activeTeam").textContent=getTeam(teamId)?.name||"Team";$("roundLabel").textContent=`STOP ${round} OF 5`;$("barName").textContent=puzzle().bar;$("puzzleClue").textContent=puzzle().clue||"Solve the birthday puzzle.";show("game");render();}
function render(){const answer=puzzle().answer.toUpperCase().replace(/[^A-Z]/g,"");const rows=[];for(let r=0;r<6;r++){const val=guesses[r]||(r===guesses.length?guess:"");let tiles="";for(let c=0;c<answer.length;c++){const ch=val[c]||"";let cls=ch?"filled":"";if(guesses[r])cls=grade(guesses[r],answer)[c];tiles+=`<div class="tile ${cls}">${esc(ch)}</div>`;}rows.push(`<div class="tile-row" style="grid-template-columns:repeat(${answer.length},1fr)">${tiles}</div>`);}$("board").style.maxWidth=Math.min(340,answer.length*48+(answer.length-1)*5)+"px";$("board").innerHTML=rows.join("");renderKeyboard();$("nextBtn").classList.toggle("hidden",!finished||round>=5||round>=unlocked);$("gameMessage").textContent=finished?(resultFor(teamId,round)?.solved?"Nailed it!":"The answer was "+answer+"."):`${guesses.length} of 6 guesses used • ${Math.max(0,6-guesses.length)} penalties possible`;}
function grade(g,a){let out=Array(a.length).fill("absent"),left={};for(let i=0;i<a.length;i++){if(g[i]===a[i])out[i]="correct";else left[a[i]]=(left[a[i]]||0)+1;}for(let i=0;i<a.length;i++){if(out[i]!=="correct"&&left[g[i]]>0){out[i]="present";left[g[i]]--;}}return out;}
function renderKeyboard(){const rows=["QWERTYUIOP","ASDFGHJKL","ZXCVBNM"];$("keyboard").innerHTML=rows.map((row,ri)=>`<div class="key-row">${ri===2?'<button class="key wide" data-key="ENTER">ENTER</button>':""}${[...row].map(k=>`<button class="key ${keyStates[k]||""}" data-key="${k}">${k}</button>`).join("")}${ri===2?'<button class="key wide" data-key="BACK">⌫</button>':""}</div>`).join("");}
function key(k){if(finished)return;const a=puzzle().answer.toUpperCase().replace(/[^A-Z]/g,"");if(k==="BACK")guess=guess.slice(0,-1);else if(k==="ENTER"){if(guess.length!==a.length){$("gameMessage").textContent=`Enter ${a.length} letters.`;return;}submitGuess();return;}else if(/^[A-Z]$/.test(k)&&guess.length<a.length)guess+=k;render();}
async function submitGuess(){const a=puzzle().answer.toUpperCase().replace(/[^A-Z]/g,"");const g=guess.toUpperCase();guesses.push(g);grade(g,a).forEach((s,i)=>{const k=g[i];if(!keyStates[k]||({absent:0,present:1,correct:2}[s]>{absent:0,present:1,correct:2}[keyStates[k]]))keyStates[k]=s;});guess="";if(g===a||guesses.length>=6){finished=true;const solved=g===a;const payload={team_id:teamId,round,solved,guesses_used:guesses.length,penalties:solved?guesses.length-1:6,guesses};try{await db("results?on_conflict=team_id,round",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=representation"},body:JSON.stringify(payload)});await refreshAll();}catch(e){finished=false;guesses.pop();alert("Your result could not be saved. Check your connection and try submitting again.");console.error(e);}}render();}
$("keyboard").addEventListener("click",e=>{const b=e.target.closest("[data-key]");if(b)key(b.dataset.key);});
document.addEventListener("keydown",e=>{if($("game").classList.contains("hidden"))return;if(e.key==="Enter")key("ENTER");else if(e.key==="Backspace")key("BACK");else if(/^[a-z]$/i.test(e.key))key(e.key.toUpperCase());});
$("startBtn").onclick=begin;$("backBtn").onclick=()=>{route();show("welcome");};$("nextBtn").onclick=async()=>{try{await refreshAll();if(round<unlocked)openRound(round+1);else $("gameMessage").textContent="The next stop has not been unlocked by the host yet.";}catch(e){alert("Couldn't refresh the game. Check your connection.");}};$("scoresBtn").onclick=showScores;$("hostBtn").onclick=()=>{show("host");$("hostGate").classList.remove("hidden");$("hostTools").classList.add("hidden");};
document.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>{route();show("welcome");});
async function showScores(){try{await refreshAll();$("scoreRows").innerHTML=teams.map(t=>({...t,score:scoreFor(t.id),pen:penaltiesFor(t.id)})).sort((a,b)=>b.score-a.score||a.pen-b.pen).map((t,i)=>`<div class="score-row"><strong>${i+1}. ${esc(t.name)}</strong><span>${t.score} pts • ${t.pen} penalties</span></div>`).join("");show("scores");}catch(e){alert("Couldn't load the shared leaderboard. Check your connection.");}}
$("unlockHost").onclick=async()=>{if($("hostPin").value!==HOST_PIN){$("hostPin").value="";$("hostPin").placeholder="Incorrect PIN — try again";return;}try{await refreshAll();$("hostGate").classList.add("hidden");$("hostTools").classList.remove("hidden");renderHost();}catch(e){alert("Couldn't connect to the shared game.");}};
function renderHost(){$("teamAdmin").innerHTML=teams.map(t=>`<div class="team-admin-row">${esc(t.name)}<button data-remove="${t.id}">REMOVE</button></div>`).join("");$("unlockControls").innerHTML=BARS.map((bar,i)=>{const stop=i+1;const current=stop===unlocked;return `<button type="button" class="unlock-choice ${current?"is-current":""}" data-unlock="${stop}" ${current?"disabled":""}><span class="unlock-stop">STOP ${stop}</span><strong>${bar}</strong><span class="unlock-status">${current?"CURRENTLY UNLOCKED":stop<unlocked?"REOPEN THIS STOP":"UNLOCK THIS STOP"}</span></button>`;}).join("");$("puzzleEditors").innerHTML=puzzles.map((p,i)=>`<div class="puzzle-editor"><strong>STOP ${i+1} — ${BARS[i]}</strong><input data-clue="${i}" value="${esc(p.clue||"")}" placeholder="Clue"><input class="answer" data-answer="${i}" value="${esc(p.answer||"")}" placeholder="Answer (letters only)"></div>`).join("");}
$("teamAdmin").onclick=async e=>{const id=e.target.dataset.remove;if(!id)return;if(!confirm("Remove this team and its saved results?"))return;try{await db(`teams?id=eq.${q(id)}`,{method:"DELETE"});await refreshAll();renderHost();}catch(err){alert("Couldn't remove team.");}};
$("addTeam").onclick=async()=>{const name=$("newTeam").value.trim();if(!name)return;if(teams.length>=8){alert("You can have up to 8 teams.");return;}try{await db("teams",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({name})});$("newTeam").value="";await refreshAll();renderHost();}catch(e){alert("That team may already exist, or the connection failed.");}};
$("unlockControls").onclick=async e=>{const button=e.target.closest("[data-unlock]");if(!button)return;const value=Number(button.dataset.unlock);if(!Number.isInteger(value)||value<1||value>BARS.length)return;button.disabled=true;try{await db("game_settings?id=eq.1",{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({unlocked_round:value})});await refreshAll();renderHost();alert(BARS[value-1]+" is now unlocked for every team!");}catch(e){button.disabled=false;alert("Couldn't unlock that stop. Please check the connection and try again.");console.error(e);}};
$("savePuzzles").onclick=async()=>{const next=puzzles.map((p,i)=>({round:i+1,bar:BARS[i],clue:document.querySelector(`[data-clue="${i}"]`).value.trim(),answer:document.querySelector(`[data-answer="${i}"]`).value.toUpperCase().replace(/[^A-Z]/g,"")}));if(next.some(p=>p.answer.length<2)){alert("Each answer must have at least 2 letters.");return;}try{for(const p of next){await db(`puzzles?round=eq.${p.round}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({bar:p.bar,clue:p.clue,answer:p.answer})});}await refreshAll();alert("All five puzzles saved for everyone.");}catch(e){alert("Couldn't save puzzles. Check your connection.");}};
$("resetGame").onclick=async()=>{if(!confirm("Reset all teams' scores and progress for everyone? This cannot be undone."))return;try{await db("results?id=not.is.null",{method:"DELETE"});await refreshAll();alert("All teams' scores and progress have been reset.");}catch(e){alert("Couldn't reset the game.");}};
async function init(){showConnection("Connecting to the shared game…");try{await ensurePuzzles();await refreshAll();showConnection("Team names, scores, progress and stop unlocks sync across phones. Use the same team name to resume your team's game.");}catch(e){showConnection("Couldn't connect to Supabase yet. Check the setup steps and try refreshing.");console.error(e);}}
init();
