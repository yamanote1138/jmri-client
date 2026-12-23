/* Generated from JMRI schema operations/kernel-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for operations type "kernel"
 */
export interface KernelClient {
  /**
   * Name of the kernel being requested
   */
  name: string;
  /**
   * New name for the kernel being requested
   */
  rename?: string;
  /**
   * Token from an earlier 409 delete conflict error; send it with a delete to delete the kernel anyway
   */
  forceDelete?: string;
}
