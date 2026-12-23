/* Generated from JMRI schema operations/engine-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "engine". Properties that are marked readOnly are sent by the server and are ignored if a client sends them. Validation does not reject them.
 *
 * Requires at least one of: name or road + number.
 */
export interface EngineClient {
  /**
   * Operations id for engine
   */
  name?: string;
  /**
   * The engine order
   */
  order?: string;
  /**
   * The engine owning railroad
   */
  road?: string;
  /**
   * The engine number
   */
  number?: string;
  /**
   * Month and year engine was built in MM-YY, MM-YYYY, or YYYY format
   */
  built?: string | null;
  /**
   * The color of the engine
   */
  color?: string;
  /**
   * Freeform comment concerning engine
   */
  comment?: string;
  /**
   * The name of the consist the engine is in
   */
  consist?: string | null;
  /**
   * null to remove engine from its train
   */
  trainId?: string | null;
  /**
   * name of train engine is assigned to, null if not assigned
   */
  trainName?: string | null;
  /**
   * icon name of train engine is assigned to, null if not assigned
   */
  trainIconName?: string | null;
  destination?: RollingStockLocationReference;
  /**
   * Current engine length for available siding calculations
   */
  length?: number;
  /**
   * The current location of the engine
   */
  location?: RollingStockLocationReference1 | null;
  /**
   * The model of engine
   */
  model?: string;
  /**
   * The HP of engine
   */
  hp?: string;
  /**
   * True if out of service; false otherwise
   */
  outOfService?: boolean;
  /**
   * True if car is lost, false otherwise
   */
  locationUnknown?: boolean;
  /**
   * The engine owner
   */
  owner?: string;
  /**
   * RFID tag attached to car; null if none
   */
  rfid?: string | null;
  /**
   * The location of the last reported sighting of the tag
   */
  whereLastSeen?: string | null;
  /**
   * The timestamp of the last reported sighting of the tag
   */
  whenLastSeen?: string | null;
  /**
   * The engine type
   */
  type?: string;
  /**
   * Weight of engine in tons
   */
  weight?: number;
  /**
   * Weight of engine in tons
   */
  weightTons?: string;
  /**
   * The engine sub type; not displayed in manifests and switch lists
   */
  carSubType?: string | null;
  /**
   * Old name of engine if road or number has changed
   */
  rename?: string;
}
/**
 * the current destination of the engine; it cannot be null, since the service looks the location up by its id
 */
export interface RollingStockLocationReference {
  /**
   * Operations id for location
   */
  name: string;
  /**
   * The track at the location; if it is null or left out the car or engine is not placed on a track
   */
  track?: {
    /**
     * Operations id for track
     */
    name: string;
  } | null;
}
/**
 * A location, and optionally a track at it, as a client names it when moving a car or an engine. The server uses only the Operations ids, so the short form of a location that the server sends can be sent back as it is.
 */
export interface RollingStockLocationReference1 {
  /**
   * Operations id for location
   */
  name: string;
  /**
   * The track at the location; if it is null or left out the car or engine is not placed on a track
   */
  track?: {
    /**
     * Operations id for track
     */
    name: string;
  } | null;
}
