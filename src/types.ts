export type Order = {
  id: string;
  number: string;
  createdAt: number;
};

/** 화면에 띄울 호출 한 건 (같은 번호를 다시 불러도 nonce로 구분) */
export type Call = {
  order: Order;
  nonce: number;
  recalled: boolean;
};

export type AlertStyle = "classic" | "dingdong" | "fanfare" | "coin" | "marimba" | "sparkle";
