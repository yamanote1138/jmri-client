/* Generated from JMRI schema operations/engine-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "engine"
 */
export interface EngineServer {
  /**
   * Operations id for engine
   */
  name: string;
  /**
   * Old name of engine if road or number has changed
   */
  rename?: string;
  /**
   * The engine order
   */
  order?: string;
  /**
   * The engine owning railroad
   */
  road: string;
  /**
   * The engine number
   */
  number: string;
  /**
   * Month and year engine was built in MM-YY, MM-YYYY, or YYYY format
   */
  built: string | null;
  /**
   * The color of the engine
   */
  color: string;
  /**
   * Freeform comment concerning engine
   */
  comment: string;
  /**
   * The name of the consist the engine is in
   */
  consist: string | null;
  /**
   * id of train engine is assigned to, null if not assigned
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
  /**
   * the current destination of the engine
   */
  destination: RollingStockLocation | null;
  /**
   * Current engine length for available siding calculations
   */
  length: number;
  /**
   * The current location of the engine
   */
  location: RollingStockLocation | null;
  /**
   * The model of engine
   */
  model: string;
  /**
   * The HP of engine
   */
  hp: string;
  /**
   * True if out of service; false otherwise
   */
  outOfService: boolean;
  /**
   * True if car is lost, false otherwise
   */
  locationUnknown?: boolean;
  /**
   * The engine owner
   */
  owner: string;
  /**
   * RFID tag attached to car; null if none
   */
  rfid: string | null;
  /**
   * The location of the last reported sighting of the tag
   */
  whereLastSeen?: string | null;
  /**
   * The timestamp of the last reported sighting of the tag
   */
  whenLastSeen?: string | null;
  /**
   * The engine type as displayed in manifests and switch lists
   */
  type: string;
  /**
   * The engine sub type; not displayed in manifests and switch lists
   */
  carSubType?: string | null;
  /**
   * Weight of engine in tons
   */
  weight: number;
  /**
   * Weight of engine in tons
   */
  weightTons: string;
}
/**
 * Short form of a location, used in car and engine messages
 */
export interface RollingStockLocation {
  /**
   * Operations name for location
   */
  userName: string;
  /**
   * Operations id for location
   */
  name: string;
  /**
   * Operations id of the matching route location in the train's route, or null if there is none
   */
  route: string | null;
  track?: RollingStockTrack;
}
/**
 * Short form of a track, used in car and engine messages
 */
export interface RollingStockTrack {
  /**
   * Operations name for track
   */
  userName: string;
  /**
   * Operations id for track
   */
  name: string;
}
