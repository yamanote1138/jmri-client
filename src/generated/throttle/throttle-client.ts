/* Generated from JMRI schema throttle/throttle-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from client to JMRI for type "throttle"
 *
 * Function keys: true if function on; false otherwise; the highest function available depends on the throttle's connection (F28 for most, F68 for LocoNet and DCC-EX, F84 for TMCC)
 *
 * Requires exactly one of: name | throttle.
 */
export interface ThrottleClient {
  /**
   * DCC Address of the throttle
   */
  address?: number;
  /**
   * System prefix of the connection to use for this throttle (e.g. "L" for LocoNet); when absent the default ThrottleManager is used
   */
  prefix?: string;
  /**
   * true if address must be long; false otherwise
   */
  isLongAddress?: boolean;
  /**
   * ID of RosterEntry for the throttle
   */
  rosterEntry?: string;
  /**
   * Throttle speed
   */
  speed?: number;
  /**
   * true if forward; false otherwise
   */
  forward?: boolean;
  /**
   * Number of steps between idle and full throttle
   */
  speedSteps?: number;
  /**
   * Number of clients attempting to control the throttle
   */
  clients?: number;
  /**
   * The identity of this throttle used for communications between JMRI server and client
   */
  name?: string;
  /**
   * The identity of this throttle used for communications between JMRI server and client; deprecated in favor of "name"
   */
  throttle?: string;
  /**
   * Cause the JMRI server responds with the complete status of the throttle
   */
  status?: null;
  /**
   * Cause the JMRI server to release the throttle
   */
  release?: null;
  /**
   * State of function F0
   */
  F0?: boolean;
  /**
   * State of function F1
   */
  F1?: boolean;
  /**
   * State of function F2
   */
  F2?: boolean;
  /**
   * State of function F3
   */
  F3?: boolean;
  /**
   * State of function F4
   */
  F4?: boolean;
  /**
   * State of function F5
   */
  F5?: boolean;
  /**
   * State of function F6
   */
  F6?: boolean;
  /**
   * State of function F7
   */
  F7?: boolean;
  /**
   * State of function F8
   */
  F8?: boolean;
  /**
   * State of function F9
   */
  F9?: boolean;
  /**
   * State of function F10
   */
  F10?: boolean;
  /**
   * State of function F11
   */
  F11?: boolean;
  /**
   * State of function F12
   */
  F12?: boolean;
  /**
   * State of function F13
   */
  F13?: boolean;
  /**
   * State of function F14
   */
  F14?: boolean;
  /**
   * State of function F15
   */
  F15?: boolean;
  /**
   * State of function F16
   */
  F16?: boolean;
  /**
   * State of function F17
   */
  F17?: boolean;
  /**
   * State of function F18
   */
  F18?: boolean;
  /**
   * State of function F19
   */
  F19?: boolean;
  /**
   * State of function F20
   */
  F20?: boolean;
  /**
   * State of function F21
   */
  F21?: boolean;
  /**
   * State of function F22
   */
  F22?: boolean;
  /**
   * State of function F23
   */
  F23?: boolean;
  /**
   * State of function F24
   */
  F24?: boolean;
  /**
   * State of function F25
   */
  F25?: boolean;
  /**
   * State of function F26
   */
  F26?: boolean;
  /**
   * State of function F27
   */
  F27?: boolean;
  /**
   * State of function F28
   */
  F28?: boolean;
  /**
   * State of function F29
   */
  F29?: boolean;
  /**
   * State of function F30
   */
  F30?: boolean;
  /**
   * State of function F31
   */
  F31?: boolean;
  /**
   * State of function F32
   */
  F32?: boolean;
  /**
   * State of function F33
   */
  F33?: boolean;
  /**
   * State of function F34
   */
  F34?: boolean;
  /**
   * State of function F35
   */
  F35?: boolean;
  /**
   * State of function F36
   */
  F36?: boolean;
  /**
   * State of function F37
   */
  F37?: boolean;
  /**
   * State of function F38
   */
  F38?: boolean;
  /**
   * State of function F39
   */
  F39?: boolean;
  /**
   * State of function F40
   */
  F40?: boolean;
  /**
   * State of function F41
   */
  F41?: boolean;
  /**
   * State of function F42
   */
  F42?: boolean;
  /**
   * State of function F43
   */
  F43?: boolean;
  /**
   * State of function F44
   */
  F44?: boolean;
  /**
   * State of function F45
   */
  F45?: boolean;
  /**
   * State of function F46
   */
  F46?: boolean;
  /**
   * State of function F47
   */
  F47?: boolean;
  /**
   * State of function F48
   */
  F48?: boolean;
  /**
   * State of function F49
   */
  F49?: boolean;
  /**
   * State of function F50
   */
  F50?: boolean;
  /**
   * State of function F51
   */
  F51?: boolean;
  /**
   * State of function F52
   */
  F52?: boolean;
  /**
   * State of function F53
   */
  F53?: boolean;
  /**
   * State of function F54
   */
  F54?: boolean;
  /**
   * State of function F55
   */
  F55?: boolean;
  /**
   * State of function F56
   */
  F56?: boolean;
  /**
   * State of function F57
   */
  F57?: boolean;
  /**
   * State of function F58
   */
  F58?: boolean;
  /**
   * State of function F59
   */
  F59?: boolean;
  /**
   * State of function F60
   */
  F60?: boolean;
  /**
   * State of function F61
   */
  F61?: boolean;
  /**
   * State of function F62
   */
  F62?: boolean;
  /**
   * State of function F63
   */
  F63?: boolean;
  /**
   * State of function F64
   */
  F64?: boolean;
  /**
   * State of function F65
   */
  F65?: boolean;
  /**
   * State of function F66
   */
  F66?: boolean;
  /**
   * State of function F67
   */
  F67?: boolean;
  /**
   * State of function F68
   */
  F68?: boolean;
  /**
   * State of function F69
   */
  F69?: boolean;
  /**
   * State of function F70
   */
  F70?: boolean;
  /**
   * State of function F71
   */
  F71?: boolean;
  /**
   * State of function F72
   */
  F72?: boolean;
  /**
   * State of function F73
   */
  F73?: boolean;
  /**
   * State of function F74
   */
  F74?: boolean;
  /**
   * State of function F75
   */
  F75?: boolean;
  /**
   * State of function F76
   */
  F76?: boolean;
  /**
   * State of function F77
   */
  F77?: boolean;
  /**
   * State of function F78
   */
  F78?: boolean;
  /**
   * State of function F79
   */
  F79?: boolean;
  /**
   * State of function F80
   */
  F80?: boolean;
  /**
   * State of function F81
   */
  F81?: boolean;
  /**
   * State of function F82
   */
  F82?: boolean;
  /**
   * State of function F83
   */
  F83?: boolean;
  /**
   * State of function F84
   */
  F84?: boolean;
}
