export interface DesignNode {
  i: number;
  x: number;
  y: number;
  w: number;
  h: number;
  t: string;
  c?: string;
  bc?: string;
  bw?: number;
  r?: number | number[];
  s?: string;
  fs?: number;
  fw?: string;
  a?: string;
  lh?: number;
  n?: string;
  to?: string;
}

export interface DesignSpec {
  code: string;
  name: string;
  w: number;
  h: number;
  bg?: string | null;
  radius?: number | number[] | null;
  nodes: DesignNode[];
}
