// Typed view of the JMRI JSON protocol, derived from the vendored schemas.

import type { ClientMessageData, ServerMessageData } from '../generated/index.js';

export type Method = 'get' | 'put' | 'post' | 'delete' | 'list';

/** Message types that have both a client and a server schema, so can be requested and answered */
export type RequestType = keyof ClientMessageData & keyof ServerMessageData;

/** A message from the client to JMRI for a given type; `data` is that type's client schema */
export interface TypedRequest<K extends RequestType> {
  type: K;
  method?: Method;
  data?: ClientMessageData[K];
  id?: number;
}

/** JMRI's reply for a given type; `data` is that type's server schema */
export interface TypedReply<K extends keyof ServerMessageData> {
  type: K;
  data: ServerMessageData[K];
  method?: Method;
  id?: number;
}

/**
 * What a list request returns. The key is the `type` sent with `method: 'list'`
 * (some are plural list names, some singular); the value is the schema type of each element.
 */
export interface ListElementTypes {
  systemConnections: 'systemConnection';
  power: 'power';
  roster: 'rosterEntry';
  rosterGroup: 'rosterGroup';
  turnout: 'turnout';
  light: 'light';
  sensor: 'sensor';
  route: 'route';
  memory: 'memory';
}

export type ListType = keyof ListElementTypes;

/** Element payload returned for a list type */
export type ListElement<L extends ListType> = ServerMessageData[ListElementTypes[L]];

/** Filters a list request accepts in `data`; lists not named here take none */
export interface ListFilters {
  roster: ClientMessageData['roster'];
}

export type ListFilter<L extends ListType> = L extends keyof ListFilters ? ListFilters[L] : never;
