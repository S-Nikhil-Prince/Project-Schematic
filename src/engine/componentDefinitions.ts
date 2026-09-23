import type { ComponentDef, ComponentType, PinDef, PinRole } from '../types';

const p = (id: string, label: string, role: PinRole, x: number, y: number): PinDef => ({
  id, label, role, x, y,
});

const GATE_W = 80;
const GATE_H = 60;
const NOT_W = 65;
const NOT_H = 50;
const IO_W = 64;
const IO_H = 40;
const FF_W = 90;
const FF_H = 80;

export const COMPONENT_DEFS: Record<ComponentType, ComponentDef> = {
  // ── Logic Gates ──────────────────────────────────────────────
  AND: {
    type: 'AND', label: 'AND Gate', category: 'Logic Gates',
    width: GATE_W, height: GATE_H,
    pins: [p('a','A','input',0,18), p('b','B','input',0,42), p('out','Y','output',GATE_W,30)],
  },
  OR: {
    type: 'OR', label: 'OR Gate', category: 'Logic Gates',
    width: GATE_W, height: GATE_H,
    pins: [p('a','A','input',0,18), p('b','B','input',0,42), p('out','Y','output',GATE_W,30)],
  },
  NOT: {
    type: 'NOT', label: 'NOT Gate', category: 'Logic Gates',
    width: NOT_W, height: NOT_H,
    pins: [p('in','A','input',0,25), p('out','Y','output',NOT_W,25)],
  },
  NAND: {
    type: 'NAND', label: 'NAND Gate', category: 'Logic Gates',
    width: GATE_W, height: GATE_H,
    pins: [p('a','A','input',0,18), p('b','B','input',0,42), p('out','Y','output',GATE_W,30)],
  },
  NOR: {
    type: 'NOR', label: 'NOR Gate', category: 'Logic Gates',
    width: GATE_W, height: GATE_H,
    pins: [p('a','A','input',0,18), p('b','B','input',0,42), p('out','Y','output',GATE_W,30)],
  },
  XOR: {
    type: 'XOR', label: 'XOR Gate', category: 'Logic Gates',
    width: GATE_W, height: GATE_H,
    pins: [p('a','A','input',0,18), p('b','B','input',0,42), p('out','Y','output',GATE_W,30)],
  },
  XNOR: {
    type: 'XNOR', label: 'XNOR Gate', category: 'Logic Gates',
    width: GATE_W, height: GATE_H,
    pins: [p('a','A','input',0,18), p('b','B','input',0,42), p('out','Y','output',GATE_W,30)],
  },

  // ── Inputs ───────────────────────────────────────────────────
  INPUT_0: {
    type: 'INPUT_0', label: 'Logic 0', category: 'Inputs',
    width: IO_W, height: IO_H,
    pins: [p('out','0','output',IO_W,20)],
  },
  INPUT_1: {
    type: 'INPUT_1', label: 'Logic 1', category: 'Inputs',
    width: IO_W, height: IO_H,
    pins: [p('out','1','output',IO_W,20)],
  },
  TOGGLE: {
    type: 'TOGGLE', label: 'Toggle', category: 'Inputs',
    width: IO_W, height: IO_H,
    pins: [p('out','Q','output',IO_W,20)],
  },
  CLOCK: {
    type: 'CLOCK', label: 'Clock', category: 'Inputs',
    width: IO_W, height: IO_H,
    pins: [p('out','CLK','output',IO_W,20)],
  },
  PULSE: {
    type: 'PULSE', label: 'Pulse Button', category: 'Inputs',
    width: IO_W, height: IO_H,
    pins: [p('out','Q','output',IO_W,20)],
  },
  BINCTR: {
    type: 'BINCTR', label: 'Binary Counter', category: 'Inputs',
    width: 92, height: 152,
    pins: [
      // q7 (MSB) at top, q0 (LSB) at bottom — 18 px pitch
      p('q7','Q7','output',92,14),
      p('q6','Q6','output',92,32),
      p('q5','Q5','output',92,50),
      p('q4','Q4','output',92,68),
      p('q3','Q3','output',92,86),
      p('q2','Q2','output',92,104),
      p('q1','Q1','output',92,122),
      p('q0','Q0','output',92,140),
    ],
  },

  // ── Outputs ──────────────────────────────────────────────────
  LED: {
    type: 'LED', label: 'LED', category: 'Outputs',
    width: IO_W, height: IO_H,
    pins: [p('in','IN','input',0,20)],
  },
  PROBE: {
    type: 'PROBE', label: 'Logic Probe', category: 'Outputs',
    width: IO_W, height: IO_H,
    pins: [p('in','IN','input',0,20)],
  },
  SEVENSEG: {
    type: 'SEVENSEG', label: '7-Segment Display', category: 'Outputs',
    width: 75, height: 125,
    pins: [
      p('a','A','input',0,15),
      p('b','B','input',0,30),
      p('c','C','input',0,45),
      p('d','D','input',0,60),
      p('e','E','input',0,75),
      p('f','F','input',0,90),
      p('g','G','input',0,105),
    ],
  },
  BIN2DEC: {
    type: 'BIN2DEC', label: '8-Bit Bin Display', category: 'Outputs',
    width: 140, height: 160,
    pins: [
      p('d7','D7','input',0,16),
      p('d6','D6','input',0,34),
      p('d5','D5','input',0,52),
      p('d4','D4','input',0,70),
      p('d3','D3','input',0,88),
      p('d2','D2','input',0,106),
      p('d1','D1','input',0,124),
      p('d0','D0','input',0,142),
    ],
  },
  BIN2OCT: {
    type: 'BIN2OCT', label: '4-Bit Bin to Oct', category: 'Outputs',
    width: 85, height: 95,
    pins: [
      p('d3','D3','input',0,18),
      p('d2','D2','input',0,38),
      p('d1','D1','input',0,58),
      p('d0','D0','input',0,78),
    ],
  },
  BIN2HEX: {
    type: 'BIN2HEX', label: '4-Bit Bin to Hex', category: 'Outputs',
    width: 85, height: 95,
    pins: [
      p('d3','D3','input',0,18),
      p('d2','D2','input',0,38),
      p('d1','D1','input',0,58),
      p('d0','D0','input',0,78),
    ],
  },

  // ── MUX ──────────────────────────────────────────────────────
  MUX2: {
    type: 'MUX2', label: '2:1 MUX', category: 'MUX',
    width: 90, height: 90,
    pins: [
      p('i0','I0','input',0,22), p('i1','I1','input',0,55),
      p('s0','S','select',45,90),
      p('out','Y','output',90,38),
    ],
  },
  MUX4: {
    type: 'MUX4', label: '4:1 MUX', category: 'MUX',
    width: 100, height: 150,
    pins: [
      p('i0','I0','input',0,22), p('i1','I1','input',0,52),
      p('i2','I2','input',0,82), p('i3','I3','input',0,112),
      p('s0','S0','select',25,150), p('s1','S1','select',60,150),
      p('out','Y','output',100,67),
    ],
  },
  MUX8: {
    type: 'MUX8', label: '8:1 MUX', category: 'MUX',
    width: 110, height: 270,
    pins: [
      ...Array.from({length:8},(_,i)=>p(`i${i}`,`I${i}`,'input',0,22+i*30)),
      p('s0','S0','select',20,270), p('s1','S1','select',50,270), p('s2','S2','select',80,270),
      p('out','Y','output',110,127),
    ],
  },
  MUX16: {
    type: 'MUX16', label: '16:1 MUX', category: 'MUX',
    width: 120, height: 510,
    pins: [
      ...Array.from({length:16},(_,i)=>p(`i${i}`,`I${i}`,'input',0,22+i*30)),
      p('s0','S0','select',15,510), p('s1','S1','select',42,510),
      p('s2','S2','select',69,510), p('s3','S3','select',96,510),
      p('out','Y','output',120,247),
    ],
  },
  MUX8_3BIT: {
    type: 'MUX8_3BIT', label: '3-Bit 8:1 MUX', category: 'MUX',
    width: 140, height: 530,
    pins: [
      // 8 input channels, each 3 bits wide (I0[2..0] through I7[2..0])
      ...Array.from({ length: 8 }, (_, i) => [
        p(`i${i}_2`, `I${i}[2]`, 'input', 0, 20 + (i * 3 + 0) * 21),
        p(`i${i}_1`, `I${i}[1]`, 'input', 0, 20 + (i * 3 + 1) * 21),
        p(`i${i}_0`, `I${i}[0]`, 'input', 0, 20 + (i * 3 + 2) * 21),
      ]).flat(),
      // 3 select lines (S2=MSB, S0=LSB) on bottom
      p('s0', 'S0', 'select', 30, 530),
      p('s1', 'S1', 'select', 70, 530),
      p('s2', 'S2', 'select', 110, 530),
      // 3-bit output channel (Y2..Y0) on right
      p('y2', 'Y2', 'output', 140, 235),
      p('y1', 'Y1', 'output', 140, 265),
      p('y0', 'Y0', 'output', 140, 295),
    ],
  },

  // ── DEMUX ─────────────────────────────────────────────────────
  DEMUX2: {
    type: 'DEMUX2', label: '1:2 DEMUX', category: 'DEMUX',
    width: 90, height: 90,
    pins: [
      p('in','IN','input',0,38),
      p('s0','S','select',45,90),
      p('y0','Y0','output',90,22), p('y1','Y1','output',90,55),
    ],
  },
  DEMUX4: {
    type: 'DEMUX4', label: '1:4 DEMUX', category: 'DEMUX',
    width: 100, height: 150,
    pins: [
      p('in','IN','input',0,67),
      p('s0','S0','select',25,150), p('s1','S1','select',60,150),
      p('y0','Y0','output',100,22), p('y1','Y1','output',100,52),
      p('y2','Y2','output',100,82), p('y3','Y3','output',100,112),
    ],
  },
  DEMUX8: {
    type: 'DEMUX8', label: '1:8 DEMUX', category: 'DEMUX',
    width: 110, height: 270,
    pins: [
      p('in','IN','input',0,127),
      p('s0','S0','select',20,270), p('s1','S1','select',50,270), p('s2','S2','select',80,270),
      ...Array.from({length:8},(_,i)=>p(`y${i}`,`Y${i}`,'output',110,22+i*30)),
    ],
  },
  DEMUX16: {
    type: 'DEMUX16', label: '1:16 DEMUX', category: 'DEMUX',
    width: 120, height: 510,
    pins: [
      p('in','IN','input',0,247),
      p('s0','S0','select',15,510), p('s1','S1','select',42,510),
      p('s2','S2','select',69,510), p('s3','S3','select',96,510),
      ...Array.from({length:16},(_,i)=>p(`y${i}`,`Y${i}`,'output',120,22+i*30)),
    ],
  },

  // ── Encoders ──────────────────────────────────────────────────
  ENC42: {
    type: 'ENC42', label: '4:2 Encoder', category: 'Encoders',
    width: 100, height: 130,
    pins: [
      p('d0','D0','input',0,22), p('d1','D1','input',0,52),
      p('d2','D2','input',0,82), p('d3','D3','input',0,112),
      p('y0','Y0','output',100,42), p('y1','Y1','output',100,90),
    ],
  },
  ENC83: {
    type: 'ENC83', label: '8:3 Encoder', category: 'Encoders',
    width: 100, height: 250,
    pins: [
      ...Array.from({length:8},(_,i)=>p(`d${i}`,`D${i}`,'input',0,22+i*27)),
      p('y0','Y0','output',100,52), p('y1','Y1','output',100,127), p('y2','Y2','output',100,202),
    ],
  },
  PRIENC42: {
    type: 'PRIENC42', label: '4:2 Priority Encoder', category: 'Encoders',
    width: 100, height: 140,
    pins: [
      p('d0','D0','input',0,25),
      p('d1','D1','input',0,55),
      p('d2','D2','input',0,85),
      p('d3','D3','input',0,115),
      p('y1','Y1','output',100,35),
      p('y0','Y0','output',100,70),
      p('v', 'V', 'output',100,105),
    ],
  },
  PRIENC83: {
    type: 'PRIENC83', label: '8:3 Priority Encoder', category: 'Encoders',
    width: 110, height: 270,
    pins: [
      ...Array.from({length:8},(_,i)=>p(`d${i}`,`D${i}`,'input',0,22+i*30)),
      p('y2','Y2','output',110,45),
      p('y1','Y1','output',110,95),
      p('y0','Y0','output',110,145),
      p('v', 'V', 'output',110,205),
    ],
  },

  // ── DECODERS ──────────────────────────────────────────────────
  DEC24: {
    type: 'DEC24', label: '2:4 DECODER', category: 'Decoders',
    width: 100, height: 150,
    pins: [
      p('i0','I0','input',0,52), p('i1','I1','input',0,82),
      p('y0','Y0','output',100,22), p('y1','Y1','output',100,52),
      p('y2','Y2','output',100,82), p('y3','Y3','output',100,112),
    ],
  },
  DEC38: {
    type: 'DEC38', label: '3:8 DECODER', category: 'Decoders',
    width: 110, height: 270,
    pins: [
      p('i0','I0','input',0,97), p('i1','I1','input',0,127), p('i2','I2','input',0,157),
      ...Array.from({length:8},(_,i)=>p(`y${i}`,`Y${i}`,'output',110,22+i*30)),
    ],
  },

  // ── Flip-Flops ────────────────────────────────────────────────
  SRLATCH: {
    type: 'SRLATCH', label: 'SR Latch', category: 'Flip-Flops',
    width: FF_W, height: FF_H,
    pins: [
      p('s','S','input',0,20), p('r','R','input',0,60),
      p('q','Q','output',FF_W,20), p('nq',"Q'",'output',FF_W,60),
    ],
  },
  DFF: {
    type: 'DFF', label: 'D Flip-Flop', category: 'Flip-Flops',
    width: FF_W, height: FF_H,
    pins: [
      p('d','D','input',0,20), p('clk','CLK','input',0,60),
      p('q','Q','output',FF_W,20), p('nq',"Q'",'output',FF_W,60),
    ],
  },
  JKFF: {
    type: 'JKFF', label: 'JK Flip-Flop', category: 'Flip-Flops',
    width: FF_W, height: 90,
    pins: [
      p('j','J','input',0,18), p('clk','CLK','input',0,45), p('k','K','input',0,72),
      p('q','Q','output',FF_W,22), p('nq',"Q'",'output',FF_W,68),
    ],
  },
  TFF: {
    type: 'TFF', label: 'T Flip-Flop', category: 'Flip-Flops',
    width: FF_W, height: FF_H,
    pins: [
      p('t','T','input',0,20), p('clk','CLK','input',0,60),
      p('q','Q','output',FF_W,20), p('nq',"Q'",'output',FF_W,60),
    ],
  },

  // ── Advanced I/O ──────────────────────────────────────────────
  DPAD: {
    type: 'DPAD', label: 'D-Pad', category: 'Advanced I/O',
    width: 120, height: 120,
    pins: [
      p('up','UP','output',60,0),
      p('down','DN','output',60,120),
      p('left','LT','output',0,60),
      p('right','RT','output',120,60),
    ],
  },
  RNG: {
    type: 'RNG', label: 'Random Gen', category: 'Advanced I/O',
    width: 92, height: 152,
    pins: [
      p('q7','Q7','output',92,14),
      p('q6','Q6','output',92,32),
      p('q5','Q5','output',92,50),
      p('q4','Q4','output',92,68),
      p('q3','Q3','output',92,86),
      p('q2','Q2','output',92,104),
      p('q1','Q1','output',92,122),
      p('q0','Q0','output',92,140),
    ],
  },
  RGBLED: {
    type: 'RGBLED', label: 'RGB LED', category: 'Advanced I/O',
    width: 70, height: 60,
    pins: [
      p('r','R','input',0,15),
      p('g','G','input',0,30),
      p('b','B','input',0,45),
    ],
  },
  DOTMATRIX: {
    type: 'DOTMATRIX', label: '8×8 Dot Matrix', category: 'Advanced I/O',
    width: 180, height: 200,
    pins: [
      // Row inputs on left side (active-HIGH row select)
      ...Array.from({length:8},(_,i)=>p(`r${i}`,`R${i}`,'input',0, 25 + i * 22)),
      // Column inputs on bottom
      ...Array.from({length:8},(_,i)=>p(`c${i}`,`C${i}`,'input',25 + i * 19, 200)),
    ],
  },
  UDCOUNTER: {
    type: 'UDCOUNTER', label: 'Up/Down Counter', category: 'Advanced I/O',
    width: 100, height: 200,
    pins: [
      // Inputs on left
      p('clk','CLK','input',0,30),
      p('dir','DIR','select',0,60),
      // Outputs on right: q7 (MSB) at top, q0 (LSB) at bottom — 20px pitch
      p('q7','Q7','output',100,20),
      p('q6','Q6','output',100,40),
      p('q5','Q5','output',100,60),
      p('q4','Q4','output',100,80),
      p('q3','Q3','output',100,100),
      p('q2','Q2','output',100,120),
      p('q1','Q1','output',100,140),
      p('q0','Q0','output',100,160),
    ],
  },

  // ── Arithmetic Modules ────────────────────────────────────────
  HALFADD: {
    type: 'HALFADD', label: 'Half Adder', category: 'Arithmetic',
    width: 100, height: 80,
    pins: [
      p('a','A','input',0,22), p('b','B','input',0,58),
      p('sum','SUM','output',100,22), p('cout','COUT','output',100,58),
    ],
  },
  FULLADD: {
    type: 'FULLADD', label: 'Full Adder', category: 'Arithmetic',
    width: 100, height: 100,
    pins: [
      p('a','A','input',0,20), p('b','B','input',0,50), p('cin','CIN','input',0,80),
      p('sum','SUM','output',100,30), p('cout','COUT','output',100,70),
    ],
  },
  HALFSUB: {
    type: 'HALFSUB', label: 'Half Subtractor', category: 'Arithmetic',
    width: 100, height: 80,
    pins: [
      p('a','A','input',0,22), p('b','B','input',0,58),
      p('diff','DIFF','output',100,22), p('bout','BOUT','output',100,58),
    ],
  },
  FULLSUB: {
    type: 'FULLSUB', label: 'Full Subtractor', category: 'Arithmetic',
    width: 100, height: 100,
    pins: [
      p('a','A','input',0,20), p('b','B','input',0,50), p('bin','BIN','input',0,80),
      p('diff','DIFF','output',100,30), p('bout','BOUT','output',100,70),
    ],
  },


  // ── Queues (FIFO / LIFO) ────────────────────────────────────────
  FIFO: {
    type: 'FIFO', label: 'FIFO Queue', category: 'FIFO / LIFO',
    width: 220, height: 210,
    pins: [
      p('clk','CLK','input',0,25),
      p('wr','WR','input',0,50),
      p('rd','RD','input',0,75),
      p('rst','RST','input',0,100),
      p('d3','D3','input',0,130),
      p('d2','D2','input',0,150),
      p('d1','D1','input',0,170),
      p('d0','D0','input',0,190),
      p('full','FULL','output',220,35),
      p('empty','EMP','output',220,65),
      p('q3','Q3','output',220,130),
      p('q2','Q2','output',220,150),
      p('q1','Q1','output',220,170),
      p('q0','Q0','output',220,190),
    ],
  },
  LIFO: {
    type: 'LIFO', label: 'LIFO Stack', category: 'FIFO / LIFO',
    width: 220, height: 210,
    pins: [
      p('clk','CLK','input',0,25),
      p('wr','PUSH','input',0,50),
      p('rd','POP','input',0,75),
      p('rst','RST','input',0,100),
      p('d3','D3','input',0,130),
      p('d2','D2','input',0,150),
      p('d1','D1','input',0,170),
      p('d0','D0','input',0,190),
      p('full','FULL','output',220,35),
      p('empty','EMP','output',220,65),
      p('q3','Q3','output',220,130),
      p('q2','Q2','output',220,150),
      p('q1','Q1','output',220,170),
      p('q0','Q0','output',220,190),
    ],
  },
};

