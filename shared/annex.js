// Metres. One description feeds both the render batches and authoritative
// collision. The public rooms are references, the circulation is game scale.
export const structure = [], fittings = [];
const slab = (kind,x,z,X,Z,y,Y,finish) => structure.push({kind,x,z,X,Z,y,Y,finish});
const wall = (x,z,X,Z,y,Y,finish='plaster') => slab(0,x,z,X,Z,y,Y,finish);
const floor = (x,z,X,Z,y,finish='carpet') => slab(1,x,z,X,Z,y-.24,y,finish);
const item = (kind,x,y,z,w,h,d) => fittings.push({kind,x,y,z,w,h,d});
const low=-3.96, main=.04, upper=4.04;
// The lot ends at z=8.5. Bridge the gap to the west parking apron behind
// the existing body boundary, so shots meet pavement instead of the lake.
wall(-28.55,-8.5,-22,8.5,-4.48,-4,'apron');
wall(-28.55,-8.5,-22,-8.2,-4,.02,'concrete');
// West of the concourse. Two ways through the arcade and lounge.
floor(-28,-69,-12,-63,main,'tile');
floor(-28,-63,-12,-49,main,'walnut');
floor(-28,-49,-12,-30,main,'club');
wall(-28,-69,-27.8,-30,.04,4.1,'walnut');
// The open edge stops bodies only. The metal cap has its own bullet collider.
slab(3,-28,-68.72,-12,-68.58,main,4.1,'boundary');
wall(-28,-68.72,-12,-68.58,1.234,1.358,'cap');
wall(-28,-30.48,-12,-30,.04,4.1,'walnut');
for(const [a,b] of [[-69,-62],[-59,-47],[-44,-36],[-33,-30]])
  wall(-12,a,-11.8,b,.04,4.1,'blue');
for(const [a,b] of [[-28,-24],[-21,-16],[-13,-12]]) wall(a,-49,b,-48.8,main,4.1,'walnut');
wall(-28,-40,-21,-39.8,main,4.1,'blue');
wall(-18,-40,-16,-39.8,main,4.1,'blue');
wall(-16,-40,-15.8,-35,main,4.1,'blue');
wall(-16,-32.5,-15.8,-30,main,4.1,'blue');
wall(-28,-63,-21,-62.8,main,4.1,'blue');
wall(-18,-63,-12,-62.8,main,4.1,'blue');
slab(4,-28,-63,-12,-30,4.1,4.32,'tile');

