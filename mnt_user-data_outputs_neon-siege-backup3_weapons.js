/* WeaponDatabase: 10 categories x 10 weapons. Each category has its own archetype
   (damage, fire rate, magazine, spread, reload, sound, model proportions); each weapon
   tunes those via multipliers [damage|fire-interval|magazine|spread], plus its own color,
   rarity, barrel length, model variant (mag/scope/stock) and sound pitch. */
(()=>{
const B={
AR:{n:'Assault Rifles',dmg:22,rate:.1,mag:30,sp:.014,auto:1,pel:1,rl:1.7,kick:.03,len:.5,th:.1,nf:3500,tf:180,td:.1,tt:'sawtooth',fov:48},
SMG:{n:'Submachine Guns',dmg:12,rate:.065,mag:35,sp:.025,auto:1,pel:1,rl:1.4,kick:.018,len:.32,th:.09,nf:4500,tf:260,td:.07,tt:'square',fov:52},
SNP:{n:'Sniper Rifles',dmg:95,rate:1.3,mag:5,sp:.001,auto:0,pel:1,rl:2.6,kick:.12,len:.8,th:.08,nf:1200,tf:70,td:.35,tt:'sawtooth',fov:20},
SHG:{n:'Shotguns',dmg:11,rate:.85,mag:8,sp:.06,auto:0,pel:9,rl:2.4,kick:.1,len:.55,th:.1,nf:1500,tf:90,td:.3,tt:'sawtooth',fov:55},
LMG:{n:'Light Machine Guns',dmg:19,rate:.085,mag:100,sp:.03,auto:1,pel:1,rl:4,kick:.025,len:.6,th:.14,nf:2800,tf:120,td:.12,tt:'sawtooth',fov:55},
DMR:{n:'Marksman Rifles',dmg:48,rate:.4,mag:15,sp:.004,auto:0,pel:1,rl:2,kick:.06,len:.65,th:.09,nf:2000,tf:110,td:.2,tt:'sawtooth',fov:34},
PST:{n:'Pistols',dmg:24,rate:.2,mag:15,sp:.01,auto:0,pel:1,rl:1.3,kick:.04,len:.25,th:.07,nf:2500,tf:140,td:.12,tt:'square',fov:55},
REV:{n:'Revolvers',dmg:52,rate:.5,mag:6,sp:.005,auto:0,pel:1,rl:2.2,kick:.08,len:.28,th:.08,nf:1800,tf:100,td:.22,tt:'square',fov:52},
SPC:{n:'Special Weapons',dmg:40,rate:.6,mag:8,sp:.01,auto:0,pel:1,rl:2,kick:.05,len:.5,th:.08,nf:1000,tf:400,td:.15,tt:'triangle',fov:48},
FUT:{n:'Futuristic Weapons',dmg:20,rate:.09,mag:40,sp:.01,auto:1,pel:1,rl:1.5,kick:.015,len:.45,th:.1,nf:800,tf:700,td:.15,tt:'sine',fov:48}};
const L={
AR:`Vanguard-1|0|1|1|1|1|6a8
Ranger AK|0|1.15|1.1|.9|1.2|8a4
Falcon M4|0|.95|.9|1|.8|5d6
Striker 556|1|1|.85|1.1|1|7a7
Viper Carbine|1|.9|.8|1.2|.9|3a6
Titan ARX|2|1.2|.95|1|.85|99a
Havoc 7|2|1.1|.8|1.3|1.1|a54
Nomad Rifle|3|1.25|.9|.8|.6|8c5
Phantom AR|3|1.1|.75|1.1|.7|66a
Inferno Mk2|4|1.3|.7|1.4|.8|e63`,
SMG:`Wasp-9|0|1|1|1|1|fc3
Hornet MP|0|1.1|.95|1.1|1.1|e82
Scorpion X|0|.9|.85|1.2|1.3|8a8
Fang UMP|1|1.2|1.05|.9|.9|59c
Razor Vec|1|1|.7|1.1|1.4|d44
Mamba 45|2|1.4|1.15|.8|.8|4b6
Jackal PDW|2|1.1|.85|1.3|.9|aa4
Cobra SMG|3|1.3|.9|1.1|.7|2c9
Blitz 5|3|1|.6|1.5|1.2|f5a
Tempest 90|4|1.5|.8|1.6|.6|0df`,
SNP:`Longshot|0|1|1|1|1|696
Eagle Eye|0|.9|.85|1.2|1|9a6
Whisper 50|1|1.1|1.1|.8|.5|678
Reaper AWM|1|1.3|1.3|.6|.8|a66
Hawk Bolt|2|1.15|.9|1|.6|c92
Specter XR|2|1.2|1|.8|.4|88f
Nightfall|3|1.4|1.1|.8|.4|336
Banshee|3|1.25|.7|1.2|.7|f4c
Longinus|4|1.7|1.2|.6|.2|fd0
Sentinel|4|1.4|.8|1.4|.3|0fa`,
SHG:`Pump 12|0|1|1|1|1|876
Boomstick|0|1.2|1.2|.5|1.3|a74
Breacher|1|1.1|.9|1|.8|777
Sledge|1|1.4|1.4|.6|1.1|b55
Hammer Auto|2|.8|.35|1.5|1.2|58a|auto:1
Scatter X|2|.7|.8|1.4|1.6|a5a|pel:14
Judge|3|1.5|1.1|.75|.9|dc5
Cannonade|3|1.8|1.6|.5|1|f80|pel:6
Thunder 10|4|1.2|.5|1.6|.9|5df|auto:1
Ravager|4|1.3|.6|1.3|.7|f26|pel:11`,
LMG:`Anvil|0|1|1|1|1|765
Bulwark|0|1.1|1.15|.9|.9|689
Gatling Jr|1|.8|.6|1.5|1.4|9a9
Mule 60|1|1.2|1.2|.8|1|a85
Hydra|2|.9|.5|1.6|1.5|4a7
Rampart|2|1.3|1.1|1|.8|78a
Stormline|3|1|.55|1.8|1.3|3df
Barrage|3|1.2|.8|1.3|1|d63
Colossus|4|1.5|1|1.2|.7|fa3
Juggernaut|4|1.4|.7|2|.9|e33`,
DMR:`Marksman M14|0|1|1|1|1|765
Sling SVD|0|1.1|1.1|.9|.9|a96
Arbiter|1|1.05|.9|1.1|.8|78c
Precision 7|1|1.2|1.2|.8|.6|6a8
Falconer|2|1.15|.8|1.2|.7|ca5
Judge DMR|2|1.3|1.1|.9|.7|a57
Oracle|3|1.25|.85|1.1|.5|96f
Lancer|3|1.4|1.2|.9|.5|f96
Pathfinder|4|1.3|.6|1.3|.5|3fc|auto:1
Warden|4|1.5|.9|1.2|.4|fc3`,
PST:`Sidekick|0|1|1|1|1|889
Compact 9|0|.9|.8|.9|1|9a9
Duelist|1|1.2|1.2|.7|.6|a88
Tracer 17|1|.9|.7|1.2|1.2|8c8
Bandit|2|1.1|1|1|1|c85
Sparrow|2|.8|.6|1.3|1.1|6bd
Hush 22|3|1.1|1.1|1.2|.4|557
Enforcer|3|1.4|1.3|.8|.8|c55
Auto-Nine|4|.9|.35|2|1.2|f5f|auto:1
Burst-3|4|1.2|.5|1.3|.7|5fc|pel:3,sp:.02`,
REV:`Colt Marshal|0|1|1|1|1|a96
Peacemaker|0|1.1|1.2|.8|.9|ca8
Desperado|1|1.2|1.1|1|1|a85
Bounty .44|1|1.3|1.3|.8|.8|b74
Magnum 357|2|1.4|1.2|1|.6|ddd
Widowmaker|2|1.5|1.4|.8|.7|636
Ironside|3|1.4|.9|1.2|.6|88a
Gunslinger|3|1.2|.6|1.2|1|fa5
Tumbler|4|1.3|.5|1.8|.8|5ef
Hellfire .50|4|2|1.5|.8|.7|f43`,
SPC:`Crossbow Mk1|0|1.5|1.2|.6|.4|865
Flare Launcher|0|.8|1.4|.6|1|e62|pel:4,sp:.05
Nail Gun|1|.35|.15|10|1.2|889|auto:1
Harpoon|1|2.2|2|.3|.3|468
Net Caster|2|.4|1.6|.7|1.4|596|pel:12,sp:.09
Spike Thrower|2|.7|.5|1|1|a64|pel:3,sp:.03
Compound Bow|3|2|1.1|.7|.2|7a5
Dart Gun|3|.5|.3|3|.8|5c8|auto:1
Grenade Launcher|4|2.2|1.6|.5|1|6a3|pel:6,sp:.07
Blast Lance|4|1.8|.9|1|.5|e84|pel:2,sp:.02`,
FUT:`Plasma Rifle|0|1|1|1|1|0cf
Pulse Cannon|0|1.2|1.3|.8|1.1|4f8
Ion Blaster|1|.9|.8|1.2|.9|a6f
Laser Carbine|1|.7|.5|1.6|.6|f44
Gauss Repeater|2|1.6|1.2|.6|.5|ccd
Photon Lance|2|3|2|.2|.2|ff6|auto:0
Rail Driver|3|4.5|3.5|.2|.1|8ff|auto:0
Arc Thrower|3|.6|.5|1.5|1.8|6bf|pel:3,sp:.04
Void Beamer|4|.8|.3|3|.7|c3f
Nova Cannon|4|2|1.5|.6|1|ff3|pel:5,sp:.05,auto:0`};
const COST=[0,400,1000,2500,6000],WEAPONS=[],WEAPON_CATS=[];
Object.keys(B).forEach(k=>{const b=B[k];WEAPON_CATS.push({k,n:b.n});
 L[k].split('\n').forEach((row,i)=>{const [name,r,d,f,m,s,col,ov]=row.split('|'),o={...b};
  if(ov)ov.split(',').forEach(p=>{const q=p.split(':');o[q[0]]=+q[1]});
  const mag=Math.max(1,Math.round(b.mag*m));
  WEAPONS.push({id:WEAPONS.length,cat:k,name,rarity:+r,dmg:Math.max(1,Math.round(o.dmg*d)),rate:+(o.rate*f).toFixed(3),mag,res:mag*5,sp:o.sp*s,auto:o.auto,pel:o.pel,
   rl:+(o.rl*(.9+(i%3)*.1)).toFixed(2),kick:o.kick,len:b.len*(.85+(i%5)*.08),th:b.th,col,var:i%3,nf:b.nf*(.8+(i%4)*.15),tf:b.tf*(.8+(i%5)*.1),td:b.td,tt:b.tt,fov:o.fov,cost:COST[+r]})})});
window.WEAPONS=WEAPONS;window.WEAPON_CATS=WEAPON_CATS;
})();
