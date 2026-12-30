export function towerPage(page) {
  return page.replace(/<meta property="og:image"[^>]*>/g,'')
    .replace(/<div id="stage"[^]*?(?=<div id="loading")/, '<div id="stage" aria-hidden="true"><i class="towerlights"></i></div>')
    .replace(/<div class="dark">[^]*?(?=<div class="pks">)/,'')
    .replace(/<div class="dragon"[^]*?(?=<button id="enter")/,'')
    .replace("Today's lesson: boarding up the windows.",'Board the lobby windows before the dead get in.')
    .replace('Scarf color','Squad marker color')
    .replace('content="Mega Dragons"', 'content="Gateway Towers"')
    .replace(/<h1 id="title"[^]*?<\/h1>/,'<h1 id="title" aria-label="Gateway Towers"><b>GATEWAY</b><b>TOWERS</b></h1>')
    .replace(/<h2 aria-label="Turn your phone">[^]*?<\/h2>/,'<h2>Turn your device</h2>')
    .replace(/Ninja Academy report card/g,'FALLEN IN THE TOWER')
    .replace('<span>Ninja</span>','<span>Survivor</span>')
    .replace('<span>Headshots</span>','<span>Headshots</span><span>Revives</span>')
    .replace(/Ninjas vs Mega Dragons(: Zenith City)?/g,'Gateway Towers')
    .replace(/Co-op ninja shooter[^"]*"/,'Survive the night at Gateway Towers in Duluth."')
    .replace('fight dragons together','hold the tower together')
    .replace(/(?<=another |this )phone\b/gi,'device').replace('Turn your phone','Turn your device')
    .replace(/aria-label="Katana"><svg[^]*?<\/svg>/,'aria-label="Pry bar"><svg viewBox="0 0 24 24"><path d="M2 20 16 6Q22 0 23 8L21 12 19 10 20 7 19 6 5 23Z"/></svg>');
}
