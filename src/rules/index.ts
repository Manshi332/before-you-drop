import type { Award } from "../engine/types";
import { arizona } from "./arizona";
import { brightFutures } from "./bright-futures";
import { directLoans } from "./direct-loans";
import { kansasState } from "./kansas-state";
import { maryWashington } from "./mary-washington";
import { pell } from "./pell";
import { westVirginia } from "./west-virginia";

/** To add a college, write one rule file and list it here. */
export const AWARDS: Award[] = [arizona, pell, directLoans, kansasState, maryWashington, ...brightFutures, westVirginia];
