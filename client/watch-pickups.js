import * as T from 'three';
import { watchEchoes } from '../shared/watch-audio.js';

export function watchPickups(scene) {
  // Zenith lights baked scenery through its own shaders, without Three lights.
  const metal = new T.MeshBasicMaterial({ color: 0x575d5a });
  const tape = new T.MeshBasicMaterial({ color: 0x765139 });
  const objects = watchEchoes.map(({ x, y, z }, i) => {
    const group = new T.Group();
    const geometry = i === 1 ? new T.BoxGeometry(.23, .09, .11) : new T.CylinderGeometry(i ? .065 : .12, i ? .065 : .12, .09, 12);
    group.add(new T.Mesh(geometry, i === 1 ? tape : metal));
    const hub = new T.Mesh(new T.CylinderGeometry(.028, .028, .096, 8), i === 1 ? metal : tape);
    group.add(hub);
    group.position.set(x, y + .05, z);
    scene.add(group);
    return group;
  });
  return w => objects.forEach((object, i) => { object.visible = !!w && !(w.echoes >> i & 1); });
}
