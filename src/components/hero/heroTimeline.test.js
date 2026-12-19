import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { getHeroFrame, PILLARS, HERO_TIMING } from './heroTimeline.js';
import { sampleGlyphFace, sculptureScale } from './heroGeometry.js';

test('mobile scales the complete sculpture to the viewport without changing its proportions', () => {
  for(const [width,height] of [[280,420],[350,520],[390,700],[700,350]]) {
    const scale=sculptureScale(width,height);
    const worldWidth=width/height*7;
    assert.ok(scale>0 && scale<=.85);
    assert.ok(5.8*scale<worldWidth);
  }
  assert.equal(sculptureScale(900,700),.85);
  assert.equal(sculptureScale(1440,700),1);
});

test('six pillars have unique identities and three non-crossing rows on each side', () => {
  assert.equal(new Set(PILLARS.map(p => p.id)).size, 6);
  for (const side of ['left','right']) assert.deepEqual(PILLARS.filter(p=>p.side===side).map(p=>p.row).sort(),[0,1,2]);
});
test('four acts keep the cube closed, hold labels, then converge before the sheen', () => {
  const {burst,read,converge,sheen,end,hold}=HERO_TIMING;
  for(const [t,phase] of [[0,'monolith'],[burst,'burst'],[read,'breath'],[converge,'convergence']]) assert.equal(getHeroFrame(t).phase,phase);
  assert.equal(getHeroFrame(0).expansion,0);
  assert.equal(getHeroFrame(0).labels,0);
  assert.equal(getHeroFrame(hold).labels,1);
  assert.equal(getHeroFrame(converge+.2).labels,0);
  assert.equal(getHeroFrame(converge).cast,0);
  assert.equal(getHeroFrame(sheen).cast,1);
  assert.equal(getHeroFrame(sheen).developed,0);
  assert.equal(getHeroFrame(end).developed,1);
  for(let t=-1;t<8;t+=.05)for(const key of ['labels','expansion','cast','developed'])assert.ok(getHeroFrame(t)[key]>=0 && getHeroFrame(t)[key]<=1);
});
test('tile sampling stays within front-face triangles and is reproducible', () => {
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0, 3,3,-1,4,3,-1,3,4,-1],3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,-1,0,0,-1,0,0,-1],3));
  const points=sampleGlyphFace(geometry,100,8);
  assert.equal(points.length,100);
  for(const p of points){assert.ok(p.x>=0 && p.y>=0 && p.x+p.y<=1.000001);assert.equal(p.z,0);}
  assert.deepEqual(points,sampleGlyphFace(geometry,100,8));
  geometry.dispose();
});
