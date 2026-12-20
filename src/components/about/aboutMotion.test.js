import { test } from "node:test";
import assert from "node:assert/strict";
import { aboutScrollState, cardPointerTilt, descriptionOpacity, drumDelta, drumPose } from "./aboutMotion.js";

test("cards follow a continuous cylinder with enough separation for a 3.1-unit slab", () => {
  for (let phase = 0; phase <= 1; phase += 0.05) {
    const a = drumPose(-phase);
    const b = drumPose(1 - phase);
    assert.ok(Math.hypot(a.y - b.y, a.z - b.z) > 3.1);
    assert.ok(Math.abs(Math.hypot(a.y, a.z + 7.6) - 7.6) < 1e-10);
    assert.ok(Math.abs(drumPose(-phase - 0.001).y - a.y) < 0.01);
  }
  assert.equal(drumPose(0).z, 0);
  assert.deepEqual(drumPose(1, true), { x: 0, y: -3.8, z: 0, rotateX: 0, rotateY: 0 });
});

test("the first and last cards have continuous neighbours on the drum", () => {
  assert.equal(drumDelta(5, 0, 6), -1);
  assert.equal(drumDelta(0, 5, 6), 1);
  assert.ok(Math.abs(drumDelta(0, .49, 6) - drumDelta(0, .5, 6)) < .02);
});

test("description transitions never show two sections at once, including reverse scrolling", () => {
  for (let step = -100; step <= 600; step++) {
    const position = step / 100;
    const visible = Array.from({length: 6}, (_, index) => descriptionOpacity(position - index)).filter(value => value > 0);
    assert.ok(visible.length <= 1, `overlapping descriptions at ${position}`);
  }
  assert.equal(descriptionOpacity(0), 1);
  assert.equal(descriptionOpacity(.5), 0);
  assert.equal(descriptionOpacity(-.5), 0);
  assert.ok(descriptionOpacity(.4) > 0 && descriptionOpacity(.4) < 1);
});

test("loop recentering preserves every card position in both directions", () => {
  const count=6,step=400;
  for(const offset of [0,100,1199,1200,2400,6000,6100,7200]) {
    const state=aboutScrollState(offset,step,count,false);
    for(let index=0;index<count;index++) assert.ok(Math.abs(drumDelta(index,offset/step-count,count)-drumDelta(index,state.phase,count))<1e-10);
    assert.ok(offset+state.shift>=1200&&offset+state.shift<=6000);
  }
});

test("footer mode reaches the final card without wrapping",()=>{
  assert.deepEqual(aboutScrollState(-100,400,6,true),{phase:0,shift:0});
  assert.deepEqual(aboutScrollState(2000,400,6,true),{phase:5,shift:0});
  assert.deepEqual(aboutScrollState(9000,400,6,true),{phase:5,shift:0});
});

test("cursor tilt follows the pointer and stays gentle",()=>{
  assert.deepEqual(cardPointerTilt(.5,.5),{x:0,y:-0});
  assert.ok(cardPointerTilt(1,1).x>0&&cardPointerTilt(1,1).y<0);
  assert.ok(cardPointerTilt(0,0).x<0&&cardPointerTilt(0,0).y>0);
  assert.deepEqual(cardPointerTilt(10,-10),{x:-.05,y:-.07});
});
