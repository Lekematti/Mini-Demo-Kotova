import type { MessageGateway } from "./notifications";

export interface MockGatewayOptions {
  /** Joka n:s lähetysyritys epäonnistuu (0 = ei koskaan) */
  failEvery?: number;
  /** Simuloitu vasteaika (ms) */
  delayMs?: number;
}

export interface MockGateway extends MessageGateway {
  /** Simuloi viestipalvelun katkosta: kaikki yritykset epäonnistuvat */
  setOutage(value: boolean): void;
}

export function createMockGateway({
  failEvery = 0,
  delayMs = 400,
}: MockGatewayOptions = {}): MockGateway {
  let calls = 0;
  let outage = false;

  return {
    setOutage(value) {
      outage = value;
    },
    async send() {
      calls += 1;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      if (outage) {
        throw new Error("Viestipalvelu ei vastaa (simuloitu katkos).");
      }
      if (failEvery > 0 && calls % failEvery === 0) {
        throw new Error("Viestipalvelu palautti virheen 503 (simuloitu).");
      }
    },
  };
}
