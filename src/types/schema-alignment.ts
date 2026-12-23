// Compile-time checks that the hand-written state enums match JMRI's schemas.
// This file has no runtime output: if a schema (re-vendored via `npm run schemas:sync`)
// adds, removes or renumbers a state, `tsc` fails here until the enum is updated.

import type { ServerMessageData } from '../generated/index.js';
import type { PowerState, TurnoutState, LightState, SensorState, RouteState } from './jmri-messages.js';

/** `${E}` turns a numeric enum into the union of its values as strings, comparable with a literal union */
type Values<T extends number> = `${T}`;
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
/** Resolves to `true` when the enum and the schema agree; otherwise names the mismatch */
type Aligned<Enum extends number, Schema extends number> =
  Equal<Values<Enum>, Values<Schema>> extends true
    ? true
    : { enumOnly: Exclude<Values<Enum>, Values<Schema>>; schemaOnly: Exclude<Values<Schema>, Values<Enum>> };

type Expect<T extends true> = T;

export type PowerStateMatchesSchema = Expect<Aligned<PowerState, ServerMessageData['power']['state']>>;
export type TurnoutStateMatchesSchema = Expect<Aligned<TurnoutState, ServerMessageData['turnout']['state']>>;
export type LightStateMatchesSchema = Expect<Aligned<LightState, ServerMessageData['light']['state']>>;
export type SensorStateMatchesSchema = Expect<Aligned<SensorState, ServerMessageData['sensor']['state']>>;
export type RouteStateMatchesSchema = Expect<Aligned<RouteState, ServerMessageData['route']['state']>>;
