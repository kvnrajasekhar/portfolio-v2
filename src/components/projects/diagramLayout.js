export const BOARD_H = { w: 1480, h: 720, padX: 115, padY: 64 };
export const BOARD_V = { w: 900, h: 1240, padX: 105, padY: 64 };
export const NODE_WIDTH = 176;
export const NODE_HEIGHT = 84;

export function getNodePositions(nodes, orientation) {
  const horizontal = orientation === "horizontal";
  const board = horizontal ? BOARD_H : BOARD_V;
  return Object.fromEntries(nodes.map((node) => [node.id, {
    ...node,
    x: board.padX + ((horizontal ? node.hx : node.vx) / 100) * (board.w - 2 * board.padX),
    y: board.padY + ((horizontal ? node.hy : node.vy) / 100) * (board.h - 2 * board.padY),
  }]));
}
