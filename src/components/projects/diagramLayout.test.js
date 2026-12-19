import assert from "node:assert/strict";
import test from "node:test";
import { PROJECTS } from "./projectsData.js";
import { BOARD_H, BOARD_V, NODE_WIDTH, NODE_HEIGHT, getNodePositions } from "./diagramLayout.js";

for (const project of PROJECTS) {
  for (const view of project.architectureViews) {
    for (const orientation of ["horizontal", "vertical"]) {
      test(`${project.name}: ${view.label}, ${orientation} nodes stay apart`, () => {
        const board = orientation === "horizontal" ? BOARD_H : BOARD_V;
        const nodes = Object.values(getNodePositions(view.nodes, orientation));
        const width = NODE_WIDTH * 1.04;
        const height = NODE_HEIGHT * 1.04;
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          assert.ok(a.x >= width / 2 && a.x <= board.w - width / 2);
          assert.ok(a.y >= height / 2 && a.y <= board.h - height / 2);
          for (const b of nodes.slice(i + 1)) {
            assert.ok(Math.abs(a.x - b.x) >= width || Math.abs(a.y - b.y) >= height,
              `${a.id} overlaps ${b.id}`);
          }
        }
      });
    }
  }
}
