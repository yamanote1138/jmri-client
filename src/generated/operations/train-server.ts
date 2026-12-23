/* Generated from JMRI schema operations/train-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "train"
 */
export interface TrainServer {
  /**
   * Operations name for train
   */
  userName: string;
  /**
   * Name of icon for train in panels
   */
  iconName?: string;
  /**
   * Operations id for train
   */
  name: string;
  /**
   * Formatted departure time
   */
  departureTime?: string;
  /**
   * Freeform description of train
   */
  description?: string;
  /**
   * Freeform comment concerning train
   */
  comment?: string;
  /**
   * Freeform comment concerning train termination
   */
  commentTermination?: string;
  /**
   * Human readable train status
   */
  status?: string;
  /**
   * Machine readable train status
   */
  statusCode?: number;
  /**
   * Current train length
   */
  length?: number;
  /**
   * Current train weight
   */
  weight?: number;
  /**
   * Caboose's road and number
   */
  caboose?: string;
  /**
   * Road and number of the lead engine, if the train has one
   */
  leadEngine?: string;
  /**
   * Name of the route assigned to the train
   */
  route?: string;
  /**
   * ID of the route assigned to the train
   */
  routeId?: string;
  /**
   * Sorted list of locations in the route assigned to the train
   */
  locations?: RouteLocation[];
  /**
   * Sorted list of engines in train
   */
  engines?: EngineServer[];
  /**
   * Sorted list of cars in train
   */
  cars?: CarServer[];
  /**
   * Name of the location where train originates or an empty string
   */
  trainDepartsName?: string;
  /**
   * Name of the location where train terminates or an empty string
   */
  trainTerminatesName?: string;
  /**
   * Name of the current location of the train or an empty string
   */
  location?: string;
  /**
   * Id of the current location of the train if present
   */
  locationId?: string;
}
/**
 * JSON object for each location in the train's route
 */
export interface RouteLocation {
  /**
   * Operations id for this route location
   */
  name: string;
  /**
   * Name of the location
   */
  userName: string;
  /**
   * Direction the train travels at this location, for example "North"
   */
  trainDirection: string;
  /**
   * Freeform comment concerning this route location
   */
  comment: string;
  /**
   * Position of this location in the route, starting at 1
   */
  sequenceId: number;
  /**
   * Formatted expected arrival time, or "-1" if the train has already served this location
   */
  expectedArrivalTime: string;
  /**
   * Formatted expected departure time
   */
  expectedDepartureTime: string;
  /**
   * The location
   */
  location: {
    /**
     * Operations name for location
     */
    userName: string;
    /**
     * Operations id for location
     */
    name: string;
  };
}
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
/**
 * Data portion of message from JMRI to client for type "car"
 */
export interface CarServer {
  /**
   * Operations id for car
   */
  name: string;
  /**
   * The car order
   */
  order?: string;
  /**
   * The car owning railroad
   */
  road: string;
  /**
   * The car number
   */
  number: string;
  /**
   * Month and year car was built in MM-YY, MM-YYYY, or YYYY format
   */
  built: string | null;
  /**
   * The car type as displayed in manifests and switch lists
   */
  type: string;
  /**
   * The car sub-type; not displayed in manifests and switch lists
   */
  carSubType?: string | null;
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
   * The name of the kernel this car is associated with
   */
  kernel: string | null;
  /**
   * Current car length for available siding calculations
   */
  length: number;
  /**
   * The load in the car (may also be the localized E (Empty) or L (Load)
   */
  load: string;
  /**
   * True if the car is a passenger vehicle; false otherwise
   */
  passenger: boolean;
  /**
   * True if the car is to be treated as a caboose; false otherwise
   */
  caboose: boolean;
  /**
   * True if the car contains a FRED; false otherwise
   */
  fred: boolean;
  /**
   * True if the load is considered hazardous; false otherwise
   */
  hazardous: boolean;
  /**
   * Additional drop instructions or an empty string if none
   */
  "setout msg": string;
  /**
   * Additional pickup instructions or an empty string if none
   */
  "pickup msg": string;
  /**
   * The color of the car
   */
  color?: string;
  /**
   * The car owner
   */
  owner: string;
  /**
   * Freeform comment concerning car
   */
  comment: string;
  /**
   * The current location of the car
   */
  location?: RollingStockLocation | null;
  /**
   * True if the car is shown as a utility car on manifests; false otherwise
   */
  utility: boolean;
  /**
   * True if the car is performing a local move; false otherwise
   */
  isLocal: boolean;
  /**
   * id of train car is assigned to, null if not assigned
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
  /**
   * the current destination of the car
   */
  destination: RollingStockLocation | null;
  /**
   * the final destination of the car
   */
  "final dest": RollingStockLocation | null;
  /**
   * The location to return the car to when empty or null
   */
  rwe: RollingStockLocation | null;
  /**
   * The location to return the car to when loaded or null
   */
  returnWhenLoaded?: RollingStockLocation | null;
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
   * True if out of service; false otherwise
   */
  outOfService: boolean;
  /**
   * True if car is lost, false otherwise
   */
  locationUnknown?: boolean;
  /**
   * Old name of car if road or number has changed
   */
  rename?: string;
  /**
   * Adjusted weight of car in tons
   */
  weight: number;
  /**
   * Weight of car in tons
   */
  weightTons: string;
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
}
