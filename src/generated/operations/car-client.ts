/* Generated from JMRI schema operations/car-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "car". Properties that are marked readOnly are sent by the server and are ignored if a client sends them. Validation does not reject them.
 *
 * Requires at least one of: name or road + number.
 */
export interface CarClient {
  /**
   * Operations id of the car being requested
   */
  name?: string;
  /**
   * The car order
   */
  order?: string;
  /**
   * The car owning railroad
   */
  road?: string;
  /**
   * The car number
   */
  number?: string;
  /**
   * Month and year car was built in MM-YY, MM-YYYY, or YYYY format
   */
  built?: string | null;
  /**
   * The car type
   */
  type?: string;
  /**
   * Additional pickup instructions or an empty string if none
   */
  "pickup msg"?: string;
  /**
   * Additional drop instructions or an empty string if none
   */
  "setout msg"?: string;
  /**
   * True if the car is to be treated as a caboose; false otherwise
   */
  caboose?: boolean;
  /**
   * The color of the car
   */
  color?: string;
  /**
   * Freeform comment concerning car
   */
  comment?: string;
  /**
   * True if the car contains a FRED; false otherwise
   */
  fred?: boolean;
  /**
   * True if the load is considered hazardous; false otherwise
   */
  hazardous?: boolean;
  /**
   * The name of the kernel this car is associated with
   */
  kernel?: string | null;
  /**
   * Current car length for available siding calculations
   */
  length?: number;
  /**
   * The load in the car (may also be the localized E (Empty) or L (Load)
   */
  load?: string;
  /**
   * True if out of service; false otherwise
   */
  outOfService?: boolean;
  /**
   * True if car is lost, false otherwise
   */
  locationUnknown?: boolean;
  /**
   * The car owner
   */
  owner?: string;
  /**
   * True if the car is a passenger vehicle; false otherwise
   */
  passenger?: boolean;
  /**
   * True if the car is being moved locally; false otherwise
   */
  isLocal?: boolean;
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
   * The current location of the car
   */
  location?: RollingStockLocationReference | null;
  /**
   * True if the car is shown as a utility car on manifests; false otherwise
   */
  utility?: boolean;
  /**
   * null to remove car from its train
   */
  trainId?: string | null;
  /**
   * name of train car is assigned to, null if not assigned
   */
  trainName?: string | null;
  /**
   * icon name of train car is assigned to, null if not assigned
   */
  trainIconName?: string | null;
  destination?: RollingStockLocationReference1;
  /**
   * the final destination of the car
   */
  "final dest"?: RollingStockLocationReference | null;
  /**
   * The location to return the car to when empty or null
   */
  rwe?: RollingStockLocationReference | null;
  /**
   * The location to return the car to when loaded or null
   */
  returnWhenLoaded?: RollingStockLocationReference | null;
  /**
   * division name for the car
   */
  division?: string;
  /**
   * blocking order for passenger car
   */
  "block order"?: string;
  /**
   * The status symbol of the car
   */
  status?: string;
  /**
   * Adjusted weight of car in tons
   */
  weight?: number;
  /**
   * Weight of car in tons
   */
  weightTons?: string;
  /**
   * Last train to carry car
   */
  "last train"?: string;
  /**
   * date the car was last moved
   */
  "last moved"?: string;
  /**
   * The car's last location
   */
  "last location"?: string;
  /**
   * The car sub-type; not displayed in manifests and switch lists
   */
  carSubType?: string | null;
  /**
   * Old name of car if road or number has changed
   */
  rename?: string;
}
/**
 * A location, and optionally a track at it, as a client names it when moving a car or an engine. The server uses only the Operations ids, so the short form of a location that the server sends can be sent back as it is.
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
