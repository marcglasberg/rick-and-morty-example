import { Store } from 'kiss-for-react';
import { Environment } from '../environment';
import { State } from '../app-state';
import { Dependencies } from './dependencies';
import { RealDependencies } from './real-dependencies';
import { SimulatedDependencies } from './simulated-dependencies';

/** The store calls this once, when it's created, to create the dependencies. */
export function createDependencies(store: Store<State, unknown, Environment>): Dependencies {
  if (store.env === Environment.testing) return new SimulatedDependencies();

  const service = store.env === Environment.simulation
    ? new SimulatedDependencies()
    : new RealDependencies();

  // Keep the demo's spinners visible, including in staging and production.
  const delay = () => new Promise<void>(resolve => setTimeout(resolve, 200));
  return {
    async loadCards(request) {
      await delay();
      return service.loadCards(request);
    },
    async loadCard(id) {
      await delay();
      return service.loadCard(id);
    },
  };
}
