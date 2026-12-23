// Route manager

import { WebSocketClient } from '../core/websocket-client.js';
import { RouteState, RouteData } from '../types/jmri-messages.js';
import { NamedObjectManager } from './named-object-manager.js';

/** The value that asks JMRI to toggle a route: in a request, 8 means "toggle" */
const TOGGLE_REQUEST = 8 as RouteState;

/** Manages JMRI routes: named sets of turnout and sensor actions that run when the route is set */
export class RouteManager extends NamedObjectManager<'route', RouteState> {
  constructor(client: WebSocketClient) {
    super(client, 'route', 'route:changed', RouteState.UNKNOWN);
  }

  /** Get a route's state by system or user name */
  async getRoute(name: string): Promise<RouteState> {
    return this.fetchState(name);
  }

  /** Set a route: JMRI runs its actions */
  async activateRoute(name: string): Promise<void> {
    return this.postState(name, RouteState.ACTIVE);
  }

  /** Toggle a route */
  async toggleRoute(name: string): Promise<void> {
    return this.postState(name, TOGGLE_REQUEST);
  }

  /** List all routes known to JMRI (does not subscribe to their changes) */
  async listRoutes(): Promise<RouteData[]> {
    return this.listAll();
  }

  /**
   * List all routes and watch every one: JMRI then sends their changes, and they are
   * fetched again after a reconnect. Call it again to pick up routes added later.
   */
  async watchRoutes(): Promise<RouteData[]> {
    return this.watchAll();
  }

  /** Get cached route state without a network request */
  getRouteState(name: string): RouteState | undefined {
    return this.cachedState(name);
  }

  /** Get all cached route states */
  getCachedRoutes(): Map<string, RouteState> {
    return this.cachedStates();
  }
}