for(const x of [-25,-21,-18]) item('banquet',x,main,-35,1.65,.91,3.6);
for(const x of [-26,-24,-22,-20,-18,-16])item('arcade',x,main,-47.95,1.45,2.3,1.35);
item('prizes',-26.95,main,-42.5,1.45,2.3,4.1);
item('bar',-25.9,main,-56,3.65,1.15,10.2);
for(const z of [-60,-56,-52])for(const x of [-20,-15])item('pub',x,main,z,1.9,1.13,1.9);
for(const x of [-24,-15])item('patio',x,main,-66,2,1,1.6);
// The three decks. Each flight has a clear 3 m run between the cheeks.
for(const y of [low,main,upper]){
  const start=y===main?58.4:51;
  wall(start,-7.6,96,-7.4,y,y+3.76,y===low?'concrete':'plaster');
  wall(start,9.4,96,9.6,y,y+3.76,y===low?'concrete':'plaster');
  wall(95.8,-7.6,96,9.6,y,y+3.76,y===low?'concrete':'plaster');
  if(y!==main)wall(51,-7.6,51.2,9.6,y,y+3.76,'concrete');
}
floor(51,-7.6,96,9.6,low,'concrete');
slab(4,51,-7.6,96,9.6,7.8,8,'tile');
floor(58.4,-7.6,60,9.6,main);
floor(60,-7.6,68,-6,main);floor(60,-3,68,9.6,main);
floor(68,-7.6,96,9.6,main);
floor(51,-7.6,60,9.6,upper);
floor(60,-7.6,68,4,upper);floor(60,7,68,9.6,upper);
floor(68,-7.6,70,9.6,upper);
floor(70,-7.6,79,-2,upper);floor(70,2,79,9.6,upper);
floor(79,-7.6,96,9.6,upper);
for(const [z,dir] of [[-6,-1],[4,1]]){
  const y=dir===1?main:low;
  for(let i=0;i<24;i++){
    const top=main+dir*(i+1)/6;
    slab(1,60+i/3,z,60+(i+1)/3,z+3,y-.18,top,'stair');
  }
  // Keep the landing open, with a safety grille above each solid cheek.
  // Two jumps plus STEP can clear an ordinary waist-high parapet.
  function guardWall(x,z,X,Z,base){
    wall(x,z,X,Z,base,y+5.06,'red');
    wall(x,z,X,Z,y+5.06,y+6.9,'rail');
  }
  for(const edge of [z,z+3])guardWall(60,edge-.075,68,edge+.075,y);
  const end=dir===1?68:59.87;
  wall(end,z,end+.13,z+3,y,y+3.76,'concrete');
  const guard=dir===1?59.87:68;
  guardWall(guard,z,guard+.13,z+3,y+4);
}
// The lower and upper landing of each flight must be on opposite ends.
for(const z of [-2,2])wall(70,z-.07,79,z+.07,upper,5.52,'rail');
for(const x of [70,79])wall(x-.07,-2,x+.07,2,upper,5.52,'rail');
for(const [a,b,finish] of [[69,71,'green'],[74,81,'green'],[84,87,'green'],[90,96,'green']])wall(a,2.6,b,2.76,main,3.8,finish);
for(const [a,b,finish] of [[69,71,'gold'],[74,80,'gold'],[80,83,'plaster'],[86,91,'plaster'],[94,96,'plaster']])wall(a,-2.76,b,-2.6,main,3.8,finish);
wall(80,-7.4,80.15,-2.6,main,3.8,'gold');
wall(89,-7.4,89.15,-2.6,main,3.8);
wall(69,-7.4,69.16,-2.6,main,3.8,'gold');
wall(69,2.6,69.16,9.4,main,3.8,'green');
wall(85,2.6,85.16,9.4,main,3.8,'green');
for(const z of [3.95,8.12]) for(const x of (z===3.95?[70.3,74.8,76.7,78.6,80.5,83.8]:[70.5,73,75.5,78,80.5,83]))item('greenTable',x,main,z,1.6,.89,1.55);
for(const x of [75,77,79]) for(const z of [-6.6,-3.6])item('goldTable',x,main,z,1.85,.91,1.2);
item('conference',84.5,main,-5.2,3.2,1,2.3);
item('pod',94.45,main,-6,2.25,2.48,2.25);
item('study',90.7,main,-6.4,2,.95,1.4);
for(const x of [87,90,93])item('youth',x,main,6,1.7,.98,2.6);
for(const x of [62,66,80,86,92])for(const z of [-1.98,1.98])item('lowStack',x,main,z,2.1,1.23,.55);
for(const x of [54,57,70,74,78,82,86,90,94])for(const z of [-4.9,5.5])item('archive',x===70&&z>0?72:x,upper,z,.64,1.9,3.2);
for(const x of [82,87,92])item('terminal',x,upper,.2,2.3,1.3,1.8);
for(const x of [54,57,63,67])item('reading',x,upper,-.1,1.86,1.02,2.1);
wall(78,-7.5,78.2,-1,low,-.2,'concrete');
wall(78,2,78.2,9.4,low,-.2,'concrete');
for(const x of [54,59,64,70,75])item('pier',x,low,5,.74,3.76,.74);
for(const x of [82,87,92])for(const z of [-4,6])item('boiler',x,low,z,2.5,3.1,2.5);

// Open frames leave standing headroom and carry the wayfinding panels.
for(const a of [-62,-47,-36])wall(-12,a,-11.8,a+3,2.43,4.1,'blue');
for(const [x,z] of [[-24,-49],[-16,-49],[-21,-40],[-21,-63]])
  wall(x,z,x+3,z+.2,2.43,4.1,'walnut');
wall(-16,-35,-15.8,-32.5,2.43,4.1,'blue');
for(const x of [71,83,91])wall(x,-2.76,x+3,-2.6,2.48,3.8,x===71?'gold':'plaster');
for(const x of [71,81,87])wall(x,2.6,x+3,2.76,2.48,3.8,'green');
// Stair entrances stay clear through standing headroom at the first tread.
// Side cheeks carry the opening; no transverse floating lintel crosses a flight.
wall(78,-1,78.2,2,-1.5,-.2,'concrete');
wall(50.4,-12,51.2,-7.6,.04,4,'concrete');
export const beams=[58.44,60.4,64,68.8,74.5,78.2,82,86.45,90.5,94.7];
for(const x of beams)for(const z of [-2.31,2.31])item('column',x,main,z,.39,3.75,.39);
