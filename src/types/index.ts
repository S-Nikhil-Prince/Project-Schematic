export type GateType = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR' | 'XNOR';
export type InputType = 'INPUT_0' | 'INPUT_1' | 'TOGGLE' | 'CLOCK' | 'PULSE' | 'BINCTR' | 'DPAD' | 'RNG';
export type OutputType = 'LED' | 'PROBE' | 'SEVENSEG' | 'RGBLED' | 'DOTMATRIX' | 'BIN2DEC' | 'BIN2OCT' | 'BIN2HEX';
export type CounterType = 'UDCOUNTER';
export type ArithmeticType = 'HALFADD' | 'FULLADD' | 'HALFSUB' | 'FULLSUB';
export type MuxType = 'MUX2' | 'MUX4' | 'MUX8' | 'MUX16' | 'MUX8_3BIT';
export type DemuxType = 'DEMUX2' | 'DEMUX4' | 'DEMUX8' | 'DEMUX16';
export type EncoderType = 'ENC42' | 'ENC83' | 'PRIENC42' | 'PRIENC83';
export type DecoderType = 'DEC24' | 'DEC38';
export type FlipFlopType = 'SRLATCH' | 'DFF' | 'JKFF' | 'TFF';
export type QueueType = 'FIFO' | 'LIFO';

export type ComponentType =
  | GateType
  | InputType
  | OutputType
  | CounterType
  | MuxType
  | DemuxType
  | EncoderType
  | DecoderType
  | FlipFlopType
  | ArithmeticType
  | QueueType;

export type PinRole = 'input' | 'output' | 'select';

export interface PinDef {
  id: string;
  label: string;
  role: PinRole;
  x: number;
  y: number;
}

export interface ComponentDef {
  type: ComponentType;
  label: string;
  category: string;
  width: number;
  height: number;
  pins: PinDef[];
}

export interface PlacedComponent {
  id: string;
  type: ComponentType;
  x: number;
  y: number;
  rotation?: number; // 0 | 90 | 180 | 270 degrees CW; defaults to 0
  pinValues: Record<string, number>;
  customLabel?: string; // user-defined signal name
}

export interface Point { x: number; y: number; }

export interface Wire {
  id: string;
  fromComponent: string;
  fromPin: string;
  toComponent: string;
  toPin: string;
  waypoints: Point[];
  value: number;
}

export interface ValidationError {
  message: string;
  componentId?: string;
}

export interface PendingWire {
  fromComponent: string;
  fromPin: string;
  fromX: number;
  fromY: number;
  waypoints: Point[];
}

export interface TextBox {
  id: string;
  x: number;
  y: number;
  text: string;
  width: number;
  fontSize: number;
  color?: string; // defaults to '#FFFFFF'
}

export interface HistoryEntry {
  components: PlacedComponent[];
  wires: Wire[];
  textBoxes?: TextBox[];
}

export const CATEGORIES = [
  'Logic Gates',
  'Inputs',
  'Outputs',
  'Advanced I/O',
  'Flip-Flops',
  'FIFO / LIFO',
  'MUX',
  'DEMUX',
  'Encoders',
  'Decoders',
  'Arithmetic',
] as const;
