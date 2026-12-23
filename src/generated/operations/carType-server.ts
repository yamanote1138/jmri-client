/* Generated from JMRI schema operations/carType-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for operations type "carType"
 */
export interface CarTypeServer {
  /**
   * Name of car type
   */
  name: string;
  /**
   * The cars using this type
   */
  cars: CarServer[];
  /**
   * The locations using this type
   */
  locations: LocationServer[];
  /**
   * Old name of type if just renamed
   */
  rename?: string;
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
 * Data portion of message from JMRI to client for type "location"
 */
export interface LocationServer {
  /**
   * Operations id for location
   */
  name: string;
  /**
   * Operations name for location
   */
  userName: string;
  /**
   * The types of rolling stock accepted at location
   */
  carType: string[];
  /**
   * Current location length for available siding calculations
   */
  length?: number;
  /**
   * Freeform comment concerning location
   */
  comment: string;
  /**
   * The system name of the reporter for this location
   */
  reporter: string | null;
  /**
   * The tracks at this location
   */
  track?: TrackServer[];
}
/**
 * Data portion of message from JMRI to client for type "track"
 */
export interface TrackServer {
  /**
   * Operations id for track
   */
  name: string;
  /**
   * Operations name for track
   */
  userName: string;
  /**
   * The types of rolling stock accepted at track
   */
  carType: string[];
  /**
   * Freeform comment concerning track
   */
  comment: string;
  /**
   * Current track length for available siding calculations
   */
  length: number;
  /**
   * Operations Id of parent location
   */
  location: string;
  /**
   * The system name of the reporter for this track
   */
  reporter: string | null;
  /**
   * The type of track
   */
  type: ("Interchange" | "Siding" | "Staging" | "Yard" | "") | null;
}
