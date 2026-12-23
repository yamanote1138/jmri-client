/* Generated from JMRI schema roster/roster-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "roster". All properties are optional filters; an entry must match every filter present to be returned. Filters only apply to a get of "roster" sent over a socket connection (WebSocket or the JSON server); HTTP requests and list requests ignore them.
 */
export interface RosterClient {
  /**
   * If present, only return entries in this rosterGroup
   */
  group?: string;
  /**
   * If present, only return entries with this road name
   */
  road?: string;
  /**
   * If present, only return entries with this road number
   */
  number?: string;
  /**
   * If present, only return entries with this DCC address
   */
  address?: string;
  /**
   * If present, only return entries with this manufacturer
   */
  mfg?: string;
  /**
   * If present, only return entries with this decoder model
   */
  decoderModel?: string;
  /**
   * If present, only return entries with this decoder family
   */
  decoderFamily?: string;
  /**
   * If present, only return entries with this identity
   */
  name?: string;
}