export const SIDEBAR_ORDER: ComponentType[] = [
  'AND','OR','NOT','NAND','NOR','XOR','XNOR',
  'INPUT_0','INPUT_1','TOGGLE','CLOCK','PULSE','BINCTR',
  'LED','PROBE','SEVENSEG','BIN2DEC','BIN2OCT','BIN2HEX',
  'DPAD','RNG','RGBLED','DOTMATRIX','UDCOUNTER',
  'SRLATCH','DFF','JKFF','TFF',
  'FIFO','LIFO',
  'MUX2','MUX4','MUX8','MUX16','MUX8_3BIT',
  'DEMUX2','DEMUX4','DEMUX8','DEMUX16',
  'ENC42','ENC83','PRIENC42','PRIENC83',
  'DEC24','DEC38',
  'HALFADD','FULLADD','HALFSUB','FULLSUB',
];

export function getInitialPinValues(type: ComponentType): Record<string, number> {
  const def = COMPONENT_DEFS[type];
  const vals: Record<string, number> = {};
  for (const pin of def.pins) vals[pin.id] = 0;
  if (type === 'INPUT_1') vals['out'] = 1;
  if (type === 'BINCTR') { vals['_value'] = 0; vals['_bitWidth'] = 2; }
  // D-Pad: all directions start off
  if (type === 'DPAD') {
    vals['_activeDir'] = 0; // represent inactive
  }
  // RNG: output starts at 0 (randomized each tick)
  if (type === 'RNG') {
    vals['_value'] = 0;
    vals['_bitWidth'] = 4; // Starts as 4-bit by default, but customizable 1-8
  }
  // UDCOUNTER: edge-triggered up/down counter
  if (type === 'UDCOUNTER') {
    vals['_value'] = 0;
    vals['_bitWidth'] = 4;
    vals['_clk_prev'] = 0;
  }
  // Flip-flop initial state: Q=0, Q'=1
  if (type === 'SRLATCH' || type === 'DFF' || type === 'JKFF' || type === 'TFF') {
    vals['nq'] = 1;
  }
  // Edge-triggered FFs store previous CLK value to detect rising edges
  if (type === 'DFF' || type === 'JKFF' || type === 'TFF') {
    vals['_clk_prev'] = 0;
  }
  // FIFO and LIFO queues: depth 8, configurable 1-4 bit width
  if (type === 'FIFO' || type === 'LIFO') {
    vals['_bitWidth'] = 4;
    vals['_count'] = 0;
    vals['_wr_ptr'] = 0;
    vals['_rd_ptr'] = 0;
    vals['_clk_prev'] = 0;
    vals['_wr_prev'] = 0;
    vals['_rd_prev'] = 0;
    for (let i = 0; i < 8; i++) {
      vals[`_slot${i}`] = 0;
    }
    vals['empty'] = 1;
    vals['full'] = 0;
    vals['q0'] = 0;
    vals['q1'] = 0;
    vals['q2'] = 0;
    vals['q3'] = 0;
  }
  return vals;
}

export function rotatePinLocal(
  px: number, py: number,
  W: number, H: number,
  rotation: number,
): { x: number; y: number } {
  if (rotation === 0) return { x: px, y: py };
  const cx = W / 2, cy = H / 2;
  const dx = px - cx, dy = py - cy;
  switch (rotation) {
    case 90:  return { x: cx - dy, y: cy + dx };
    case 180: return { x: W - px,  y: H - py  };
    case 270: return { x: cx + dy, y: cy - dx };
    default:  return { x: px, y: py };
  }
}

export function getPinAbsPos(
  comp: { x: number; y: number; type: ComponentType; rotation?: number },
  pinId: string,
) {
  const def = COMPONENT_DEFS[comp.type];
  const pin = def.pins.find(p => p.id === pinId);
  if (!pin) return { x: comp.x, y: comp.y };
  const local = rotatePinLocal(pin.x, pin.y, def.width, def.height, comp.rotation ?? 0);
  return { x: comp.x + local.x, y: comp.y + local.y };
}
